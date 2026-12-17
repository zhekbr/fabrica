"""Tema e perfis Vox (colagem cinematográfica estilo Vox Director / Storytelling): motor_vox.js + motor_vox.css,
integração com ajustes_animacao/Radar, perfil híbrido Vox Storytelling (perfis/vox.yaml), perfil 100% colagem
(perfis/vox-puro.yaml), grade vox_retro no render e fotos_vox com figuras públicas / recortes."""
import re
from types import SimpleNamespace

from PIL import Image

from fabrica import ajustes_animacao as x
from fabrica import animation_ai as a
from fabrica import api, cli, render
from fabrica.config import RAIZ, carregar_perfil


def _projeto(perfil=None, config=None, offline=False):
    return SimpleNamespace(config=config or {}, perfil=perfil or {}, offline=offline)


def test_tema_vox_usa_motor_proprio_e_mantem_tabuleiro_no_impacto():
    cores = a.tema(_projeto({"animation_ai": {"tema": "vox"}}))
    assert a.e_vox(cores) and not a.e_impacto(cores)
    assert a._nome_motor(cores, "numero") == "motor_vox"
    assert a._nome_motor(cores, "manchete") == "motor_vox"
    assert a._nome_motor(cores, "tabuleiro") == "motor_impacto"

    html = a.montar_html("numero", a.EXEMPLOS["numero"], 6.0, cores, "Canal Vox", 2)
    assert "v-card" in html and "desenharFundo" in html and "--_motor" not in html
    assert '"variante": 2' in html

    # tabuleiro continua usando motor_impacto + mapa do mundo
    html_tab = a.montar_html("tabuleiro", a.EXEMPLOS["tabuleiro"], 6.0, cores, "Canal Vox", 2)
    assert "R.tabuleiro" in html_tab and "window.MUNDO" in html_tab


def test_motor_vox_cobre_todos_os_30_tipos_e_e_funcao_pura_do_tempo():
    js = (a.RECURSOS / "motor_vox.js").read_text(encoding="utf-8")
    sem_comentarios = re.sub(r"/\*.*?\*/|//[^\n]*", "", js, flags=re.S)
    for proibido in ("Math.random", "Date.now", "new Date", "performance.now", "requestAnimationFrame",
                     "setTimeout", "setInterval", ".animate("):
        assert proibido not in sem_comentarios, proibido
    css = (a.RECURSOS / "motor_vox.css").read_text(encoding="utf-8")
    for proibido in ("@keyframes", "animation:", "transition:"):
        assert proibido not in css, proibido

    bloco = js[js.index("const CENAS = {"):]
    definidos = set(re.findall(r"^\s{4}(\w+)\(\)\s*\{", bloco, flags=re.M))
    esperados = set(a.CATALOGO) - {"tabuleiro"}
    assert esperados <= definidos, esperados - definidos


def test_variante_muda_assinatura_no_vox():
    d, _ = a.resolver_tempos("frase", {"texto": "x"}, [], 6.0)
    vox = a.TEMAS["vox"]
    assert a.com_variante(vox)
    assert a.assinatura("frase", d, 6.0, vox, "", 1) != a.assinatura("frase", d, 6.0, vox, "", 2)


def test_vox_aparece_no_catalogo_e_na_previa_do_radar():
    cat = x.catalogo()
    vox = next((t for t in cat["temas"] if t["id"] == "vox"), None)
    assert vox is not None
    assert vox["nome"] == "Vox Colagem"
    assert set(a.COMO_MOTION) == set(vox["tipos"])
    for chave in x.CORES:
        assert re.fullmatch(r"#[0-9A-Fa-f]{6}", vox["cores"][chave]), chave

    limpo = x.limpar({"tema": "vox", "fundo": "cor"})
    assert limpo["tema"] == "vox" and limpo["fundo"] == "cor"
    previa = x.previa({"tema": "vox"}, "documento", 4.5)
    assert "v-stamp" in previa and "window.quadro(4.50)" in previa


