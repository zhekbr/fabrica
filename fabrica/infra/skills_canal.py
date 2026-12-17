"""Integração 100% offline e automática de Skills locais (padrão skill-creator) com a Fábrica de Vídeos.

Aplica na prática os três pilares do `anthropics/skills@skill-creator` + roteamento por etapa para todas
as skills instaladas em `.agents/skills/` (Vox Director, Cinematic Film, Explainer Video, GSAP, Motion
Skills, Motionmaxxing, HyperFrames/OpenMontage, Remocn, Instagram Agent, Marketing Skills, VoiceStudio),
100% offline e sem custo extra de API:

1. **Progressive Disclosure por etapa (3 níveis)**:
   - Nível 1: lê o índice `_catalogo_fabrica.json` e apenas o frontmatter YAML (`name`, `description`)
     das skills locais, separando o que é `offline_auto`, `sob_demanda` e `online_api` (skills de APIs
     externas/pagas nunca entram na esteira offline).
   - Nível 2: em cada etapa da criação do vídeo (`roteiro`, `animacao`, `direcao`, `shorts`, `publicacao`),
     carrega apenas as diretrizes criativas/editoriais enxutas das skills certas para aquela etapa
     (filtrando comandos de CLI/instalação e respeitando orçamento de caracteres), congelando em
     `skills_<etapa>_usadas.txt` para preservar cache.
   - Nível 3: mantém históricos completos em `references/historico.md`.
2. **Criação e evolução automática de Skills de Canal**: cada perfil/canal (`vox`, `documentario`, etc.)
   ganha e evolui `.agents/skills/fabrica-canal-<canal>/SKILL.md` ao fim de cada produção e a cada
   correção do editor.
3. **Validação offline via `quick_validate.py`**: toda skill gerada/atualizada passa pelo validador
   oficial instalado em `.agents/skills/skill-creator/scripts/quick_validate.py` antes de ser gravada.

Qualquer falha de IO ou ausência de pasta é silenciada (fail-open): skills ajudam, nunca travam um vídeo.
"""
from __future__ import annotations

from datetime import datetime
import importlib.util
import json
from pathlib import Path
import re
import shutil
import tempfile
import threading
import unicodedata

import yaml

from fabrica.core.config import RAIZ, config_geral

PASTA_SKILLS_PADRAO = RAIZ / ".agents" / "skills"
VALIDADOR_PADRAO = PASTA_SKILLS_PADRAO / "skill-creator" / "scripts" / "quick_validate.py"
MAX_SKILLS_PADRAO = 2
MAX_CARACTERES_PADRAO = 2200
MAX_LINHAS_SKILL = 450
_TRAVA = threading.Lock()
_MODULO_VALIDADOR = None

# Meta-skills de ferramentas/criação não entram em prompts de vídeo.
META_SKILLS = {
    "skill-creator",
    "find-skills",
    "skills-manager",
}

# Skills preferidas por etapa da fábrica (ordem de prioridade base; ajustada dinamicamente pelo perfil/roteiro)
PREFERIDAS_POR_ETAPA: dict[str, list[str]] = {
    "roteiro": ["vox-director", "cinema-skill", "cinematic-film", "explainer-video", "motion-art-direction", "ig-human"],
    "animacao": ["vox-director", "cinema-skill", "lemo-opuscar", "video-shotcraft", "motion-art-direction", "animation-principles", "hyperframes-animation", "manim-engine", "animated-infographic", "chart-animation", "motion-graphics", "explainer-video"],
    "direcao": ["cinema-skill", "cinematic-film", "lemo-opuscar", "video-shotcraft", "motion-art-direction", "animation-principles", "motionmaxxing", "gsap-timeline", "librosa-audio-sync"],
    "shorts": ["ig-reel", "ig-repurpose", "ig-human", "marketing-psychology", "social"],
    "publicacao": ["copywriting", "copy-editing", "marketing-psychology", "ig-caption", "ig-human"],
    "narracao": ["voicestudio", "ig-human"],
    "render": ["librosa-audio-sync", "video-shotcraft", "ffmpeg", "video-edit"],
}

# Títulos de seção técnicos/de instalação que não servem dentro de prompts editoriais da fábrica
_SECOES_TECNICAS = (
    "prerequisite", "install", "setup", "connect", "discover", "cli", "script", "mcp",
    "api key", "authentication", "environment", "dependencies", "command", "tools",
    "quick start", "getting started", "before you start", "usage", "file structure",
    "directory", "routing", "boundaries", "outputs", "output format", "schema",
)

_STOPWORDS = {
    "para", "como", "mais", "muito", "isso", "esse", "essa", "este", "esta", "aqui", "onde", "quando",
    "porque", "sobre", "entre", "depois", "antes", "ainda", "tambem", "tudo", "todos", "todas", "cada",
    "outro", "outra", "mesmo", "apenas", "quase", "sempre", "nunca", "agora", "pelo", "pela", "numa",
    "seus", "suas", "nosso", "nossa", "voce", "eles", "elas", "foram", "eram", "tinha", "fazer", "feito",
    "pode", "podem", "video", "videos", "cena", "cenas", "canal", "fabrica", "skill", "skills", "perfil",
    "use", "usar", "usando", "when", "with", "that", "this", "from", "have", "were", "about", "which",
}


