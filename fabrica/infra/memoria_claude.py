"""Integração 100% offline e automática do claude-mem (SQLite + FTS5 local) com a Fábrica de Vídeos.

Lê e grava direto no banco local `~/.claude-mem/claude-mem.db` (sem chamadas de rede, sem gastar API e sem
depender do worker HTTP estar ligado — mas 100% compatível com o viewer web e `npx claude-mem search`):
- Ao iniciar a criação de um vídeo (`iniciar_producao`), abre uma sessão em `sdk_sessions` e consulta via
  FTS5 memórias relevantes de vídeos anteriores (buscas que funcionaram, marcas/figuras públicas, correções
  do editor e armadilhas evitadas), congelando em `memoria_claude_usada.txt` para o agente de roteiro.
- Cada correção no editor (`aprendizados.registrar`) grava uma observação pesquisável no `claude-mem.db`.
- Ao finalizar a esteira (`finalizar_producao`), consolida as buscas aprovadas, temas contextuais usados,
  rejeições evitáveis e resumo de qualidade em `observations` + `session_summaries`.

Qualquer falha de IO ou ausência do banco é silenciada (fail-open): a memória ajuda, nunca trava um vídeo.
"""
from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import threading
import time
from typing import Any

from fabrica.core.config import RAIZ, config_geral

PROJETO_PADRAO = "fabrica-para-amigo"
BANCO_PADRAO = Path.home() / ".claude-mem" / "claude-mem.db"
MAX_RESULTADOS_PADRAO = 8
_TRAVA = threading.Lock()

_STOPWORDS = {
    "para", "como", "mais", "muito", "isso", "esse", "essa", "este", "esta", "aqui", "onde", "quando",
    "porque", "sobre", "entre", "depois", "antes", "ainda", "tambem", "também", "tudo", "todos", "todas",
    "cada", "outro", "outra", "outros", "outras", "mesmo", "mesma", "apenas", "quase", "sempre", "nunca",
    "agora", "pelo", "pela", "pelos", "pelas", "numa", "num", "seus", "suas", "nosso", "nossa", "voce",
    "você", "eles", "elas", "foram", "eram", "esta", "está", "estao", "estão", "tinha", "fazer", "feito",
    "pode", "podem", "video", "vídeo", "cena", "cenas", "with", "that", "this", "from", "have", "were",
    "been", "their", "about", "there", "which", "would", "could", "should", "into", "they", "them", "then",
}


def config(projeto=None) -> dict:
    base = config_geral().get("claude_mem") or {}
    if projeto is not None:
        base = {**base, **(getattr(projeto, "config", None) or {}).get("claude_mem", {}),
                **(getattr(projeto, "perfil", None) or {}).get("claude_mem", {})}
    return {
        "ativo": base.get("ativo", True) is not False,
        "banco": str(base.get("banco") or "").strip(),
        "projeto": str(base.get("projeto") or PROJETO_PADRAO).strip() or PROJETO_PADRAO,
        "max_resultados": int(base.get("max_resultados") or MAX_RESULTADOS_PADRAO),
    }


def banco_path(projeto=None) -> Path:
    cfg = config(projeto)
    return Path(cfg["banco"]).expanduser() if cfg["banco"] else BANCO_PADRAO


def _conectar(caminho: Path, somente_leitura: bool = False) -> sqlite3.Connection:
    if somente_leitura:
        con = sqlite3.connect(f"file:{caminho}?mode=ro", uri=True, timeout=5.0)
    else:
        con = sqlite3.connect(str(caminho), timeout=5.0)
        con.execute("PRAGMA foreign_keys = ON")
        con.execute("PRAGMA busy_timeout = 5000")
    con.row_factory = sqlite3.Row
    return con