def test_perfil_vox_storytelling_combina_acervo_ia_visual_retro_e_colagens():
    caminho = RAIZ / "perfis" / "vox.yaml"
    assert caminho.exists()
    perfil = carregar_perfil(str(caminho))
    p = _projeto(perfil=perfil, config={"motion_ia": {"pausado": False}})

    # Storytelling híbrido: NÃO pula acervo nem imagens de IA (tudo_pedido=False)
    assert a.tudo_pedido(p) is False
    cfg = a.config(p)
    assert cfg["tema"] == "contexto"
    assert cfg["fundo"] == "foto"
    assert cfg["fotos_nos_itens"] is True
    assert cfg["recorte"] is True
    assert cfg["maximo_do_video"] >= 0.35
    assert cfg["inicio_sem_animacao"] == 0
    assert perfil["visual"] == "vox_retro"
    assert "vox_retro" in render.VISUAIS

    # ambos os perfis aparecem na API do editor
    perfis_api = {item["id"]: item for item in api.listar_perfis()["perfis"]}
    assert "vox" in perfis_api and "Storytelling" in perfis_api["vox"]["titulo"]
    assert "vox-puro" in perfis_api


def test_perfil_vox_puro_dispara_video_todo_mesmo_sem_motion_pausado(monkeypatch):
    caminho = RAIZ / "perfis" / "vox-puro.yaml"
    assert caminho.exists()
    perfil = carregar_perfil(str(caminho))
    p = SimpleNamespace(
        perfil=perfil,
        config={"motion_ia": {"pausado": False}},
        offline=False,
        existe=lambda nome: nome == "cenas.json",
    )
    assert a.tudo_pedido(p) is True
    assert a.tudo_pedido(_projeto(perfil=perfil, offline=True)) is False

    chamou = []
    monkeypatch.setattr(a, "video_todo", lambda proj, log=print: chamou.append(proj) or [1])
    cli.etapa_motion_total(p, SimpleNamespace())
    assert chamou == [p]


def test_fotos_vox_puxa_foto_da_cena_e_assunto_da_figura_publica(tmp_path, monkeypatch):
    (tmp_path / "midia").mkdir()
    Image.new("RGB", (320, 240), (90, 70, 50)).save(tmp_path / "midia" / "0003.jpg")
    cena = {
        "n": 3, "ini": 0.0, "fim": 4.5, "texto": "Em 1780 William Addis estava na prisão.",
        "sujeito": "William Addis",
        "midia": {"fonte": "wikimedia", "id": "addis1", "tipo": "foto", "arquivo": "midia/0003.jpg"},
    }
    p = SimpleNamespace(
        pasta=tmp_path,
        config={},
        perfil={"animation_ai": {"tema": "vox", "fundo": "foto", "recorte": False}},
        ler_json=lambda nome: {"cenas": [cena]},
        existe=lambda nome: False,
    )
    monkeypatch.setattr(a, "_foto_do_banco", lambda *args, **kw: None)
    pasta = tmp_path / "animation_ai" / "0003"
    dados = {"valor": "1780", "legenda": "William Addis", "t": 0.2}
    creditos = a.fotos_vox(p, [cena], "numero", dados, 0.0, pasta, log=lambda *x: None)
    assert dados["fundo"] == "assets/fotos/fundo_0003.jpg"
    assert (pasta / dados["fundo"]).exists()
    assert dados["assunto"] == "William Addis"
    assert [c["id"] for c in creditos[3]] == ["addis1"]


def test_fotos_vox_preenche_fundo2_para_polaroid_flip_3d(tmp_path, monkeypatch):
    (tmp_path / "midia").mkdir()
    Image.new("RGB", (320, 240), (90, 70, 50)).save(tmp_path / "midia" / "0003.jpg")
    Image.new("RGB", (320, 240), (40, 40, 50)).save(tmp_path / "midia" / "0004.jpg")
    c1 = {"n": 3, "ini": 0.0, "fim": 2.5, "texto": "Em 1780 William Addis",
          "midia": {"fonte": "wikimedia", "id": "addis1", "tipo": "foto", "arquivo": "midia/0003.jpg"}}
    c2 = {"n": 4, "ini": 2.5, "fim": 5.0, "texto": "foi preso em Londres.",
          "midia": {"fonte": "wikimedia", "id": "jail2", "tipo": "foto", "arquivo": "midia/0004.jpg"}}
    p = SimpleNamespace(
        pasta=tmp_path, config={},
        perfil={"animation_ai": {"tema": "vox", "fundo": "foto", "recorte": False}},
        ler_json=lambda nome: {"cenas": [c1, c2]}, existe=lambda nome: False,
    )
    monkeypatch.setattr(a, "_foto_do_banco", lambda *args, **kw: None)
    pasta = tmp_path / "animation_ai" / "0003"
    dados = {"valor": "1780", "legenda": "William Addis", "t": 0.2}
    a.fotos_vox(p, [c1, c2], "numero", dados, 0.0, pasta, log=lambda *x: None)
    assert dados["fundo"] == "assets/fotos/fundo_0003.jpg"
    assert dados["fundo2"] == "assets/fotos/fundo2_0004.jpg"
    assert (pasta / dados["fundo2"]).exists()


