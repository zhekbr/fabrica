"""Testes da integração 100% offline do claude-mem (fabrica/infra/memoria_claude.py)."""
import json
import sqlite3
from types import SimpleNamespace

from fabrica.core import aprendizados
from fabrica.infra import memoria_claude as mc


def _criar_db_claudemem(caminho):
    con = sqlite3.connect(str(caminho))
    con.executescript("""
        CREATE TABLE sdk_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content_session_id TEXT NOT NULL,
            memory_session_id TEXT UNIQUE,
            project TEXT NOT NULL,
            platform_source TEXT NOT NULL DEFAULT 'claude',
            user_prompt TEXT,
            started_at TEXT NOT NULL,
            started_at_epoch INTEGER NOT NULL,
            completed_at TEXT,
            completed_at_epoch INTEGER,
            status TEXT CHECK(status IN ('active', 'completed', 'failed')) NOT NULL DEFAULT 'active',
            cwd TEXT,
            project_key_source TEXT
        );
        CREATE TABLE observations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            memory_session_id TEXT NOT NULL,
            project TEXT NOT NULL,
            text TEXT,
            type TEXT NOT NULL,
            title TEXT,
            subtitle TEXT,
            facts TEXT,
            narrative TEXT,
            concepts TEXT,
            created_at TEXT NOT NULL,
            created_at_epoch INTEGER NOT NULL,
            content_hash TEXT,
            generated_by_model TEXT,
            agent_type TEXT,
            occurrence_count INTEGER NOT NULL DEFAULT 1,
            title_norm_key TEXT,
            last_reinforced TEXT,
            FOREIGN KEY(memory_session_id) REFERENCES sdk_sessions(memory_session_id) ON DELETE CASCADE
        );
        CREATE VIRTUAL TABLE observations_fts USING fts5(
            title, subtitle, narrative, text, facts, concepts,
            content='observations', content_rowid='id'
        );
        CREATE TRIGGER observations_ai AFTER INSERT ON observations BEGIN
            INSERT INTO observations_fts(rowid, title, subtitle, narrative, text, facts, concepts)
            VALUES (new.id, new.title, new.subtitle, new.narrative, new.text, new.facts, new.concepts);
        END;
        CREATE TABLE session_summaries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            memory_session_id TEXT NOT NULL,
            project TEXT NOT NULL,
            request TEXT,
            investigated TEXT,
            learned TEXT,
            completed TEXT,
            next_steps TEXT,
            notes TEXT,
            created_at TEXT NOT NULL,
            created_at_epoch INTEGER NOT NULL,
            FOREIGN KEY(memory_session_id) REFERENCES sdk_sessions(memory_session_id) ON DELETE CASCADE
        );
    """)
    con.commit()
    con.close()


def _proj(tmp_path, db_path, nome="video-teste", perfil="perfis/vox.yaml"):
    pasta = tmp_path / nome
    pasta.mkdir(parents=True, exist_ok=True)
    return SimpleNamespace(
        nome=nome,
        pasta=pasta,
        dados={"perfil": perfil},
        config={"claude_mem": {"ativo": True, "banco": str(db_path), "projeto": "fabrica-para-amigo", "max_resultados": 6}},
        perfil={},
        existe=lambda arq: (pasta / arq).exists(),
        ler_json=lambda arq: json.loads((pasta / arq).read_text(encoding="utf-8")),
    )


def test_ciclo_completo_offline_iniciar_buscar_corrigir_e_finalizar(tmp_path, monkeypatch):
    db = tmp_path / "claude-mem.db"
    _criar_db_claudemem(db)
    monkeypatch.setattr(aprendizados, "PASTA", tmp_path / "aprendizados")

    # 1. Vídeo anterior registra busca bem-sucedida e uma correção manual do editor
    p1 = _proj(tmp_path, db, nome="crise-2008")
    (p1.pasta / "roteiro.txt").write_text("Em 2008 o Lehman Brothers declarou falência em Wall Street.", encoding="utf-8")
    (p1.pasta / "cenas.json").write_text(json.dumps({
        "cenas": [
            {"n": 1, "texto": "Lehman Brothers quebra", "busca": "Lehman Brothers headquarters New York",
             "midia": {"fonte": "wikimedia", "tipo": "foto", "arquivo": "midia/0001.jpg"}},
            {"n": 2, "texto": "Caixa eletrônico vazio", "busca": "atm cash machine night",
             "rejeitadas": ["pexels:1", "pexels:2"],
             "midia": {"fonte": "pexels", "tipo": "video", "arquivo": "midia/0002.mp4"},
             "conferencia": {"nota": 85}},
        ]
    }), encoding="utf-8")

    sid = mc.iniciar_producao(p1, log=lambda *a: None)
    assert sid == "fabrica:crise-2008"

    aprendizados.registrar(p1, {
        "n": 2, "texto": "Caixa eletrônico na madrugada", "busca": "atm night",
        "mostrar": "caixa eletrônico", "pedido_original": {"busca": "window night", "mostrar": "atm"},
    }, "busca", "atm bank cash machine screen")

    # Deduplicação por content_hash reforça occurrence_count em vez de duplicar
    id1 = mc.registrar_observacao(p1, "decision", "Sempre mostrar marca real", "Usar Wikimedia para bancos conhecidos", fatos=["Lehman Brothers via Wikimedia"])
    id2 = mc.registrar_observacao(p1, "decision", "Sempre mostrar marca real", "Usar Wikimedia para bancos conhecidos", fatos=["Lehman Brothers via Wikimedia"])
    assert id1 is not None and id1 == id2

    mc.finalizar_producao(p1, resultado={"qualidade": 92, "resumo_tempos": "total 10min"}, log=lambda *a: None)

    # 2. Novo vídeo puxa automaticamente as memórias relevantes via FTS5 offline!
    p2 = _proj(tmp_path, db, nome="historia-bancos")
    (p2.pasta / "roteiro.txt").write_text("Bancos em Wall Street e a falência do Lehman Brothers em 2008.", encoding="utf-8")
    logs = []
    mc.iniciar_producao(p2, log=logs.append)
    assert (p2.pasta / "memoria_claude_usada.txt").exists()
    ctx = aprendizados.texto_para_o_agente(p2)
    assert "claude-mem offline" in ctx
    assert "Lehman Brothers" in ctx
    assert any("memória(s) relevante(s)" in l for l in logs)

    # Verifica sessão concluída e session_summary gravado no SQLite
    con = sqlite3.connect(str(db))
    st = con.execute("SELECT status FROM sdk_sessions WHERE memory_session_id = 'fabrica:crise-2008'").fetchone()[0]
    summ = con.execute("SELECT completed FROM session_summaries WHERE memory_session_id = 'fabrica:crise-2008'").fetchone()[0]
    con.close()
    assert st == "completed"
    assert "crise-2008" in summ


def test_fail_open_sem_banco_ou_desligado(tmp_path):
    p = _proj(tmp_path, tmp_path / "nao_existe.db")
    assert mc.disponivel(p) is False
    assert mc.iniciar_producao(p, log=lambda *a: None) is None
    assert mc.contexto_para_agente(p) == ""
    mc.finalizar_producao(p, log=lambda *a: None)  # não levanta exceção
