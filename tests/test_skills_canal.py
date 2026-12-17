"""Testes da integração 100% offline do skill-creator (fabrica/infra/skills_canal.py)."""
import json
from types import SimpleNamespace

from fabrica.core import aprendizados
from fabrica.infra import skills_canal as sc


def _projeto_falso(tmp_path, nome="crise-2008", perfil="perfis/vox.yaml", roteiro="", config_extra=None):
    pasta = tmp_path / "projetos" / nome
    pasta.mkdir(parents=True, exist_ok=True)
    if roteiro:
        (pasta / "roteiro.txt").write_text(roteiro, encoding="utf-8")
    cfg = {
        "claude_mem": {"ativo": False},
        "skills_locais": {
            "ativo": True,
            "auto_atualizar": True,
            "pasta": str(tmp_path / "skills"),
            "max_skills": 2,
            "max_caracteres": 2200,
        },
    }
    if config_extra:
        cfg.update(config_extra)

    def _existe(rel):
        return (pasta / rel).exists()

    def _ler_json(rel):
        return json.loads((pasta / rel).read_text(encoding="utf-8"))

    return SimpleNamespace(
        nome=nome,
        pasta=pasta,
        dados={"perfil": perfil},
        config=cfg,
        perfil={},
        existe=_existe,
        ler_json=_ler_json,
    )


def _criar_skill_manual(raiz, nome, descricao, corpo):
    pasta = raiz / nome
    pasta.mkdir(parents=True, exist_ok=True)
    conteudo = f"---\nname: {nome}\ndescription: {descricao}\n---\n\n{corpo}\n"
    (pasta / "SKILL.md").write_text(conteudo, encoding="utf-8", newline="\n")
    return pasta


def test_validar_skill_usa_regras_oficiais_do_skill_creator(tmp_path):
    boa = _criar_skill_manual(
        tmp_path,
        "financas-historicas",
        "Guia editorial para documentarios sobre bancos, crises financeiras e Wall Street.",
        "# Financas\n\nUse sempre referencias reais da Wikimedia para bancos famosos.",
    )
    ok, msg = sc.validar_skill(boa)
    assert ok, msg

    ruim_nome = _criar_skill_manual(
        tmp_path,
        "Nome_Invalido_Maiusculo",
        "Descricao valida",
        "# Corpo",
    )
    ok2, _ = sc.validar_skill(ruim_nome)
    assert not ok2

    longa = _criar_skill_manual(
        tmp_path,
        "skill-grande-demais",
        "Descricao valida",
        "\n".join(f"- linha {i}" for i in range(520)),
    )
    ok3, msg3 = sc.validar_skill(longa)
    assert not ok3
    assert "500" in msg3


def test_progressive_disclosure_ignora_meta_e_seleciona_por_canal_e_tema(tmp_path):
    raiz = tmp_path / "skills"
    _criar_skill_manual(raiz, "skill-creator", "Create and validate skills.", "# Meta")
    _criar_skill_manual(raiz, "fabrica-canal-vox", "Guia do canal vox storytelling.", "# Canal Vox")
    _criar_skill_manual(raiz, "fabrica-canal-insetos", "Guia do canal de insetos e natureza.", "# Canal Insetos")
    _criar_skill_manual(
        raiz,
        "crises-financeiras",
        "Diretrizes para documentarios sobre Wall Street, bancos, hipotecas e crise financeira.",
        "# Crises\n\nMostre sedes reais de bancos como Lehman Brothers.",
    )
    _criar_skill_manual(
        raiz,
        "culinaria-japonesa",
        "Diretrizes para videos sobre sushi, ramen e chefs japoneses.",
        "# Culinaria",
    )

    listadas = sc.listar_skills(pasta=raiz)
    nomes_listados = [s["name"] for s in listadas]
    assert "skill-creator" not in nomes_listados
    assert "fabrica-canal-vox" in nomes_listados
    assert "crises-financeiras" in nomes_listados

    proj = _projeto_falso(
        tmp_path,
        nome="colapso-2008",
        perfil="perfis/vox.yaml",
        roteiro="Em 2008 a crise financeira de Wall Street derrubou bancos e hipotecas subprime.",
    )
    selecionadas = sc.selecionar_skills(proj, pasta=raiz, limite=3)
    nomes_sel = [s["name"] for s in selecionadas]
    assert nomes_sel[0] == "fabrica-canal-vox"
    assert "crises-financeiras" in nomes_sel
    assert "fabrica-canal-insetos" not in nomes_sel
    assert "culinaria-japonesa" not in nomes_sel


