"""Testes da esteira única de produção (`fabrica/esteira.py`) compartilhada por API e CLI."""
from contextlib import nullcontext
import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from fabrica import api, cli, esteira


class _ProjetoFalso:
    def __init__(self, pasta: Path, cenas=None, perfil=None, config=None, offline=False):
        self.nome = "teste-esteira"
        self.pasta = pasta
        self.perfil = perfil or {}
        self.config = config or {"corrigir": {"automatico": True, "rodadas": 1}}
        self.offline = offline
        self._arquivos = {}
        if cenas is not None:
            self._arquivos["cenas.json"] = {"cenas": cenas}

    def existe(self, nome: str) -> bool:
        return nome in self._arquivos or (self.pasta / nome).exists()

    def ler_json(self, nome: str):
        if nome in self._arquivos:
            return json.loads(json.dumps(self._arquivos[nome]))
        return json.loads((self.pasta / nome).read_text(encoding="utf-8"))

    def salvar_json(self, nome: str, dados) -> None:
        self._arquivos[nome] = dados
        (self.pasta / nome).write_text(json.dumps(dados), encoding="utf-8")

    def imagem(self, n: int) -> Path:
        return self.pasta / "imagens" / f"{n:04d}.png"


def _mock_etapas(monkeypatch, p: _ProjetoFalso, ordem: list[str], criar_imagem=True):
    """Substitui todas as etapas externas por dublês que registram a ordem de chamada."""
    monkeypatch.setattr(esteira.tempos, "medir", lambda *a, **kw: nullcontext())
    monkeypatch.setattr(esteira.tempos, "texto_do_resumo", lambda *a, **kw: "Tempo: 1s")
    monkeypatch.setattr(esteira.vez, "na_vez", lambda *a, **kw: nullcontext())

    monkeypatch.setattr(esteira.roteirista, "ativo", lambda proj: True)
    monkeypatch.setattr(esteira.roteirista, "mapa", lambda proj, log=print, forcar=False: ordem.append("mapa") or {"blocos": []})
    monkeypatch.setattr(
        esteira.roteirista, "roteiro_de_cenas",
        lambda proj, log=print, forcar=False: ordem.append("roteiro_de_cenas") or {"cenas": [{"n": 1}]},
    )

    def _narrar(proj, log=print):
        ordem.append("narracao")
        return 10.0

    def _planejar(proj, log=print):
        ordem.append("cenas")
        proj.salvar_json("cenas.json", {"cenas": [{"n": 1, "tipo": "foto_real", "texto": "Teste.", "midia": None}]})
        return proj.ler_json("cenas.json")["cenas"]

    def _buscar(proj, apenas=None, log=print, permissivo=False):
        ordem.append("midia_permissivo" if permissivo else "midia")
        if criar_imagem:
            (proj.pasta / "midia").mkdir(exist_ok=True)
            (proj.pasta / "midia" / "0001.jpg").write_bytes(b"jpg")
            dados = proj.ler_json("cenas.json")
            dados["cenas"][0]["midia"] = {"fonte": "pexels", "arquivo": "midia/0001.jpg"}
            proj.salvar_json("cenas.json", dados)

    monkeypatch.setattr(esteira.narracao, "narrar", _narrar)
    monkeypatch.setattr(esteira.cenas, "planejar", _planejar)
    monkeypatch.setattr(esteira.animation_ai, "tudo_pedido", lambda proj: False)
    monkeypatch.setattr(esteira.animation_ai, "ligado", lambda proj: True)
    monkeypatch.setattr(esteira.animation_ai, "nas_uteis", lambda proj, log=print: ordem.append("animation_ai") or [])
    monkeypatch.setattr(esteira.imagens, "adiantar", lambda proj, log=print: ordem.append("imagens_adiantar") or None)
    monkeypatch.setattr(esteira.imagens, "ao_fundo", lambda *a, **kw: nullcontext())
    monkeypatch.setattr(esteira.imagens, "gerar", lambda proj, log=print, direto=False: ordem.append("imagens"))
    monkeypatch.setattr(esteira.midia, "buscar", _buscar)
    monkeypatch.setattr(esteira.midia, "nota_minima_da_conferencia", lambda proj: 40)
    monkeypatch.setattr(esteira.midia, "tirar_repetidas", lambda proj, log=print: ordem.append("tirar_repetidas"))
    monkeypatch.setattr(esteira.midia, "ia_ativa", lambda proj: False)
    monkeypatch.setattr(esteira.corrigir, "conferiveis", lambda proj, numeros=None: [{"n": 1}])
    monkeypatch.setattr(
        esteira.corrigir, "corrigir",
        lambda proj, **kw: ordem.append("conferir") or {"avaliadas": 1, "trocadas": 0},
    )
    monkeypatch.setattr(esteira.corrigir, "preparar_gratis", lambda proj, log=print: ordem.append("preparar_gratis"))
    monkeypatch.setattr(esteira.corrigir, "conferir_completadas", lambda proj, log=print: ordem.append("conferir_completadas"))
    monkeypatch.setattr(esteira.corrigir, "garantir", lambda proj, log=print: ordem.append("garantir"))
    monkeypatch.setattr(esteira.video_ia, "config", lambda proj: {})
    monkeypatch.setattr(esteira.animacoes, "ligada", lambda proj: True)
    monkeypatch.setattr(
        esteira.animacoes, "gerar",
        lambda proj, log=print, trava=None: ordem.append("animacoes") or {"feitas": 0, "prontas": 0, "falharam": []},
    )
    monkeypatch.setattr(esteira.trilha, "ligada", lambda proj: True)
    monkeypatch.setattr(esteira.trilha, "gerar", lambda proj, log=print: ordem.append("trilha"))
    monkeypatch.setattr(esteira.render, "adiantar_clipes", lambda proj, log=print: ordem.append("adiantar_clipes"))
    monkeypatch.setattr(esteira.qualidade, "registrar", lambda proj, origem, log=print: ordem.append("qualidade") or {"nota": 90})

    from fabrica import relatorio_tempo
    monkeypatch.setattr(relatorio_tempo, "salvar", lambda proj, desde=None: str(proj.pasta / "relatorio.html"))


