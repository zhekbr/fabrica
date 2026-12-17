"""Testes funcionais das novas atualizações (librosa, manim, mcp-for-blender, cinema-skill, lemo-opuscar,
pixelfx, video-shotcraft, react-three-rapier) e funcionamento completo COM ou SEM OPENROUTER_API_KEY.
"""
from types import SimpleNamespace
from pathlib import Path
import json

from fabrica.core.config import RAIZ
from fabrica.etapas import manim_motor
from fabrica.infra import audio_ritmo, blender_ponte, skills_canal
from fabrica.provedores import openrouter_local


def test_novos_pacotes_instalados_e_validados():
    cat = json.loads((RAIZ / ".agents" / "skills" / "_catalogo_fabrica.json").read_text(encoding="utf-8"))
    esperadas = [
        "cinema-skill",
        "lemo-opuscar",
        "pixelfx",
        "video-shotcraft",
        "librosa-audio-sync",
        "manim-engine",
        "mcp-for-blender",
        "react-three-rapier",
    ]
    for nome in esperadas:
        assert nome in cat, f"Falta skill no catálogo: {nome}"
        ok, msg = skills_canal.validar_skill(RAIZ / ".agents" / "skills" / nome)
        assert ok, f"{nome} inválida: {msg}"
        assert cat[nome]["dep_openrouter"] is False


def test_librosa_audio_ritmo_offline_real():
    assert audio_ritmo.disponivel() is True
    trilha = next((RAIZ / "musicas" / "vox").glob("*.mp3"))
    res = audio_ritmo.analisar_trilha(trilha, duracao_max=15.0)
    assert res["bpm"] > 40.0
    assert len(res["batidas"]) >= 5
    alinhado = audio_ritmo.alinhar_na_batida(res["batidas"][2] + 0.08, res["batidas"], tolerancia=0.35)
    assert alinhado == res["batidas"][2]


def test_manim_motor_disponivel_e_render_offline(tmp_path):
    assert manim_motor.disponivel() is True
    codigo = """
from manim import *
class TesteCena(Scene):
    def construct(self):
        c = Circle(color=BLUE)
        self.play(Create(c), run_time=0.5)
"""
    destino = tmp_path / "teste_manim.mp4"
    ok, msg = manim_motor.renderizar_cena(codigo, "TesteCena", destino, qualidade="l", fps=15, timeout=90)
    assert ok, msg
    assert destino.exists() and destino.stat().st_size > 2000


def test_blender_ponte_instalado_e_fail_open():
    st = blender_ponte.status()
    assert st["pacote_mcp"] is True
    assert st["precisa_openrouter"] is False


def test_openrouter_local_funciona_sem_openrouter_api_key(tmp_path, monkeypatch):
    # Remove qualquer chave OpenRouter do ambiente
    for k in list(openrouter_local.os.environ):
        if k.lower() in ("openrouter_key", "openrouter_api_key"):
            monkeypatch.delenv(k, raising=False)
    assert openrouter_local.tem_chave() is False

    rotas_chamadas = []

    def fake_uma_rota(projeto, etapa, instrucoes, pedido, esquema, log, rota, imagens, temperatura, cadeia=False, raciocinio=None):
        rotas_chamadas.append(rota)
        return {"ok": True}

    monkeypatch.setattr(openrouter_local, "uma_rota", fake_uma_rota)
    proj = SimpleNamespace(
        pasta=tmp_path,
        config={
            "openrouter": {
                "principais": ["deepseek/deepseek-v4-flash", "groq:qwen/qwen3.8-27b", "gemini:gemini-3-flash-preview"],
                "so_texto": [],
            }
        },
    )
    resp = openrouter_local.perguntar(
        proj, "teste", "inst", "ped", {"required": ["ok"]},
        log=lambda *_: None, modelo="deepseek/deepseek-v4-flash",
    )
    assert resp == {"ok": True}
    # Pulou deepseek (OpenRouter-only) e roteou direto para groq/gemini sem levantar SystemExit!
    assert rotas_chamadas == ["groq:qwen/qwen3.8-27b"]