def config(projeto=None) -> dict:
    base = config_geral().get("skills_locais") or {}
    if projeto is not None:
        base = {
            **base,
            **(getattr(projeto, "config", None) or {}).get("skills_locais", {}),
            **(getattr(projeto, "perfil", None) or {}).get("skills_locais", {}),
        }
    pasta_cfg = str(base.get("pasta") or "").strip()
    pasta = Path(pasta_cfg).expanduser() if pasta_cfg else PASTA_SKILLS_PADRAO
    if not pasta.is_absolute():
        pasta = RAIZ / pasta
    return {
        "ativo": base.get("ativo", True) is not False,
        "auto_atualizar": base.get("auto_atualizar", True) is not False,
        "pasta": pasta,
        "max_skills": max(1, int(base.get("max_skills") or MAX_SKILLS_PADRAO)),
        "max_caracteres": max(400, int(base.get("max_caracteres") or MAX_CARACTERES_PADRAO)),
    }


def _slug_kebab(texto: str) -> str:
    norm = unicodedata.normalize("NFKD", texto or "").encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", norm.lower()).strip("-")
    slug = re.sub(r"-{2,}", "-", slug)
    return (slug or "geral")[:50].strip("-") or "geral"


def nome_canal(projeto) -> str:
    perfil = str((getattr(projeto, "dados", {}) or {}).get("perfil") or "")
    return Path(perfil).stem or "geral"


def nome_skill_canal(canal: str) -> str:
    slug = _slug_kebab(canal)
    if slug.startswith("fabrica-canal-"):
        return slug[:64].strip("-")
    return f"fabrica-canal-{slug}"[:64].strip("-")


def _carregar_catalogo(raiz: Path) -> dict[str, dict]:
    arq = raiz / "_catalogo_fabrica.json"
    if not arq.exists():
        return {}
    try:
        dados = json.loads(arq.read_text(encoding="utf-8"))
        return dados if isinstance(dados, dict) else {}
    except (OSError, ValueError):
        return {}


def _carregar_validador_oficial():
    global _MODULO_VALIDADOR
    if _MODULO_VALIDADOR is not None:
        return _MODULO_VALIDADOR
    if not VALIDADOR_PADRAO.exists():
        return None
    try:
        spec = importlib.util.spec_from_file_location("skill_creator_quick_validate", str(VALIDADOR_PADRAO))
        if spec and spec.loader:
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            _MODULO_VALIDADOR = mod
            return mod
    except Exception:  # noqa: BLE001
        return None
    return None


def _validar_fallback(pasta_skill: Path) -> tuple[bool, str]:
    skill_md = pasta_skill / "SKILL.md"
    if not skill_md.exists():
        return False, "SKILL.md not found"
    content = skill_md.read_text(encoding="utf-8")
    if not content.startswith("---"):
        return False, "No YAML frontmatter found"
    match = re.match(r"^---\r?\n(.*?)\r?\n---", content, re.DOTALL)
    if not match:
        return False, "Invalid frontmatter format"
    try:
        fm = yaml.safe_load(match.group(1))
    except yaml.YAMLError as err:
        return False, f"Invalid YAML in frontmatter: {err}"
    if not isinstance(fm, dict):
        return False, "Frontmatter must be a YAML dictionary"
    allowed = {"name", "description", "license", "allowed-tools", "metadata", "compatibility"}
    extra = set(fm.keys()) - allowed
    if extra:
        return False, f"Unexpected key(s): {', '.join(sorted(extra))}"
    name = str(fm.get("name") or "").strip()
    desc = str(fm.get("description") or "").strip()
    if not name or not re.match(r"^[a-z0-9-]+$", name) or name.startswith("-") or name.endswith("-") or "--" in name or len(name) > 64:
        return False, f"Invalid skill name: {name!r}"
    if not desc or "<" in desc or ">" in desc or len(desc) > 1024:
        return False, "Invalid skill description"
    return True, "Skill is valid!"


def validar_skill(pasta_skill: Path) -> tuple[bool, str]:
    """Valida uma pasta de skill offline usando o `quick_validate.py` do skill-creator (com fallback local)."""
    pasta_skill = Path(pasta_skill)
    mod = _carregar_validador_oficial()
    if mod is not None and hasattr(mod, "validate_skill"):
        try:
            ok, msg = mod.validate_skill(str(pasta_skill))
            if not ok:
                return False, str(msg)
        except Exception:  # noqa: BLE001
            ok, msg = _validar_fallback(pasta_skill)
            if not ok:
                return False, msg
    else:
        ok, msg = _validar_fallback(pasta_skill)
        if not ok:
            return False, msg

    # Guardrail extra do SKILL.md do skill-creator: manter corpo enxuto (<500 linhas)
    try:
        linhas = (pasta_skill / "SKILL.md").read_text(encoding="utf-8").splitlines()
        if len(linhas) > 500:
            return False, f"SKILL.md excede 500 linhas ({len(linhas)}); mova histórico para references/"
    except OSError as err:
        return False, str(err)
    return True, "Skill is valid!"


