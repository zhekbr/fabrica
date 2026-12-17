"""Ponte local offline para Blender + mcp-for-blender na Fábrica de Vídeos (sem OpenRouter).

Verifica se o pacote `mcp-for-blender`, o executável `blender` e o socket local (porta 9876) estão disponíveis.
Totalmente fail-open: quando o Blender não está instalado ou aberto, a fábrica segue por HyperFrames/Manim.
"""
from __future__ import annotations

import shutil
import socket


def pacote_mcp_instalado() -> bool:
    for mod in ("blender_mcp", "mcp_for_blender"):
        try:
            __import__(mod)
            return True
        except Exception:  # noqa: BLE001
            continue
    return shutil.which("mcp-for-blender") is not None or shutil.which("blender-mcp") is not None


def blender_executavel() -> str:
    return shutil.which("blender") or ""


def socket_aberto(host: str = "127.0.0.1", porta: int = 9876, timeout: float = 0.4) -> bool:
    try:
        with socket.create_connection((host, porta), timeout=timeout):
            return True
    except OSError:
        return False


def status() -> dict:
    return {
        "pacote_mcp": pacote_mcp_instalado(),
        "blender_path": blender_executavel(),
        "blender_instalado": bool(blender_executavel()),
        "servidor_ativo": socket_aberto(),
        "precisa_openrouter": False,
    }