def test_kit_sfx_real_vox_e_musicas_nos_perfis():
    from fabrica import config, trilha

    for nome in ("pop", "risco", "baque", "contagem", "passagem", "impacto", "subida", "toque",
                 "camera", "papel", "pagina", "madeira", "tecla", "fita"):
        arq = trilha._efeito(nome, kit="vox")
        assert arq.exists(), f"faltou sample real efeitos/vox/{nome}.wav"
        assert arq.parent.name == "vox"
        assert arq.stat().st_size > 4000

    ev_flip = a.sons_vox("numero", {"valor": "1780", "fundo": "a.jpg", "fundo2": "b.jpg", "t": 0.2}, 4.5)
    assert any(n == "camera" for _, n in ev_flip)
    ev_passos = a.sons_vox("passos", {"itens": [{"t": 0.4, "texto": "osso"}, {"t": 1.6, "texto": "cerdas"}]}, 4.0)
    assert any(n == "madeira" for _, n in ev_passos)

    for nome_perfil in ("perfis/vox.yaml", "perfis/vox-puro.yaml"):
        perfil = config.carregar_perfil(nome_perfil)
        assert perfil["musica"] == "musicas/vox"
        assert perfil["trilha"]["kit_efeitos"] == "vox"
        pasta_mus = config.caminho_relativo(perfil["musica"])
        assert any(f.suffix == ".mp3" for f in pasta_mus.iterdir())


def test_ajustes_proximas_geracoes_vox_sem_travessao_125x_5s_marcas_e_videos(tmp_path):
    from fabrica import config, render, roteirista, shorts, texto

    # 1. Travessões jamais nas legendas (texto, SRT e ASS de shorts)
    assert texto.limpar_legenda("Mas o que ninguém lembra — e raramente contam —") == "Mas o que ninguém lembra, e raramente contam"
    assert texto.limpar_legenda("em 2008 —, o banco quebrou") == "em 2008, o banco quebrou"
    assert texto.limpar_legenda("— começo de linha\nfim de linha –") == "começo de linha\nfim de linha"
    assert "—" not in texto.limpar_legenda("A — B – C - D")

    srt_path = tmp_path / "leg.srt"
    render._escrever_srt([[0.0, 2.0, "Lehman — o banco — quebrou", False]], srt_path)
    srt_txt = srt_path.read_text(encoding="utf-8")
    assert "—" not in srt_txt and "–" not in srt_txt
    assert "Lehman, o banco, quebrou" in srt_txt

    proj_stub = SimpleNamespace(
        ler_json=lambda nome: {
            "duracao": 3.0,
            "palavras": [
                {"ini": 0.0, "texto": "Lehman"},
                {"ini": 0.4, "texto": "—"},
                {"ini": 0.6, "texto": "quebrou—"},
            ],
        }
    )
    ass_path = tmp_path / "short.ass"
    shorts._ass(proj_stub, 0.0, 3.0, 0.0, ass_path)
    ass_txt = ass_path.read_text(encoding="utf-8")
    assert "—" not in ass_txt and "–" not in ass_txt
    assert "LEHMAN" in ass_txt and "QUEBROU" in ass_txt

    # 2. Velocidade 1.25x e teto de 5 segundos por cena nos perfis Vox e no config
    for nome_perfil in ("perfis/vox.yaml", "perfis/vox-puro.yaml"):
        perfil = config.carregar_perfil(nome_perfil)
        assert perfil["voz"]["velocidade"] == 1.25
        assert perfil["cenas"]["segundos_maximo"] == 5
        assert perfil["animation_ai"]["duracao_maxima"] == 5.0
    cfg = config.config_geral()
    assert cfg["cenas"]["segundos_maximo"] == 5

    # 3. Regras de sujeitos/marcas reais e prioridade para vídeos reais no roteirista e perfil Vox
    assert "SUJEITO REAL" in roteirista.PROMPT_CENAS or "Lehman Brothers" in roteirista.PROMPT_CENAS
    assert "video_real" in roteirista.PROMPT_CENAS
    vox = config.carregar_perfil("perfis/vox.yaml")
    assert "referência REAL" in vox["midia_real"]["orientacao"]
    assert "video_real" in vox["midia_real"]["orientacao"]