def test_etapas_declaradas_em_ordem():
    assert esteira.ETAPAS[0] == "mapa"
    assert esteira.ETAPAS[-1] == "qualidade_e_tempos"
    assert esteira.ETAPAS.index("narracao") < esteira.ETAPAS.index("cenas") < esteira.ETAPAS.index("midia")
    assert esteira.ETAPAS.index("midia") < esteira.ETAPAS.index("conferir") < esteira.ETAPAS.index("imagens")


def test_executar_criacao_segue_a_ordem_oficial(tmp_path, monkeypatch):
    p = _ProjetoFalso(tmp_path)
    ordem: list[str] = []
    _mock_etapas(monkeypatch, p, ordem)

    marcos: list[str] = []
    ctx = esteira.ContextoEsteira(
        projeto=p,
        log=lambda *_: None,
        ao_concluir_etapa=marcos.append,
    )
    res = esteira.executar_criacao(ctx)

    assert res["qualidade"] == {"nota": 90}
    assert marcos == ["mapa", "narracao", "cenas", "midia", "conferir", "imagens"]
    assert ordem.index("mapa") < ordem.index("cenas") < ordem.index("midia") < ordem.index("conferir") < ordem.index("imagens")
    assert ordem.index("imagens") < ordem.index("tirar_repetidas") < ordem.index("conferir_completadas") < ordem.index("garantir")
    assert "animation_ai" in ordem and "animacoes" in ordem and "trilha" in ordem and "qualidade" in ordem