def _ler_frontmatter(skill_md: Path) -> tuple[dict, str] | None:
    """Lê apenas frontmatter YAML + corpo de um SKILL.md (Level 1 / Level 2)."""
    try:
        conteudo = skill_md.read_text(encoding="utf-8")
    except OSError:
        return None
    match = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n?(.*)$", conteudo, re.DOTALL)
    if not match:
        return None
    try:
        fm = yaml.safe_load(match.group(1))
    except yaml.YAMLError:
        return None
    if not isinstance(fm, dict):
        return None
    nome = str(fm.get("name") or "").strip()
    desc = str(fm.get("description") or "").strip()
    if not nome or not desc:
        return None
    return fm, match.group(2).strip()


def listar_skills(
    projeto=None,
    pasta: Path | None = None,
    incluir_meta: bool = False,
    incluir_online: bool = False,
) -> list[dict]:
    """Progressive Disclosure Nível 1: lista metadados (`name`, `description`, `etapas`, `modo`) offline."""
    cfg = config(projeto)
    if not cfg["ativo"] and pasta is None:
        return []
    raiz = Path(pasta) if pasta is not None else cfg["pasta"]
    if not raiz.exists():
        return []
    catalogo = _carregar_catalogo(raiz)
    encontradas: list[dict] = []
    for sub in sorted(raiz.iterdir()):
        if not sub.is_dir():
            continue
        skill_md = sub / "SKILL.md"
        if not skill_md.exists():
            continue
        lido = _ler_frontmatter(skill_md)
        if not lido:
            continue
        fm, _ = lido
        nome = str(fm.get("name") or "").strip()
        if not incluir_meta and nome in META_SKILLS:
            continue
        info_cat = catalogo.get(nome) or {}
        modo = str(info_cat.get("modo") or ("offline_auto" if nome.startswith("fabrica-canal-") else "personalizada"))
        if not incluir_online and modo == "online_api":
            continue
        etapas = list(info_cat.get("etapas") or (["roteiro"] if nome.startswith("fabrica-canal-") else []))
        encontradas.append({
            "name": nome,
            "description": str(fm.get("description") or "").strip(),
            "pasta": sub,
            "arquivo": skill_md,
            "eh_canal": nome.startswith("fabrica-canal-"),
            "canal": nome[len("fabrica-canal-"):] if nome.startswith("fabrica-canal-") else "",
            "pacote": str(info_cat.get("pacote") or ("canal" if nome.startswith("fabrica-canal-") else "local")),
            "etapas": etapas,
            "modo": modo,
        })
    return encontradas


def _tokens(texto: str) -> set[str]:
    norm = unicodedata.normalize("NFKD", texto or "").encode("ascii", "ignore").decode("ascii").lower()
    return {t for t in re.findall(r"[a-z0-9]{4,}", norm) if t not in _STOPWORDS and not t.isdigit()}


def _texto_do_roteiro(projeto) -> str:
    pasta = getattr(projeto, "pasta", None)
    if pasta is None:
        return ""
    for nome in ("roteiro.txt", "roteiro_limpo.txt"):
        arq = pasta / nome
        if arq.exists():
            try:
                return arq.read_text(encoding="utf-8")[:6000]
            except OSError:
                pass
    return ""