def test_sistema_unificado_contexto_escolhe_visual_pelo_roteiro_e_varia_sem_repetir():
    # Cada domínio do roteiro puxa o visual coerente com o contexto
    assert a.escolher_tema_contextual("fato", "Satoshi publicou o código do Bitcoin e blockchain digital") == "neon"
    assert a.escolher_tema_contextual("passos", "O mecanismo de engenharia e estrutura do circuito funciona assim") == "blueprint"
    assert a.escolher_tema_contextual("revelacao", "Um segredo de crime, fraude, prisão e pânico no colapso") == "misterio"
    assert a.escolher_tema_contextual("manchete", "Em 1929 o jornal publicou o documento histórico do Congresso") == "vox"
    assert a.escolher_tema_contextual("tabuleiro", "Rota histórica no mapa") == "impacto"
    # Receitas sem suporte em motor_impacto (ex.: barras/grafico_linha) nunca caem em impacto
    for tipo_so_motor in ("barras", "grafico_linha"):
        assert a.escolher_tema_contextual(tipo_so_motor, "Choque brutal recorde explosão tsunami") != "impacto"

    # escolher_temas num vídeo misto varia visuais pelo contexto e NUNCA repete 2 cenas seguidas
    p = SimpleNamespace(
        perfil={"animation_ai": {"tema": "contexto"}},
        config={},
        ler_json=lambda nome: {"cenas": []},
    )
    pares = [
        ([{"n": 1, "ini": 0.0, "fim": 4.0, "texto": "Em 1929 o documento histórico do jornal em Wall Street"}], {"tipo": "manchete", "dados": {}}),
        ([{"n": 5, "ini": 20.0, "fim": 24.0, "texto": "O algoritmo de inteligência artificial e código blockchain digital"}], {"tipo": "fato", "dados": {}}),
        ([{"n": 9, "ini": 40.0, "fim": 44.0, "texto": "Como funciona o mecanismo de engenharia e estrutura do motor"}], {"tipo": "passos", "dados": {}}),
        ([{"n": 13, "ini": 60.0, "fim": 64.0, "texto": "A fraude secreta levou ao crime, prisão e colapso"}], {"tipo": "revelacao", "dados": {}}),
        ([{"n": 17, "ini": 80.0, "fim": 84.0, "texto": "A marca moderna cresceu em vendas, lucro e design de produto"}], {"tipo": "comparar", "dados": {}}),
        ([{"n": 21, "ini": 100.0, "fim": 104.0, "texto": "Na oficina silenciosa a memória e tradição da família"}], {"tipo": "citacao", "dados": {}}),
    ]
    a.escolher_temas(p, pares)
    escolhidos = [pl["tema"] for _, pl in pares]
    assert len(set(escolhidos)) >= 5, escolhidos
    assert all(escolhidos[i] != escolhidos[i - 1] for i in range(1, len(escolhidos))), escolhidos

    # Radar UI expõe "contexto" com todos os tipos liberados e gera prévia HTML válida
    cat = x.catalogo()
    ids = [t["id"] for t in cat["temas"]]
    assert ids[0] == "contexto"
    assert len(x.tipos_do_estilo("contexto")) == len(a.COMO_MOTION)
    html_prev = x.previa({"tema": "contexto"}, "numero", 2.0)
    assert "window.quadro(2.00)" in html_prev