def test_preparar_e_evoluir_skill_de_canal_e_injetar_em_aprendizados(tmp_path, monkeypatch):
    monkeypatch.setattr(aprendizados, "PASTA", tmp_path / "aprendizados")
    raiz_skills = tmp_path / "skills"
    proj = _projeto_falso(
        tmp_path,
        nome="crise-2008-vox",
        perfil="perfis/vox.yaml",
        roteiro="Em setembro de 2008 o banco Lehman Brothers quebrou em Wall Street.",
    )
    logs = []
    ativadas = sc.preparar_para_producao(proj, log=logs.append, pasta_skills=raiz_skills)
    assert "fabrica-canal-vox" in ativadas
    assert (raiz_skills / "fabrica-canal-vox" / "SKILL.md").exists()
    assert (proj.pasta / "skills_usadas.txt").exists()

    ok, msg = sc.validar_skill(raiz_skills / "fabrica-canal-vox")
    assert ok, msg

    # Simula cenas concluídas e evolução automática da skill após a produção
    (proj.pasta / "cenas.json").write_text(
        json.dumps({
            "cenas": [
                {"n": 1, "texto": "Lehman Brothers faliu", "busca": "Lehman Brothers headquarters", "midia": {"fonte": "wikimedia", "tipo": "imagem"}, "conferencia": {"nota": 95}},
                {"n": 2, "texto": "Pânico na bolsa", "busca": "generic money concept", "midia": {"fonte": "pexels", "tipo": "video"}, "rejeitadas": ["a", "b"], "conferencia": {"nota": 50}},
            ]
        }, ensure_ascii=False),
        encoding="utf-8",
    )
    destino = sc.atualizar_apos_producao(proj, resultado={"qualidade": 91}, log=logs.append, pasta_skills=raiz_skills)
    assert destino == raiz_skills / "fabrica-canal-vox"
    skill_txt = (destino / "SKILL.md").read_text(encoding="utf-8")
    hist_txt = (destino / "references" / "historico.md").read_text(encoding="utf-8")
    assert "Lehman Brothers headquarters" in skill_txt
    assert "generic money concept" in skill_txt
    assert "Lehman Brothers headquarters" in hist_txt

    # Próximo vídeo do mesmo canal recebe a skill automaticamente via aprendizados.texto_para_o_agente
    proj2 = _projeto_falso(
        tmp_path,
        nome="bolha-pontocom-vox",
        perfil="perfis/vox.yaml",
        roteiro="A bolha da internet em 2000 derrubou a Nasdaq.",
    )
    prompt_agente = aprendizados.texto_para_o_agente(proj2)
    assert "fabrica-canal-vox" in prompt_agente
    assert "Lehman Brothers headquarters" in prompt_agente
    assert (proj2.pasta / "aprendizados_usados.txt").exists()
    assert (proj2.pasta / "skills_usadas.txt").exists()


def test_fail_open_quando_desligado(tmp_path):
    proj = _projeto_falso(
        tmp_path,
        nome="teste-off",
        config_extra={"skills_locais": {"ativo": False, "pasta": str(tmp_path / "skills")}},
    )
    assert sc.preparar_para_producao(proj) == []
    assert sc.contexto_para_agente(proj) == ""
    assert sc.atualizar_apos_producao(proj) is None


def test_cortar_limpo_nao_trunca_meio_de_palavra():
    texto = "Primeira frase completa. Segunda frase bem longa que continua com varias palavras."
    resumo = sc._cortar_limpo(texto, 35)
    assert resumo == "Primeira frase completa."
    resumo2 = sc._cortar_limpo("palavra1 palavra2 palavra3 palavra4 palavra5", 22)
    assert resumo2.endswith("...")
    assert not resumo2.endswith("p...")


def test_roteamento_offline_por_etapa_na_biblioteca_instalada(tmp_path):
    """Confirma que os 12 pacotes instalados roteiam certo por etapa e bloqueiam APIs online."""
    proj = _projeto_falso(
        tmp_path,
        nome="crise-financeira-2008",
        perfil="perfis/vox.yaml",
        roteiro="Em 2008 o Lehman Brothers quebrou com 600 bilhões de dólares e gráficos de queda de 50% na bolsa.",
        config_extra={"skills_locais": {"ativo": True, "auto_atualizar": False, "pasta": str(sc.PASTA_SKILLS_PADRAO), "max_skills": 2, "max_caracteres": 2200}},
    )

    todas_offline = {s["name"] for s in sc.listar_skills(proj, incluir_online=False)}
    # Skills de API paga/online nunca entram na seleção offline
    for bloqueada in ("heygen", "elevenlabs", "last30days", "ig-viral", "kling-official", "skill-creator"):
        assert bloqueada not in todas_offline

    rot = [s["name"] for s in sc.selecionar_skills(proj, etapa="roteiro", limite=2)]
    anim = [s["name"] for s in sc.selecionar_skills(proj, etapa="animacao", limite=3)]
    dir_ = [s["name"] for s in sc.selecionar_skills(proj, etapa="direcao", limite=2)]
    sh = [s["name"] for s in sc.selecionar_skills(proj, etapa="shorts", limite=2)]
    pub = [s["name"] for s in sc.selecionar_skills(proj, etapa="publicacao", limite=2)]

    assert rot[0] == "fabrica-canal-vox"
    assert "vox-director" in rot
    assert "vox-director" in anim
    assert "cinematic-film" in dir_
    assert "ig-reel" in sh and "ig-repurpose" in sh
    assert "copywriting" in pub and "copy-editing" in pub

    # Verifica extração editorial limpa (sem blocos bash/CLI) e congelamento por etapa
    for etapa in ("animacao", "direcao", "shorts", "publicacao"):
        ctx = sc.contexto_para_etapa(proj, etapa=etapa, limite_chars=950)
        assert ctx
        assert "```" not in ctx
        assert (proj.pasta / f"skills_{etapa}_usadas.txt").exists()