def selecionar_skills(
    projeto,
    texto_roteiro: str = "",
    limite: int | None = None,
    pasta: Path | None = None,
    etapa: str = "roteiro",
) -> list[dict]:
    """Seleciona offline as skills mais relevantes ao canal, etapa e tema do vídeo via Progressive Disclosure."""
    cfg = config(projeto)
    if not cfg["ativo"] and pasta is None:
        return []
    todas = listar_skills(projeto=projeto, pasta=pasta, incluir_meta=False, incluir_online=False)
    if not todas:
        return []
    lim = max(1, int(limite or cfg["max_skills"]))
    canal = _slug_kebab(nome_canal(projeto)) if projeto is not None else "geral"
    skill_alvo = nome_skill_canal(canal)
    eh_vox = "vox" in canal
    roteiro = texto_roteiro or (_texto_do_roteiro(projeto) if projeto is not None else "")
    nome_proj = getattr(projeto, "nome", "") if projeto is not None else ""
    tokens_video = _tokens(f"{nome_proj} {canal} {roteiro}")
    preferidas = PREFERIDAS_POR_ETAPA.get(etapa) or []

    pontuadas: list[tuple[float, dict]] = []
    for sk in todas:
        nome = sk["name"]
        score = 0.0

        # 1. Skill do próprio canal (prioridade máxima na etapa de roteiro)
        if sk["eh_canal"]:
            if etapa != "roteiro":
                continue
            if nome == skill_alvo:
                score += 120.0
            elif sk["canal"] and (sk["canal"] in canal or canal in sk["canal"]):
                score += 45.0
            else:
                continue
        # 2. Skills catalogadas explicitamente como `offline_auto` para esta etapa
        elif sk["modo"] == "offline_auto" and etapa in sk["etapas"]:
            pos = preferidas.index(nome) if nome in preferidas else len(preferidas)
            score += 70.0 - min(25.0, pos * 4.0)
            if nome == "vox-director":
                score += 22.0 if eh_vox else -18.0
            if nome in ("animated-infographic", "chart-animation") and re.search(
                r"\d+%|\$|bilh|milh|trilh|gr[aá]fico|estat[ií]st|dados|n[uú]mero", roteiro, re.I
            ):
                score += 14.0
            tokens_sk = _tokens(f"{nome} {sk['description']}")
            score += min(12.0, len(tokens_video & tokens_sk) * 3.0)
        # 3. Skills personalizadas (criadas pelo usuário fora do catálogo) ou `sob_demanda` com forte match de tema
        elif sk["modo"] == "personalizada":
            if etapa != "roteiro":
                continue
            tokens_sk = _tokens(f"{nome} {sk['description']}")
            comuns = tokens_video & tokens_sk
            if len(comuns) >= 2:
                score += 55.0 + min(30.0, len(comuns) * 8.0)
            elif len(comuns) == 1 and any(t in nome for t in comuns):
                score += 42.0
            else:
                continue
        else:
            # `sob_demanda` só entra se houver match explícito de 3+ termos e mesma etapa
            if etapa not in sk["etapas"]:
                continue
            tokens_sk = _tokens(f"{nome} {sk['description']}")
            comuns = tokens_video & tokens_sk
            if len(comuns) >= 3:
                score += 30.0 + min(15.0, len(comuns) * 3.0)
            else:
                continue

        pontuadas.append((score, sk))

    pontuadas.sort(key=lambda par: (-par[0], par[1]["name"]))
    return [sk for _, sk in pontuadas[:lim]]


def _extrato_editorial(skill_md: Path, limite_chars: int, eh_canal: bool = False) -> str:
    """Extrai somente diretrizes criativas/editoriais do SKILL.md, ignorando blocos de CLI/setup/código."""
    lido = _ler_frontmatter(skill_md)
    if not lido:
        return ""
    fm, corpo = lido
    if eh_canal:
        texto = "\n".join(l.rstrip() for l in corpo.splitlines()).strip()
        if len(texto) <= limite_chars:
            return texto
        cortado = texto[:limite_chars].rsplit("\n", 1)[0].strip()
        return f"{cortado}\n[... resumido; detalhes completos em {skill_md.name}]"

    # Remove blocos de código (```...```) — comandos bash/CLI/SDK não servem no prompt editorial da fábrica
    sem_codigo = re.sub(r"```.*?```", "", corpo, flags=re.DOTALL)
    # Remove tabelas gigantes de CLI/flags ou linhas de comando isoladas
    selecionadas: list[str] = []
    ignorar_secao = False
    for linha in sem_codigo.splitlines():
        l = linha.strip()
        if not l:
            continue
        if l.startswith("#"):
            cab = l.lstrip("#").strip().lower()
            ignorar_secao = any(t in cab for t in _SECOES_TECNICAS)
            if not ignorar_secao and not l.startswith("# "):
                selecionadas.append(l)
            continue
        if ignorar_secao:
            continue
        if l.startswith(("$ ", "npx ", "npm ", "pip ", "uv ", "python ", "curl ", "git ", "|---")):
            continue
        if re.search(r"(?:--[a-z-]+|\.py\b|\.mjs\b|localhost:|API_KEY|scripts/)", l):
            continue
        selecionadas.append(l)

    texto = "\n".join(selecionadas).strip()
    if len(texto) < 60:
        texto = str(fm.get("description") or "").strip()
    if len(texto) <= limite_chars:
        return texto
    return texto[:limite_chars].rsplit("\n", 1)[0].strip()


