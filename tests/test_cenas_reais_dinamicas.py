"""Testes das melhorias universais de cenas reais do assunto + vídeos/imagens dinâmicas."""
from types import SimpleNamespace
from pathlib import Path
import yaml

from fabrica.core.config import RAIZ
from fabrica.etapas import midia, render, roteirista
from fabrica.provedores import bancos, garimpo


class _RespFalsa:
    def __init__(self, dados, status=200):
        self._dados = dados
        self.status_code = status
        self.text = ""

    def json(self):
        return self._dados

    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")


def test_archive_org_busca_videos_reais_de_qualquer_assunto():
    chamadas = []

    class _Http:
        def get(self, url, params=None):
            chamadas.append(url)
            if "advancedsearch.php" in url:
                return _RespFalsa({
                    "response": {
                        "docs": [
                            {"identifier": "senate-hearing-tech-2025", "title": "Senate Tech Hearing", "year": "2025", "creator": "C-SPAN"},
                            {"identifier": "empty-item", "title": "No MP4"},
                        ]
                    }
                })
            if "senate-hearing-tech-2025" in url:
                return _RespFalsa({
                    "files": [
                        {"name": "hearing.mp4", "format": "h.264", "size": "12000000", "length": "120"},
                    ]
                })
            return _RespFalsa({"files": [{"name": "doc.pdf", "format": "Text PDF"}]})

    buscador = SimpleNamespace(http=_Http(), _checar=lambda r, nome: None)
    assert bancos.archive_org(buscador, "foto", "Senate Tech Hearing") == []

    achados = bancos.archive_org(buscador, "video", "Senate Tech Hearing")
    assert len(achados) == 1
    item = achados[0]
    assert item["fonte"] == "archive_org"
    assert item["tipo"] == "video"
    assert item["arquivo"].endswith("/senate-hearing-tech-2025/hearing.mp4")
    assert "Senate Tech Hearing" in item["descricao"]
    assert "archive_org" in bancos.FONTES and "archive_org" in bancos.FORCAS


def test_wikimedia_suporta_busca_de_videos_reais():
    class _Http:
        def get(self, url, params=None):
            assert "filetype:video" in (params or {}).get("gsrsearch", "")
            return _RespFalsa({
                "query": {
                    "pages": {
                        "1": {
                            "pageid": 991,
                            "index": 1,
                            "title": "File:Semiconductor factory robot arm.webm",
                            "imageinfo": [{
                                "mime": "video/webm",
                                "width": 1280,
                                "duration": 24.5,
                                "url": "https://upload.wikimedia.org/factory.webm",
                                "thumburl": "https://upload.wikimedia.org/factory_thumb.jpg",
                                "descriptionurl": "https://commons.wikimedia.org/wiki/File:Semiconductor.webm",
                                "extmetadata": {
                                    "License": {"value": "cc-by-4.0"},
                                    "LicenseShortName": {"value": "CC BY 4.0"},
                                    "Artist": {"value": "Open Archive"},
                                    "ImageDescription": {"value": "Automated chip factory line"},
                                },
                            }],
                        },
                        "2": {
                            "pageid": 992,
                            "index": 2,
                            "title": "File:Tiny_clip.webm",
                            "imageinfo": [{"mime": "video/webm", "width": 240, "duration": 1.0}],
                        },
                    }
                }
            })

    b = midia.Buscador.__new__(midia.Buscador)
    b.contato = "teste@exemplo.com"
    b.cfg = {"aceitar_cc_by": True, "aceitar_cc_by_sa": False}
    b.http = _Http()
    achados = b._wikimedia("video", "semiconductor factory")
    assert len(achados) == 1
    assert achados[0]["fonte"] == "wikimedia"
    assert achados[0]["tipo"] == "video"
    assert achados[0]["miniatura"].endswith("factory_thumb.jpg")
    assert achados[0]["arquivo"].endswith("factory.webm")


def test_garimpo_promove_cenas_reais_de_qualquer_entidade_do_roteiro():
    # Qualquer pessoa/empresa/evento real do roteiro (não restrito a um nome específico)
    assert garimpo.e_busca_de_entidade("Marie Curie Nobel speech")
    assert garimpo.e_busca_de_entidade("SpaceX Starship factory launch")
    assert garimpo.e_busca_de_entidade("Federal Reserve press conference")
    assert not garimpo.e_busca_de_entidade("rain forest trees")

    # Em busca de entidade real, notícia/audiência/fábrica vira tier 0 (antes era rebaixado ou ignorado)
    assert garimpo.tier({"descricao": "SpaceX Starship Factory Official Launch Report"}, "SpaceX Starship launch") == 0
    assert garimpo.tier({"descricao": "CEO Congress Testimony Hearing"}, "Company CEO Congress hearing") == 0
    # Lixo continua tier 3 mesmo em busca de entidade
    assert garimpo.tier({"descricao": "SpaceX Starship #shorts meme reaction"}, "SpaceX Starship") == 3
    # Em busca genérica de ambientação, entrevista/podcast continua tier 2
    assert garimpo.tier({"descricao": "City traffic interview podcast"}, "city traffic street") == 2


def test_roteirista_permite_video_real_para_sujeito_de_arquivo_contemporaneo():
    m = {"armadilhas": [], "pessoas_reais": []}
    bloco = {"id": 1, "ancora": "fábrica de chips"}
    item_contemp = {
        "tipo": "video_real",
        "onde_existe": "arquivo",
        "epoca": "",
        "query": "TSMC semiconductor factory cleanroom",
        "descricao": "Linha real de fabricação de chips na TSMC",
        "exato": "TSMC",
        "fonte": "wikimedia",
    }
    cena = roteirista._converter(item_contemp, m, bloco)
    assert cena["tipo"] == "video_real"
    assert cena["onde_existe"] == "arquivo"

    # Cena de época (<1950) continua foto de arquivo
    item_antigo = {**item_contemp, "epoca": "1929"}
    cena_antiga = roteirista._converter(item_antigo, m, bloco)
    assert cena_antiga["tipo"] == "foto_real"


def test_render_movimento_dinamico_e_retrocompativel():
    # Modo clássico (sem movimento_dinamico) mantém curva linear idêntica
    f_classico = render._filtro_foto("aproximar", 90, {"largura": 1920, "altura": 1080, "fps": 30})
    assert "pow(" not in f_classico
    assert "1.12" not in f_classico or "0.1200" in f_classico

    # Modo dinâmico usa curva ease-out viva e suporta movimentos diagonais
    f_din = render._filtro_foto("diagonal_subir", 90, {
        "largura": 1920, "altura": 1080, "fps": 30, "movimento_dinamico": True, "zoom_maximo": 1.20
    })
    assert "pow(1-" in f_din
    assert "0.15+0.70" in f_din

    # Perfil vox.yaml ativa garimpo, archive_org, wikimedia vídeo, movimento dinâmico e cortes 2-5s
    vox = yaml.safe_load((RAIZ / "perfis" / "vox.yaml").read_text(encoding="utf-8"))
    assert vox["garimpo"]["ligado"] is True
    assert "youtube" in vox["midia_real"]["fontes_video"]
    assert "archive_org" in vox["midia_real"]["fontes_video"]
    assert "wikimedia" in vox["midia_real"]["fontes_video"]
    assert vox["render"]["movimento_dinamico"] is True
    assert vox["cenas"]["segundos_minimo"] == 2
