"""Testes do Agente Diretor Criativo (fabrica/etapas/diretor_criativo.py)."""
import json
from types import SimpleNamespace

from fabrica.etapas import diretor_criativo as dc


def _proj(tmp_path, extra_cfg=None):
    pasta = tmp_path / "proj_teste"
    pasta.mkdir(parents=True, exist_ok=True)
    return SimpleNamespace(
        nome="proj_teste",
        pasta=pasta,
        dados={"perfil": "perfis/vox.yaml"},
        config={"diretor_criativo": extra_cfg or {"ativo": True, "auditar_visao": True, "nota_minima_visual": 72}},
        perfil={},
    )


def test_planejar_storyboard_cobre_todas_unidades_com_ritmo_humano(tmp_path, monkeypatch):
    proj = _proj(tmp_path)
    unidades = [
        {"ini": 0.0, "fim": 3.5, "texto": "Corredores do Congresso dos Estados Unidos."},
        {"ini": 3.5, "fim": 7.0, "texto": "O executivo entra escoltado diante das câmeras."},
        {"ini": 7.0, "fim": 12.0, "texto": "A inteligência artificial funciona em cinco camadas."},
        {"ini": 12.0, "fim": 17.5, "texto": "Na base está energia, no meio chips e no topo aplicações."},
    ]

    resposta_falsa = json.dumps({
        "conceito_visual": "Documentário investigativo sóbrio com diagramas arquitetônicos limpos",
        "beats": [
            {
                "id": 1, "u_ini": 0, "u_fim": 1, "papel": "documental_real",
                "titulo_sequencia": "Cold Open", "intencao_visual": "Mostrar tensão real no Capitólio",
                "o_que_mostrar": "Corredor real do Congresso com repórteres", "evitar": ["escritório genérico"],
                "sujeito_real": "US Capitol", "busca_video": "US Congress Capitol hallway reporters",
                "busca_alternativa": "US Capitol Washington", "briefing_didatico": "",
            },
            {
                "id": 2, "u_ini": 2, "u_fim": 3, "papel": "explicacao_didatica",
                "titulo_sequencia": "Pilha de 5 Camadas", "intencao_visual": "Ensinar a arquitetura da IA sem pressa",
                "o_que_mostrar": "Diagrama isométrico de 5 plataformas acendendo de baixo para cima",
                "evitar": ["túnel neon roxo"], "sujeito_real": "", "busca_video": "", "busca_alternativa": "",
                "briefing_didatico": "0s-5s acender energia na base; 5s-10.5s destacar chips no meio e aplicações no topo",
            },
        ],
    }, ensure_ascii=False)

    monkeypatch.setattr(dc, "_chamar_texto", lambda *a, **kw: resposta_falsa)
    sb = dc.planejar_storyboard(proj, unidades, log=lambda *_: None)
    assert len(sb["beats"]) == 2
    assert sb["beats"][0]["papel"] == "documental_real"
    assert sb["beats"][0]["ini"] == 0.0 and sb["beats"][0]["fim"] == 7.0
    assert sb["beats"][1]["papel"] == "explicacao_didatica"
    assert sb["beats"][1]["dur"] == 10.5
    assert (proj.pasta / "storyboard_mestre.json").exists()


def test_auditar_quadro_visual_reprova_cena_fora_de_contexto(tmp_path, monkeypatch):
    proj = _proj(tmp_path)
    img = tmp_path / "tenda_asml.jpg"
    img.write_bytes(b"\xff\xd8\xff\xd9")
    monkeypatch.setattr(dc, "_chave_gemini", lambda: "fake-key")
    monkeypatch.setattr(
        dc, "_chamar_gemini",
        lambda *a, **kw: json.dumps({
            "aprovado": False, "nota": 18,
            "o_que_ve": "Tendas temporárias azuis num terreno baldio de terra",
            "motivo": "Não mostra máquina de litografia EUV em sala limpa",
        }),
    )
    beat = {"intencao_visual": "Mostrar máquina EUV de alta precisão", "o_que_mostrar": "Sala limpa ASML EUV", "evitar": ["tenda"]}
    res = dc.auditar_quadro_visual(img, beat, descricao_fonte="ASML tent", projeto=proj)
    assert res["aprovado"] is False
    assert res["nota"] == 18


def test_shell_didatico_segue_contrato_hyperframes():
    html = dc._montar_shell_didatico(
        9.5,
        ".box { color: #fff; }",
        '<div class="box">Teste</div>',
        "function quadro(t, DUR) { document.querySelector('.box').style.opacity = String(seg(t, 0, 1)); }",
    )
    assert 'data-composition-id="main"' in html
    assert 'data-duration="9.5"' in html
    assert 'window.__timelines["main"] = tl;' in html
    assert "gsap.min.js" in html


def test_regras_permanentes_zero_placeholder_e_alinhamento_de_barras():
    assert "ZERO PLACEHOLDERS" in dc.SISTEMA_AUTOR_DIDATICO
    assert "align-items: flex-end" in dc.SISTEMA_AUTOR_DIDATICO
    assert "grid-template-columns: 1fr 260px 1fr" in dc.SISTEMA_AUTOR_DIDATICO
    assert "NUNCA invente números" in dc.SISTEMA_AUTOR_DIDATICO
    assert hasattr(dc, "_checar_layout_hyperframes")

