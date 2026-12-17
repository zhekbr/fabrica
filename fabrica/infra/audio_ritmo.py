"""Análise musical e sincronia de batidas 100% offline com librosa (sem API, sem OpenRouter).

Analisa qualquer trilha em `musicas/` (com cache JSON por hash do arquivo) para extrair:
- BPM estimado da música;
- tempos exatos das batidas (`batidas`, em segundos);
- picos fortes de onset/energia (`picos_energia`, em segundos) para encaixar cortes, flashes e entradas de animação.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path


def disponivel() -> bool:
    try:
        import librosa  # noqa: F401
        return True
    except Exception:  # noqa: BLE001
        return False


def analisar_trilha(caminho_audio: Path | str, duracao_max: float = 180.0) -> dict:
    """Analisa uma música localmente com librosa e devolve {bpm, batidas, picos_energia, duracao}."""
    arq = Path(caminho_audio)
    if not arq.exists():
        return {"bpm": 0.0, "batidas": [], "picos_energia": [], "duracao": 0.0, "erro": "arquivo não encontrado"}
    if not disponivel():
        return {"bpm": 0.0, "batidas": [], "picos_energia": [], "duracao": 0.0, "erro": "librosa indisponível"}

    chave = hashlib.sha1(f"{arq.resolve()}|{arq.stat().st_mtime_ns}|{duracao_max}".encode()).hexdigest()[:12]
    cache_arq = arq.with_name(f".ritmo_{arq.stem}_{chave}.json")
    if cache_arq.exists():
        try:
            return json.loads(cache_arq.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            pass

    import librosa
    import numpy as np

    y, sr = librosa.load(str(arq), sr=22050, mono=True, duration=duracao_max)
    dur = float(len(y)) / float(sr) if sr else 0.0
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    bpm = float(np.asarray(tempo).reshape(-1)[0]) if np.size(tempo) else 0.0
    batidas = [round(float(t), 3) for t in librosa.frames_to_time(beat_frames, sr=sr)]

    onset_env = librosa.onset.onset_strength(y=y, sr=sr)
    picos_idx = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, backtrack=False, delta=0.2)
    picos = [round(float(t), 3) for t in librosa.frames_to_time(picos_idx, sr=sr)]

    dados = {
        "arquivo": arq.name,
        "bpm": round(bpm, 1),
        "duracao": round(dur, 2),
        "batidas": batidas,
        "picos_energia": picos,
    }
    try:
        cache_arq.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass
    return dados


def alinhar_na_batida(tempo_segundos: float, batidas: list[float], tolerancia: float = 0.35) -> float:
    """Ajusta um corte ou entrada de animação para a batida mais próxima dentro de `tolerancia` segundos."""
    if not batidas:
        return round(float(tempo_segundos), 3)
    alvo = float(tempo_segundos)
    melhor = min(batidas, key=lambda b: abs(b - alvo))
    return round(melhor if abs(melhor - alvo) <= tolerancia else alvo, 3)
