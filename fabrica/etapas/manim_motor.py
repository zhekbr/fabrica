"""Motor Manim Community 100% offline integrado à Fábrica de Vídeos (sem OpenRouter obrigatório).

Permite renderizar cenas matemáticas, gráficos animados, curvas e diagramas vetoriais estilo 3Blue1Brown
em 1920x1080 30fps diretamente para MP4 usando o `manim` instalado no `.venv` da fábrica.
"""
from __future__ import annotations

from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


def disponivel() -> bool:
    try:
        import manim  # noqa: F401
        return True
    except Exception:  # noqa: BLE001
        return False


def renderizar_cena(
    codigo_python: str,
    nome_classe: str,
    destino_mp4: Path | str,
    qualidade: str = "h",
    fps: int = 30,
    timeout: int = 240,
) -> tuple[bool, str]:
    """Renderiza uma cena Manim localmente para MP4 (100% offline).

    qualidade: 'l' (480p), 'm' (720p), 'h' (1080p).
    """
    if not disponivel():
        return False, "manim não está instalado no ambiente Python da fábrica"
    destino = Path(destino_mp4)
    destino.parent.mkdir(parents=True, exist_ok=True)
    flag_q = {"l": "-ql", "m": "-qm", "h": "-qh"}.get(qualidade, "-qh")

    with tempfile.TemporaryDirectory(prefix="fabrica_manim_") as tmp:
        tmp_dir = Path(tmp)
        script = tmp_dir / "cena_manim.py"
        script.write_text(codigo_python, encoding="utf-8")
        media_dir = tmp_dir / "media"
        cmd = [
            sys.executable, "-m", "manim",
            flag_q, "--fps", str(int(fps)), "--format", "mp4",
            "--media_dir", str(media_dir),
            str(script), nome_classe,
        ]
        try:
            r = subprocess.run(cmd, cwd=str(tmp_dir), capture_output=True, text=True, timeout=timeout)
        except Exception as err:  # noqa: BLE001
            return False, f"erro ao executar manim: {err}"
        if r.returncode != 0:
            return False, f"manim falhou (rc={r.returncode}): {(r.stderr or r.stdout)[-300:]}"
        mp4s = sorted(media_dir.rglob(f"{nome_classe}.mp4")) or sorted(media_dir.rglob("*.mp4"))
        if not mp4s:
            return False, "manim terminou sem gerar arquivo MP4"
        shutil.copy2(mp4s[-1], destino)
        return True, str(destino)