def disponivel(projeto=None) -> bool:
    cfg = config(projeto)
    if not cfg["ativo"]:
        return False
    db = banco_path(projeto)
    if not db.exists():
        return False
    try:
        with _conectar(db, somente_leitura=True) as con:
            tabelas = {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        return {"sdk_sessions", "observations", "session_summaries"} <= tabelas
    except sqlite3.Error:
        return False


def _agora() -> tuple[str, int]:
    now = datetime.now(timezone.utc)
    return now.isoformat(timespec="milliseconds").replace("+00:00", "Z"), int(time.time() * 1000)


def _canal(projeto) -> str:
    perfil = str((getattr(projeto, "dados", {}) or {}).get("perfil") or "")
    return Path(perfil).stem or "geral"


def _sessao_id(projeto) -> str:
    nome = getattr(projeto, "nome", None) or "geral"
    return f"fabrica:{nome}"


def _garantir_sessao(con: sqlite3.Connection, sessao_id: str, projeto_nome: str, prompt: str = "") -> None:
    iso, epoch_ms = _agora()
    con.execute(
        """
        INSERT OR IGNORE INTO sdk_sessions (
            content_session_id, memory_session_id, project, platform_source,
            user_prompt, started_at, started_at_epoch, status, cwd, project_key_source
        ) VALUES (?, ?, ?, 'fabrica-videos', ?, ?, ?, 'active', ?, 'fabrica')
        """,
        (sessao_id, sessao_id, projeto_nome, (prompt or "")[:500], iso, epoch_ms, str(RAIZ)),
    )


def _palavras_chave(texto: str, limite: int = 12) -> list[str]:
    tokens = re.findall(r"[A-Za-zÀ-ÿ0-9]{4,}", (texto or "").lower())
    cont = Counter(t for t in tokens if t not in _STOPWORDS and not t.isdigit())
    # preserva também anos marcantes (1500–2030)
    anos = Counter(re.findall(r"\b(?:1[5-9]\d\d|20[0-2]\d)\b", texto or ""))
    principais = [w for w, _ in cont.most_common(limite)]
    for ano, _ in anos.most_common(3):
        if ano not in principais:
            principais.append(ano)
    return principais[:limite]


def _texto_do_roteiro(projeto) -> str:
    for nome in ("roteiro.txt", "roteiro_limpo.txt"):
        caminho = getattr(projeto, "pasta", None)
        if caminho is not None and (caminho / nome).exists():
            try:
                return (caminho / nome).read_text(encoding="utf-8")[:6000]
            except OSError:
                pass
    return ""


def registrar_observacao(
    projeto,
    tipo: str,
    titulo: str,
    narrativa: str = "",
    fatos: list[str] | None = None,
    conceitos: list[str] | None = None,
    subtitulo: str = "",
    sessao_id: str | None = None,
    banco: Path | None = None,
) -> int | None:
    """Grava uma observação deduplicada no claude-mem.db local (dispara triggers FTS5 automaticamente)."""
    cfg = config(projeto)
    if not cfg["ativo"]:
        return None
    db = banco or banco_path(projeto)
    if not db.exists():
        return None
    sid = sessao_id or (_sessao_id(projeto) if projeto is not None else "fabrica:sistema")
    proj_key = cfg["projeto"]
    fatos_json = json.dumps(list(fatos or []), ensure_ascii=False)
    conceitos_json = json.dumps(list(conceitos or []), ensure_ascii=False)
    texto_cheio = " ".join(p for p in (titulo, subtitulo, narrativa, *(fatos or [])) if p).strip()
    chash = hashlib.sha256(f"{proj_key}|{tipo}|{titulo.strip().lower()}|{narrativa.strip()[:240]}".encode("utf-8")).hexdigest()[:32]
    norm_key = re.sub(r"[^a-z0-9]+", " ", titulo.lower()).strip()[:80]
    iso, epoch_ms = _agora()
    try:
        with _TRAVA, _conectar(db) as con:
            _garantir_sessao(con, sid, proj_key, f"Sessão da fábrica ({sid})")
            existente = con.execute(
                "SELECT id FROM observations WHERE project = ? AND content_hash = ? LIMIT 1",
                (proj_key, chash),
            ).fetchone()
            if existente:
                con.execute(
                    "UPDATE observations SET occurrence_count = occurrence_count + 1, last_reinforced = ? WHERE id = ?",
                    (iso, existente["id"]),
                )
                return int(existente["id"])
            cur = con.execute(
                """
                INSERT INTO observations (
                    memory_session_id, project, text, type, title, subtitle, facts, narrative, concepts,
                    created_at, created_at_epoch, content_hash, generated_by_model, agent_type,
                    title_norm_key, last_reinforced
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'fabrica-offline', 'fabrica-videos', ?, ?)
                """,
                (
                    sid, proj_key, texto_cheio, tipo, titulo[:180], subtitulo[:240],
                    fatos_json, narrativa[:2000], conceitos_json, iso, epoch_ms, chash, norm_key, iso,
                ),
            )
            return int(cur.lastrowid)
    except sqlite3.Error:
        return None


def buscar_observacoes(projeto, consulta: str = "", limite: int | None = None, banco: Path | None = None) -> list[dict]:
    """Busca progressiva 100% offline via FTS5 (observations_fts) + fallback por recência/relevância."""
    cfg = config(projeto)
    if not cfg["ativo"]:
        return []
    db = banco or banco_path(projeto)
    if not db.exists():
        return []
    lim = max(1, int(limite or cfg["max_resultados"]))
    proj_key = cfg["projeto"]
    termos = _palavras_chave(consulta, limite=10)
    if projeto is not None:
        canal_nome = _canal(projeto)
        if canal_nome and canal_nome not in ("geral", *termos):
            termos.append(canal_nome)
    achados: list[dict] = []
    vistos: set[int] = set()
    try:
        with _conectar(db, somente_leitura=True) as con:
            if termos:
                fts_q = " OR ".join(f'"{t}"' for t in termos if t.isalnum())
                if fts_q:
                    try:
                        rows = con.execute(
                            """
                            SELECT o.id, o.type, o.title, o.subtitle, o.facts, o.narrative, o.concepts, o.created_at
                            FROM observations_fts f
                            JOIN observations o ON o.id = f.rowid
                            WHERE o.project = ? AND observations_fts MATCH ?
                            ORDER BY bm25(observations_fts), o.created_at_epoch DESC
                            LIMIT ?
                            """,
                            (proj_key, fts_q, lim),
                        ).fetchall()
                        for r in rows:
                            vistos.add(int(r["id"]))
                            achados.append(dict(r))
                    except sqlite3.Error:
                        pass
            if len(achados) < lim:
                faltam = lim - len(achados)
                rows = con.execute(
                    """
                    SELECT id, type, title, subtitle, facts, narrative, concepts, created_at
                    FROM observations
                    WHERE project = ?
                    ORDER BY occurrence_count DESC, created_at_epoch DESC
                    LIMIT ?
                    """,
                    (proj_key, faltam + len(vistos)),
                ).fetchall()
                for r in rows:
                    if int(r["id"]) not in vistos and len(achados) < lim:
                        vistos.add(int(r["id"]))
                        achados.append(dict(r))
    except sqlite3.Error:
        return []
    return achados


def _formatar_observacao(obs: dict) -> str:
    tipo = (obs.get("type") or "nota").upper()
    titulo = (obs.get("title") or "").strip()
    detalhe = ""
    try:
        fatos = json.loads(obs.get("facts") or "[]")
        if isinstance(fatos, list) and fatos:
            detalhe = "; ".join(str(x).strip() for x in fatos[:2] if str(x).strip())
    except (ValueError, TypeError):
        pass
    if not detalhe:
        detalhe = (obs.get("narrative") or obs.get("subtitle") or "").strip()
    detalhe = detalhe[:220]
    return f"- [{tipo}] {titulo}: {detalhe}" if detalhe else f"- [{tipo}] {titulo}"


def contexto_para_agente(projeto, forcar: bool = False) -> str:
    """Recupera memórias relevantes do claude-mem offline e congela em memoria_claude_usada.txt."""
    if not disponivel(projeto):
        return ""
    usado = projeto.pasta / "memoria_claude_usada.txt"
    if not forcar and usado.exists():
        try:
            return usado.read_text(encoding="utf-8")
        except OSError:
            pass
    roteiro = _texto_do_roteiro(projeto)
    consulta = f"{projeto.nome} {_canal(projeto)} {roteiro}"
    obs = buscar_observacoes(projeto, consulta=consulta)
    if not obs:
        return ""
    linhas = [_formatar_observacao(o) for o in obs if o.get("title")]
    texto = (
        "Memória persistente da fábrica (claude-mem offline, de vídeos e decisões anteriores — "
        "aproveite o que funcionar e evite repetir erros já corrigidos):\n"
        + "\n".join(linhas)
    ) if linhas else ""
    try:
        usado.write_text(texto, encoding="utf-8")
    except OSError:
        pass
    return texto


def iniciar_producao(projeto, log=print) -> str | None:
    """Abre sessão offline da produção no claude-mem e pré-carrega memórias relevantes para o vídeo."""
    if not disponivel(projeto):
        return None
    sid = _sessao_id(projeto)
    cfg = config(projeto)
    roteiro = _texto_do_roteiro(projeto)
    resumo_inicio = " ".join(roteiro.split())[:240]
    prompt = f"Produção '{projeto.nome}' (perfil {_canal(projeto)}): {resumo_inicio}"
    try:
        with _TRAVA, _conectar(banco_path(projeto)) as con:
            _garantir_sessao(con, sid, cfg["projeto"], prompt)
        ctx_txt = contexto_para_agente(projeto)
        qtd = len([l for l in ctx_txt.splitlines() if l.startswith("- [")])
        if qtd:
            log(f"  claude-mem (offline): {qtd} memória(s) relevante(s) carregadas para '{projeto.nome}'")
        return sid
    except Exception:  # noqa: BLE001 - memória nunca derruba a produção
        return None


def registrar_correcao(projeto, registro: dict) -> None:
    """Espelha automaticamente no claude-mem.db qualquer correção feita pelo usuário no editor."""
    if not disponivel(projeto):
        return
    tipo_c = registro.get("tipo") or "busca"
    fala = (registro.get("fala") or "").strip()[:140]
    buscou = (registro.get("agente_buscou") or "").strip()
    escolha = (registro.get("escolha") or "").strip()
    canal_nome = _canal(projeto)
    if tipo_c == "busca":
        titulo = f"Correção de busca ({canal_nome}): '{escolha or buscou}'"
        narr = f"Na fala '{fala}', o agente buscou '{buscou}', mas a pessoa trocou por '{escolha}'."
        fatos = [f"Preferir busca '{escolha}' no lugar de '{buscou}'"]
    elif tipo_c == "upload":
        titulo = f"Lacuna nos bancos ({canal_nome}): {buscou or fala[:50]}"
        narr = f"Os bancos gratuitos não atenderam '{fala}' (busca '{buscou}'); a pessoa subiu imagem própria."
        fatos = [f"Assunto '{buscou or fala[:60]}' pode exigir busca mais específica ou imagem dedicada"]
    else:
        titulo = f"Preferência visual ({canal_nome}): foto no lugar de animação"
        narr = f"Na fala '{fala}', a pessoa preferiu manter foto real em vez de animação ({registro.get('visual')})."
        fatos = ["Evitar animação forçada quando a foto real já explica melhor a cena"]
    registrar_observacao(
        projeto,
        tipo="change" if tipo_c == "foto" else "bugfix",
        titulo=titulo,
        subtitulo=f"Canal {canal_nome} · projeto {projeto.nome}",
        narrativa=narr,
        fatos=fatos,
        conceitos=[canal_nome, tipo_c, "correcao-editor"],
    )


def finalizar_producao(projeto, resultado: dict | None = None, log=print) -> None:
    """Consolida automaticamente no claude-mem.db o que deu certo e o que evitar ao fim da esteira."""
    if not disponivel(projeto):
        return
    sid = _sessao_id(projeto)
    cfg = config(projeto)
    canal_nome = _canal(projeto)
    cenas_lista = []
    if projeto.existe("cenas.json"):
        try:
            cenas_lista = projeto.ler_json("cenas.json").get("cenas") or []
        except Exception:
            cenas_lista = []
    total = len(cenas_lista)
    n_vid = sum(1 for c in cenas_lista if (c.get("midia") or {}).get("tipo") == "video" and (c.get("midia") or {}).get("fonte") != "animation_ai")
    n_anim = sum(1 for c in cenas_lista if (c.get("midia") or {}).get("fonte") == "animation_ai")
    n_wiki = sum(1 for c in cenas_lista if (c.get("midia") or {}).get("fonte") == "wikimedia")
    n_ia = sum(1 for c in cenas_lista if not c.get("midia"))

    # Buscas aprovadas com nota alta ou Wikimedia (marcas/figuras públicas)
    boas = []
    for c in cenas_lista:
        nota = ((c.get("conferencia") or {}).get("nota") or (c.get("captura") or {}).get("nota") or 0)
        fonte = (c.get("midia") or {}).get("fonte") or ""
        busca = (c.get("busca") or "").strip()
        if busca and (fonte == "wikimedia" or nota >= 70):
            tag = f"{busca} ({fonte})"
            if tag not in boas:
                boas.append(tag)
        if len(boas) >= 8:
            break
    if boas:
        registrar_observacao(
            projeto,
            tipo="discovery",
            titulo=f"Buscas aprovadas em {projeto.nome} ({canal_nome})",
            subtitulo=f"{total} cenas · {n_vid} vídeos · {n_anim} animações · {n_wiki} Wikimedia",
            narrativa="Buscas de acervo que renderam mídia aprovada ou referência real nesta produção.",
            fatos=boas,
            conceitos=[canal_nome, projeto.nome, "midia-aprovada"],
            sessao_id=sid,
        )

    # Cenas que precisaram de troca ou falharam na animação (armadilhas)
    armadilhas = []
    for c in cenas_lista:
        if c.get("anim_falhou"):
            motivo = str((c["anim_falhou"] or {}).get("motivo") or "")[:90]
            armadilhas.append(f"Animação falhou em '{(c.get('texto') or '')[:55]}': {motivo}")
        elif len(c.get("rejeitadas") or []) >= 2 and c.get("busca"):
            armadilhas.append(f"Busca difícil '{c['busca']}' teve {len(c['rejeitadas'])} rejeições")
        if len(armadilhas) >= 6:
            break
    if armadilhas:
        registrar_observacao(
            projeto,
            tipo="bugfix",
            titulo=f"Armadilhas detectadas em {projeto.nome} ({canal_nome})",
            narrativa="Pontos que falharam ou exigiram retrabalho nesta produção e devem ser evitados nas próximas.",
            fatos=armadilhas,
            conceitos=[canal_nome, projeto.nome, "armadilhas"],
            sessao_id=sid,
        )

    # Resumo de sessão oficial em session_summaries + fechamento da sessão em sdk_sessions
    nota_q = (resultado or {}).get("qualidade")
    tempos_txt = (resultado or {}).get("resumo_tempos") or ""
    iso, epoch_ms = _agora()
    try:
        with _TRAVA, _conectar(banco_path(projeto)) as con:
            _garantir_sessao(con, sid, cfg["projeto"], f"Produção '{projeto.nome}' ({canal_nome})")
            con.execute(
                """
                INSERT INTO session_summaries (
                    memory_session_id, project, request, investigated, learned, completed, next_steps, notes,
                    created_at, created_at_epoch
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    sid, cfg["projeto"],
                    f"Criar vídeo '{projeto.nome}' com perfil '{canal_nome}'",
                    f"{total} cenas analisadas ({n_vid} vídeos reais, {n_anim} animações, {n_wiki} Wikimedia, {n_ia} IA)",
                    "; ".join(boas[:4]) if boas else f"Fluxo concluído no perfil {canal_nome}",
                    f"Esteira concluída para '{projeto.nome}' (qualidade={nota_q})" if nota_q is not None else f"Esteira concluída para '{projeto.nome}'",
                    "Revisar cenas no editor ou seguir para render final",
                    tempos_txt[:400],
                    iso, epoch_ms,
                ),
            )
            con.execute(
                "UPDATE sdk_sessions SET status = 'completed', completed_at = ?, completed_at_epoch = ? WHERE memory_session_id = ?",
                (iso, epoch_ms, sid),
            )
        log(f"  claude-mem (offline): aprendizados da produção '{projeto.nome}' salvos na memória local")
    except sqlite3.Error:
        pass


def semear_fabrica(banco: Path | None = None, log=print) -> int:
    """Popula o claude-mem.db local (idempotente) com as regras permanentes da fábrica e aprendizados já existentes."""
    db = banco or banco_path()
    if not db.exists():
        return 0
    regras = [
        (
            "decision",
            "Padrão visual unificado por contexto (motor 3 / tema contexto)",
            "Usar tema: contexto para misturar automaticamente Vox, Impacto, Cinema, Blueprint, Neon, Mistério, Editorial, Apple, Noite e Riso conforme o contexto de cada cena do roteiro, sem repetir dois visuais seguidos.",
            ["Tema padrão no config.yaml e vox.yaml: contexto", "Nunca repetir o mesmo tema em duas cenas animadas consecutivas"],
            ["contexto", "vox", "motor", "animacao"],
        ),
        (
            "decision",
            "Regras de ritmo, voz e legendas da Fábrica de Vídeos",
            "Narração em 1.25x nos perfis Vox, duração máxima estrita de 5 segundos por cena e proibição absoluta de travessões (— ou –) em todas as legendas SRT e Shorts ASS.",
            ["voz.velocidade: 1.25", "cenas.segundos_maximo: 5", "texto.limpar_legenda remove todos os travessões das legendas"],
            ["ritmo", "legendas", "voz", "1.25x", "5s"],
        ),
        (
            "decision",
            "Marcas conhecidas e prioridade de vídeos reais no acervo",
            "Toda citação a empresa, banco, marca ou instituição conhecida (ex.: Lehman Brothers, Goldman Sachs, McDonald's, Apple, Federal Reserve) deve mostrar a referência real via Wikimedia Commons; cenas contemporâneas e de ação devem priorizar video_real (Pexels/Pixabay) em pelo menos metade das cenas.",
            ["Marcas/bancos conhecidos -> onde_existe: arquivo, fonte: wikimedia com nome oficial", "Priorizar video_real em cenas de cidade, escritório, bolsa, trânsito, pessoas e ação"],
            ["marcas", "wikimedia", "video_real", "acervo"],
        ),
        (
            "discovery",
            "Biblioteca gratuita de áudio editorial e foley reais estilo Vox",
            "14 efeitos sonoros foley gravados em efeitos/vox/ (câmera vintage, papel, página, madeira, máquina de escrever, whoosh, impacto, fita) e 4 trilhas editoriais auditadas em musicas/vox/ (Mixkit Free License).",
            ["trilha.kit_efeitos: vox ativa os 14 foley reais sem custo", "musica: musicas/vox fornece trilhas editoriais retrô 100% gratuitas"],
            ["audio", "sfx", "foley", "musicas", "vox"],
        ),
    ]
    inseridas = 0
    for tipo, titulo, narr, fatos, conceitos in regras:
        if registrar_observacao(None, tipo, titulo, narr, fatos=fatos, conceitos=conceitos, sessao_id="fabrica:regras-base", banco=db):
            inseridas += 1

    # Importa também correções já salvas em aprendizados/*.json
    pasta_ap = RAIZ / "aprendizados"
    if pasta_ap.exists():
        for arq in sorted(pasta_ap.glob("*.json")):
            try:
                itens = json.loads(arq.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            for r in itens[-30:]:
                fala = (r.get("fala") or "")[:120]
                escolha = (r.get("escolha") or "").strip()
                buscou = (r.get("agente_buscou") or "").strip()
                if not (fala or escolha):
                    continue
                if registrar_observacao(
                    None,
                    tipo="bugfix" if r.get("tipo") != "foto" else "change",
                    titulo=f"Aprendizado do canal {arq.stem}: {escolha or buscou or r.get('tipo')}",
                    narrativa=f"Fala: '{fala}'. Agente buscou '{buscou}', escolha final: '{escolha or r.get('tipo')}'.",
                    fatos=[f"Canal {arq.stem}: usar '{escolha}'" if escolha else f"Canal {arq.stem}: preferiu {r.get('tipo')}"],
                    conceitos=[arq.stem, r.get("tipo") or "busca"],
                    sessao_id=f"fabrica:aprendizados-{arq.stem}",
                    banco=db,
                ):
                    inseridas += 1
    log(f"  claude-mem (offline): {inseridas} memória(s) sincronizadas no banco local")
    return inseridas