def contexto_para_etapa(
    projeto,
    etapa: str,
    texto_extra: str = "",
    limite_skills: int | None = None,
    limite_chars: int = 1100,
    forcar: bool = False,
    pasta: Path | None = None,
) -> str:
    """Progressive Disclosure Nível 2 por etapa (`roteiro`, `animacao`, `direcao`, `shorts`, `publicacao`)."""
    cfg = config(projeto)
    if not cfg["ativo"] and pasta is None:
        return ""
    arquivo_cache = "skills_usadas.txt" if etapa == "roteiro" else f"skills_{etapa}_usadas.txt"
    usado = projeto.pasta / arquivo_cache
    if not forcar and usado.exists():
        try:
            return usado.read_text(encoding="utf-8")
        except OSError:
            pass

    lim_sk = limite_skills or (cfg["max_skills"] if etapa == "roteiro" else 2)
    lim_ch = cfg["max_caracteres"] if etapa == "roteiro" else min(limite_chars, cfg["max_caracteres"])
    escolhidas = selecionar_skills(projeto, texto_roteiro=texto_extra, limite=lim_sk, pasta=pasta, etapa=etapa)
    if not escolhidas:
        return ""

    orcamento_por_skill = max(360, lim_ch // len(escolhidas))
    blocos: list[str] = []
    for sk in escolhidas:
        extrato = _extrato_editorial(sk["arquivo"], orcamento_por_skill, eh_canal=sk["eh_canal"])
        if extrato:
            blocos.append(f"### Skill: {sk['name']}\n{extrato}")
    if not blocos:
        return ""

    rotulos = {
        "roteiro": "planejamento de cenas e narrativa",
        "animacao": "animações contextuais, ritmo visual e infográficos",
        "direcao": "direção cinematográfica, câmera e princípios de movimento",
        "shorts": "escolha de trechos verticais, ganchos e retenção de Shorts/Reels",
        "publicacao": "copywriting de título, descrição, thumbnail e linguagem humana",
    }
    alvo_txt = rotulos.get(etapa, etapa)
    texto = (
        f"Skills locais ativas para {alvo_txt} (offline — aplique estes princípios práticos "
        f"sempre respeitando o formato JSON e as regras da fábrica):\n\n"
        + "\n\n".join(blocos)
    )
    if len(texto) > lim_ch + 260:
        texto = texto[: lim_ch + 260].rsplit("\n", 1)[0].strip()
    try:
        usado.write_text(texto, encoding="utf-8")
    except OSError:
        pass
    return texto


def contexto_para_agente(projeto, forcar: bool = False, pasta: Path | None = None) -> str:
    """Atalho compatível para o agente de roteiro (etapa `roteiro`), congelado em `skills_usadas.txt`."""
    return contexto_para_etapa(projeto, etapa="roteiro", forcar=forcar, pasta=pasta)


def _carregar_perfil_yaml(canal: str) -> dict:
    """Carrega um perfil de `perfis/<canal>.yaml` resolvendo `base:` quando existir."""
    arq = RAIZ / "perfis" / f"{canal}.yaml"
    if not arq.exists():
        return {}
    try:
        dados = yaml.safe_load(arq.read_text(encoding="utf-8")) or {}
    except (OSError, yaml.YAMLError):
        return {}
    if not isinstance(dados, dict):
        return {}
    base_nome = dados.get("base")
    if base_nome:
        base_arq = RAIZ / "perfis" / str(base_nome)
        if base_arq.exists():
            try:
                base = yaml.safe_load(base_arq.read_text(encoding="utf-8")) or {}
                if isinstance(base, dict):
                    combinado = dict(base)
                    for k, v in dados.items():
                        if isinstance(v, dict) and isinstance(combinado.get(k), dict):
                            combinado[k] = {**combinado[k], **v}
                        else:
                            combinado[k] = v
                    return combinado
            except (OSError, yaml.YAMLError):
                pass
    return dados


def _ler_aprendizados_canal(canal: str) -> list[dict]:
    from fabrica.core import aprendizados as mod_ap
    arq = mod_ap.PASTA / f"{canal}.json"
    if not arq.exists():
        return []
    try:
        itens = json.loads(arq.read_text(encoding="utf-8"))
        return itens if isinstance(itens, list) else []
    except (OSError, ValueError):
        return []


def _extrair_padroes_do_projeto(projeto) -> tuple[list[str], list[str], dict]:
    """Extrai buscas aprovadas, armadilhas e métricas do `cenas.json` da produção concluída."""
    boas: list[str] = []
    armadilhas: list[str] = []
    stats = {"total": 0, "videos": 0, "animacoes": 0, "wikimedia": 0}
    if projeto is None or not projeto.existe("cenas.json"):
        return boas, armadilhas, stats
    try:
        cenas_lista = projeto.ler_json("cenas.json").get("cenas") or []
    except Exception:  # noqa: BLE001
        return boas, armadilhas, stats

    stats["total"] = len(cenas_lista)
    for c in cenas_lista:
        midia = c.get("midia") or {}
        fonte = str(midia.get("fonte") or "")
        if midia.get("tipo") == "video" and fonte != "animation_ai":
            stats["videos"] += 1
        if fonte == "animation_ai":
            stats["animacoes"] += 1
        if fonte == "wikimedia":
            stats["wikimedia"] += 1
        nota = (c.get("conferencia") or {}).get("nota") or (c.get("captura") or {}).get("nota") or 0
        busca = str(c.get("busca") or "").strip()
        if busca and (fonte == "wikimedia" or nota >= 70):
            item = f"`{busca}` ({fonte or 'acervo'})"
            if item not in boas:
                boas.append(item)
        if c.get("anim_falhou"):
            motivo = str((c["anim_falhou"] or {}).get("motivo") or "falha de render")[:80]
            arm = f"Evitar cena animada com falha similar a '{(c.get('texto') or '')[:45]}': {motivo}"
            if arm not in armadilhas:
                armadilhas.append(arm)
        elif len(c.get("rejeitadas") or []) >= 2 and busca:
            arm = f"Busca genérica/difícil `{busca}` gerou {len(c['rejeitadas'])} rejeições — prefira termos concretos"
            if arm not in armadilhas:
                armadilhas.append(arm)
    return boas[:12], armadilhas[:8], stats


def _sanitizar_desc(texto: str) -> str:
    limpo = re.sub(r"[<>]+", "", " ".join((texto or "").split()))
    return limpo[:950]


def _cortar_limpo(texto: str, limite: int) -> str:
    limpo = " ".join((texto or "").split())
    if len(limpo) <= limite:
        return limpo
    trecho = limpo[:limite]
    for sep in (". ", "; ", ") "):
        pos = trecho.rfind(sep)
        if pos >= int(limite * 0.6):
            return trecho[: pos + 1].strip()
    return trecho.rsplit(" ", 1)[0].rstrip(",;:") + "..."


def _construir_skill_md(
    canal: str,
    perfil: dict,
    correcoes: list[dict],
    boas_recentes: list[str],
    armadilhas_recentes: list[str],
) -> tuple[str, str]:
    """Monta `SKILL.md` enxuto no padrão `skill-creator` + `references/historico.md` (Progressive Disclosure)."""
    nome_sk = nome_skill_canal(canal)
    titulo_canal = str(perfil.get("nome") or canal).strip()
    voz_vel = ((perfil.get("voz") or {}).get("velocidade")) or ((config_geral().get("voz") or {}).get("velocidade"))
    max_seg = ((perfil.get("cenas") or {}).get("segundos_maximo")) or ((config_geral().get("cenas") or {}).get("segundos_maximo")) or 5
    anim_cfg = perfil.get("animation_ai") or {}
    tema_anim = anim_cfg.get("tema") or ((config_geral().get("animation_ai") or {}).get("tema")) or "contexto"
    trilha_kit = ((perfil.get("trilha") or {}).get("kit_efeitos")) or ""
    musica_dir = str(perfil.get("musica") or "").strip()
    diretrizes = " ".join(str(perfil.get("diretrizes") or "").split())
    orientacao_midia = " ".join(str(((perfil.get("midia_real") or {}).get("orientacao")) or "").split())

    desc = _sanitizar_desc(
        f"Diretrizes editoriais, padrões visuais, ritmo e buscas aprovadas do canal '{canal}' ({titulo_canal}) "
        f"na Fábrica de Vídeos. Use automaticamente ao planejar cenas, escolher mídias reais (Wikimedia/Pexels), "
        f"definir animações contextuais e revisar vídeos produzidos com o perfil {canal}."
    )

    frontmatter = yaml.safe_dump(
        {
            "name": nome_sk,
            "description": desc,
            "metadata": {
                "owner": "fabrica-para-amigo",
                "canal": canal,
                "modo": "offline-auto",
            },
        },
        allow_unicode=True,
        sort_keys=False,
    ).strip()

    regras: list[str] = []
    if max_seg:
        regras.append(
            f"- **Ritmo de corte (máximo {max_seg}s por cena)**: quebre falas longas em cortes curtos para manter retenção visual contínua sem planos arrastados."
        )
    if voz_vel and float(voz_vel) != 1.0:
        regras.append(
            f"- **Velocidade da narração ({voz_vel}x)**: escreva e planeje transições considerando a cadência acelerada do canal."
        )
    regras.append(
        "- **Legendas limpas**: nunca inclua travessões (`—` ou `–`) nas legendas; substitua por vírgula ou ponto para manter leitura natural na tela."
    )
    if tema_anim:
        regras.append(
            f"- **Visual contextual (`tema: {tema_anim}`)**: varie os estilos visuais conforme o sentido de cada trecho do roteiro (dados, tensão, história, humor, tecnologia) e evite repetir o mesmo estilo em duas animações consecutivas."
        )
    if trilha_kit or musica_dir:
        pecas = []
        if musica_dir:
            pecas.append(f"trilhas em `{musica_dir}`")
        if trilha_kit:
            pecas.append(f"foley `{trilha_kit}`")
        regras.append(f"- **Identidade sonora local**: mantenha coerência usando {' e '.join(pecas)}.")
    if diretrizes:
        regras.append(f"- **Direção narrativa do canal**: {_cortar_limpo(diretrizes, 220)}")
    if orientacao_midia:
        regras.append(f"- **Critério de mídia real**: {_cortar_limpo(orientacao_midia, 260)}")

    trocas_busca: list[str] = []
    evitar_anim: list[str] = []
    lacunas: list[str] = []
    for r in reversed(correcoes):
        tipo = r.get("tipo")
        esc = str(r.get("escolha") or "").strip()
        busc = str(r.get("agente_buscou") or "").strip()
        fala = str(r.get("fala") or "").strip()[:80]
        if tipo == "busca" and esc and esc.lower() != busc.lower():
            item = f"Prefira `{esc}` em vez de `{busc}`" if busc else f"Prefira buscas objetivas como `{esc}`"
            if item not in trocas_busca:
                trocas_busca.append(item)
        elif tipo == "foto" and fala:
            item = f"Em falas como \"{fala}\", foto real funcionou melhor que animação"
            if item not in evitar_anim:
                evitar_anim.append(item)
        elif tipo == "upload" and (busc or fala):
            item = f"Bancos gratuitos falharam para `{busc or fala}` — busque referência histórica/específica"
            if item not in lacunas:
                lacunas.append(item)

    linhas_md = [
        "---",
        frontmatter,
        "---",
        "",
        f"# Canal `{canal}` — Guia Editorial Offline",
        "",
        "## Por que estas regras importam",
        "Este guia consolida o que realmente funcionou nos vídeos deste canal (perfil, buscas aprovadas e correções do editor) para evitar retrabalho e manter consistência visual.",
    ]

    padroes_ativos = [*boas_recentes[:6], *trocas_busca[:6]]
    if padroes_ativos:
        linhas_md += ["", "## Padrões de busca que funcionam aqui"]
        for item in padroes_ativos[:8]:
            linhas_md.append(f"- {item}")

    armadilhas_ativas = [*armadilhas_recentes[:5], *evitar_anim[:3], *lacunas[:3]]
    if armadilhas_ativas:
        linhas_md += ["", "## Armadilhas para evitar"]
        for item in armadilhas_ativas[:7]:
            linhas_md.append(f"- {item}")

    linhas_md += [
        "",
        "## Regras essenciais do canal",
        *regras,
        "",
        "## Referências detalhadas",
        "- Para histórico acumulado de buscas aprovadas, rejeições e correções do editor, consulte `references/historico.md` quando precisar investigar casos antigos.",
    ]

    skill_md = "\n".join(linhas_md[:MAX_LINHAS_SKILL]).strip() + "\n"

    agora = datetime.now().strftime("%Y-%m-%d %H:%M")
    hist = [
        f"# Histórico consolidado do canal `{canal}`",
        "",
        f"Atualizado automaticamente offline em {agora}.",
        "",
        "## Buscas aprovadas recentes",
        *([f"- {b}" for b in boas_recentes] or ["- Nenhuma produção consolidada ainda."]),
        "",
        "## Correções registradas no editor (mais recentes)",
        *(
            [
                f"- [{r.get('tipo', 'busca')}] Fala: \"{str(r.get('fala') or '')[:100]}\" | "
                f"Agente: `{r.get('agente_buscou') or ''}` -> Escolha: `{r.get('escolha') or r.get('tipo')}`"
                for r in correcoes[-25:]
            ]
            or ["- Nenhuma correção manual registrada ainda."]
        ),
        "",
        "## Armadilhas registradas",
        *([f"- {a}" for a in armadilhas_recentes] or ["- Nenhuma armadilha registrada ainda."]),
    ]
    historico_md = "\n".join(hist).strip() + "\n"
    return skill_md, historico_md


def _mesclar_historico_existente(pasta_skill: Path, boas_novas: list[str], armadilhas_novas: list[str]) -> tuple[list[str], list[str]]:
    """Preserva buscas/armadilhas já aprendidas em vídeos anteriores do mesmo canal."""
    boas = list(boas_novas)
    armadilhas = list(armadilhas_novas)
    hist_arq = pasta_skill / "references" / "historico.md"
    if not hist_arq.exists():
        return boas, armadilhas
    try:
        secao = ""
        for linha in hist_arq.read_text(encoding="utf-8").splitlines():
            l = linha.strip()
            if l.startswith("## "):
                secao = l.lower()
                continue
            if not l.startswith("- ") or "nenhuma " in l.lower():
                continue
            item = l[2:].strip()
            if "aprovadas" in secao and item not in boas and len(boas) < 20:
                boas.append(item)
            elif "armadilhas" in secao and item not in armadilhas and len(armadilhas) < 15:
                armadilhas.append(item)
    except OSError:
        pass
    return boas, armadilhas


def salvar_skill_do_canal(
    canal: str,
    projeto=None,
    pasta_skills: Path | None = None,
    log=print,
) -> Path | None:
    """Cria ou atualiza `.agents/skills/fabrica-canal-<canal>/SKILL.md`, validado offline via `quick_validate.py`."""
    cfg = config(projeto)
    if not cfg["ativo"] and pasta_skills is None:
        return None
    if not cfg["auto_atualizar"] and pasta_skills is None:
        return None

    raiz = Path(pasta_skills) if pasta_skills is not None else cfg["pasta"]
    nome_sk = nome_skill_canal(canal)
    destino = raiz / nome_sk

    perfil = _carregar_perfil_yaml(canal)
    if not perfil and projeto is not None and isinstance(getattr(projeto, "perfil", None), dict):
        perfil = projeto.perfil
    correcoes = _ler_aprendizados_canal(canal)
    boas_proj, arm_proj, _ = _extrair_padroes_do_projeto(projeto)
    boas, armadilhas = _mesclar_historico_existente(destino, boas_proj, arm_proj)

    skill_md, historico_md = _construir_skill_md(canal, perfil, correcoes, boas, armadilhas)

    try:
        with _TRAVA:
            raiz.mkdir(parents=True, exist_ok=True)
            with tempfile.TemporaryDirectory(prefix="skill_stage_") as tmp:
                stage = Path(tmp) / nome_sk
                (stage / "references").mkdir(parents=True, exist_ok=True)
                (stage / "SKILL.md").write_text(skill_md, encoding="utf-8", newline="\n")
                (stage / "references" / "historico.md").write_text(historico_md, encoding="utf-8", newline="\n")

                ok, msg = validar_skill(stage)
                if not ok:
                    log(f"  skills locais (offline): validação recusou '{nome_sk}': {msg}")
                    return None

                destino.mkdir(parents=True, exist_ok=True)
                (destino / "references").mkdir(parents=True, exist_ok=True)
                shutil.copy2(stage / "SKILL.md", destino / "SKILL.md")
                shutil.copy2(stage / "references" / "historico.md", destino / "references" / "historico.md")
        return destino
    except Exception:  # noqa: BLE001 - skill nunca derruba produção
        return None


def preparar_para_producao(projeto, log=print, pasta_skills: Path | None = None) -> list[str]:
    """Chamado no início da esteira: garante a skill do canal e ativa skills relevantes offline por etapa."""
    cfg = config(projeto)
    if not cfg["ativo"] and pasta_skills is None:
        return []
    try:
        canal = nome_canal(projeto)
        raiz = Path(pasta_skills) if pasta_skills is not None else cfg["pasta"]
        skill_dir = raiz / nome_skill_canal(canal)
        if not (skill_dir / "SKILL.md").exists() and cfg["auto_atualizar"]:
            salvar_skill_do_canal(canal, projeto=projeto, pasta_skills=raiz, log=log)
        escolhidas = selecionar_skills(projeto, pasta=raiz, etapa="roteiro")
        if escolhidas:
            contexto_para_etapa(projeto, etapa="roteiro", pasta=raiz)
            nomes = [s["name"] for s in escolhidas]
            anim_nomes = [s["name"] for s in selecionar_skills(projeto, pasta=raiz, etapa="animacao", limite=2)]
            shorts_nomes = [s["name"] for s in selecionar_skills(projeto, pasta=raiz, etapa="shorts", limite=2)]
            pub_nomes = [s["name"] for s in selecionar_skills(projeto, pasta=raiz, etapa="publicacao", limite=2)]
            resumo_etapas = f"roteiro=[{', '.join(nomes)}]"
            if anim_nomes:
                resumo_etapas += f", animacao=[{', '.join(anim_nomes)}]"
            if shorts_nomes:
                resumo_etapas += f", shorts=[{', '.join(shorts_nomes)}]"
            if pub_nomes:
                resumo_etapas += f", publicacao=[{', '.join(pub_nomes)}]"
            log(f"  skills locais (offline): ativadas para '{projeto.nome}' -> {resumo_etapas}")
            return nomes
    except Exception:  # noqa: BLE001
        pass
    return []


def atualizar_apos_producao(projeto, resultado: dict | None = None, log=print, pasta_skills: Path | None = None) -> Path | None:
    """Chamado ao fim da esteira: evolui a skill do canal com o que funcionou e valida com `quick_validate.py`."""
    cfg = config(projeto)
    if not cfg["ativo"] and pasta_skills is None:
        return None
    if not cfg["auto_atualizar"] and pasta_skills is None:
        return None
    try:
        canal = nome_canal(projeto)
        destino = salvar_skill_do_canal(canal, projeto=projeto, pasta_skills=pasta_skills, log=log)
        if destino is not None:
            log(f"  skills locais (offline): skill '{destino.name}' atualizada e validada (quick_validate OK)")
            try:
                from fabrica.infra import memoria_claude
                memoria_claude.registrar_observacao(
                    projeto,
                    tipo="change",
                    titulo=f"Skill local '{destino.name}' atualizada offline",
                    subtitulo=f"Canal {canal} · validada via skill-creator",
                    narrativa=f"SKILL.md e references/historico.md do canal '{canal}' consolidados após '{projeto.nome}'.",
                    fatos=[f"Skill validada em {destino / 'SKILL.md'}"],
                    conceitos=[canal, "skill-creator", destino.name],
                )
            except Exception:  # noqa: BLE001
                pass
        return destino
    except Exception:  # noqa: BLE001
        return None


def semear_skills_iniciais(canais: list[str] | None = None, pasta_skills: Path | None = None, log=print) -> list[Path]:
    """Gera e valida offline as skills iniciais para os canais principais da fábrica."""
    alvos = canais or ["vox", "vox-puro", "documentario"]
    criadas: list[Path] = []
    for c in alvos:
        if not (RAIZ / "perfis" / f"{c}.yaml").exists() and not (RAIZ / "aprendizados" / f"{c}.json").exists():
            continue
        dest = salvar_skill_do_canal(c, projeto=None, pasta_skills=pasta_skills, log=log)
        if dest is not None:
            criadas.append(dest)
    if criadas:
        log(f"  skills locais (offline): {len(criadas)} skill(s) de canal semeadas e validadas")
    return criadas