def test_retomada_pula_etapas_ja_feitas(tmp_path, monkeypatch):
    (tmp_path / "midia").mkdir()
    (tmp_path / "midia" / "0001.jpg").write_bytes(b"jpg")
    p = _ProjetoFalso(tmp_path, cenas=[{"n": 1, "tipo": "foto_real", "midia": {"fonte": "pexels", "arquivo": "midia/0001.jpg"}}])
    (tmp_path / "conferir").mkdir()
    ordem: list[str] = []
    _mock_etapas(monkeypatch, p, ordem)

    ctx = esteira.ContextoEsteira(projeto=p, log=lambda *_: None)
    esteira.executar_criacao(ctx)

    for pulada in ("mapa", "narracao", "cenas", "conferir"):
        assert pulada not in ordem


def test_somente_avatar_pula_etapas_visuais(tmp_path, monkeypatch):
    p = _ProjetoFalso(tmp_path, perfil={"avatar": {"somente_avatar": True}})
    ordem: list[str] = []
    _mock_etapas(monkeypatch, p, ordem)

    ctx = esteira.ContextoEsteira(projeto=p, log=lambda *_: None)
    esteira.executar_criacao(ctx)

    assert "narracao" in ordem and "cenas" in ordem and "trilha" in ordem
    for pulada in ("midia", "conferir", "imagens", "animation_ai", "animacoes"):
        assert pulada not in ordem


def test_para_com_parada_precisa_de_voce_quando_falta_arquivo(tmp_path, monkeypatch):
    p = _ProjetoFalso(tmp_path)
    ordem: list[str] = []
    _mock_etapas(monkeypatch, p, ordem, criar_imagem=False)

    ctx = esteira.ContextoEsteira(projeto=p, log=lambda *_: None)
    with pytest.raises(esteira.ParadaPrecisaDeVoce):
        esteira.executar_criacao(ctx)


def test_api_e_cli_reexportam_e_usam_a_esteira_unica(monkeypatch):
    assert api.ParadaPrecisaDeVoce is esteira.ParadaPrecisaDeVoce
    assert api.cenas_sem_arquivo is esteira.cenas_sem_arquivo
    assert api._marcar_sem_foto_no_banco is esteira.marcar_sem_foto_no_banco

    chamado = []
    monkeypatch.setattr(esteira, "executar_criacao", lambda ctx: chamado.append(ctx) or {})
    monkeypatch.setattr(cli, "Projeto", lambda nome: SimpleNamespace(nome=nome, offline=True, perfil={}, config={}))
    monkeypatch.setattr(cli.render, "com_avatar", lambda *a, **kw: False)
    monkeypatch.setattr(cli, "etapa_render", lambda *a, **kw: None)
    monkeypatch.setattr(cli, "etapa_revisao_video", lambda *a, **kw: None)
    monkeypatch.setattr(cli, "log", lambda *a, **kw: None)
    from fabrica import relatorio_tempo, tempos
    monkeypatch.setattr(tempos, "medir", lambda *a, **kw: nullcontext())
    monkeypatch.setattr(tempos, "resumo", lambda *a, **kw: [])
    monkeypatch.setattr(relatorio_tempo, "salvar", lambda *a, **kw: "rel.html")

    cli._tudo(SimpleNamespace(nome="demo", sim=True, sem_avatar=True, forcar=False, direto=False))
    assert len(chamado) == 1
    assert isinstance(chamado[0], esteira.ContextoEsteira)


def test_camadas_e_aliases_apontam_para_o_mesmo_modulo():
    import importlib
    import fabrica

    assert set(fabrica.MAPA_CAMADAS.values()) == {"core", "provedores", "etapas", "infra", "interfaces"}
    for mod in ("config", "esteira", "openrouter_local", "midia", "tempos", "api", "cli"):
        camada = fabrica.MAPA_CAMADAS[mod]
        assert importlib.import_module(f"fabrica.{camada}.{mod}") is importlib.import_module(f"fabrica.{mod}")

