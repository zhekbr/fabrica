"""Fábrica de vídeos. Roteiro pronto entra, vídeo narrado com imagens sai.

Organizada em 5 camadas:
- `fabrica.core`       — domínio, configuração, projeto, regras de cenas e esteira única
- `fabrica.provedores` — integrações externas (LLMs, voz, bancos de mídia, YouTube e Drive)
- `fabrica.etapas`     — processamento da esteira (roteiro, narração, mídia, animação e render)
- `fabrica.infra`      — infraestrutura operacional (custos, consumo, tempos, disco e concorrência)
- `fabrica.interfaces` — portas de entrada (API HTTP, CLI e robô remoto)

Imports legados no formato `from fabrica import X` ou `import fabrica.X` continuam funcionando de forma
transparente, apontando para o mesmo objeto de módulo da camada canônica (`sys.modules` único).
"""
from __future__ import annotations

import importlib
import importlib.abc
import importlib.machinery
import sys

MAPA_CAMADAS: dict[str, str] = {
    # core
    "aprendizados": "core",
    "cenas": "core",
    "config": "core",
    "esteira": "core",
    "idioma": "core",
    "limpeza": "core",
    "projeto": "core",
    "qualidade": "core",
    "texto": "core",
    "util": "core",
    "verificar": "core",
    "verificar_ia": "core",
    # provedores
    "bancos": "provedores",
    "chatgpt_assinatura": "provedores",
    "claude_local": "provedores",
    "drive": "provedores",
    "fish": "provedores",
    "garimpo": "provedores",
    "gemini_local": "provedores",
    "genaipro": "provedores",
    "groq_local": "provedores",
    "jev_local": "provedores",
    "nichos": "provedores",
    "openrouter_local": "provedores",
    "video_ia": "provedores",
    "voz_local": "provedores",
    "youtube_publicar": "provedores",
    # etapas
    "abertura": "etapas",
    "ajustes_animacao": "etapas",
    "animacoes": "etapas",
    "animacoes_modelos": "etapas",
    "animation_ai": "etapas",
    "avatar": "etapas",
    "camadas": "etapas",
    "checagem_video": "etapas",
    "conferir_voz": "etapas",
    "corrigir": "etapas",
    "direcao": "etapas",
    "diretor": "etapas",
    "efeitos": "etapas",
    "efeitos_foto": "etapas",
    "imagens": "etapas",
    "meditacao": "etapas",
    "metadados": "etapas",
    "midia": "etapas",
    "motion_figura": "etapas",
    "musica": "etapas",
    "narracao": "etapas",
    "publicacao": "etapas",
    "recorte": "etapas",
    "render": "etapas",
    "revisao_video": "etapas",
    "rostos": "etapas",
    "roteirista": "etapas",
    "shorts": "etapas",
    "textos": "etapas",
    "thumbnail": "etapas",
    "trilha": "etapas",
    # infra
    "acordado": "infra",
    "banco_proprio": "infra",
    "consumo": "infra",
    "custos": "infra",
    "custos_reais": "infra",
    "entrega_pc": "infra",
    "faxina": "infra",
    "lixeira": "infra",
    "pacote": "infra",
    "pago": "infra",
    "relatorio_tempo": "infra",
    "tempos": "infra",
    "vez": "infra",
    # interfaces
    "api": "interfaces",
    "cli": "interfaces",
    "robo": "interfaces",
}


def _carregar_modulo(nome: str):
    camada = MAPA_CAMADAS[nome]
    mod = importlib.import_module(f"fabrica.{camada}.{nome}")
    sys.modules[f"fabrica.{nome}"] = mod
    globals()[nome] = mod
    return mod


class _CarregadorAlias(importlib.abc.Loader):
    def __init__(self, nome: str):
        self.nome = nome

    def create_module(self, spec):
        return _carregar_modulo(self.nome)

    def exec_module(self, module):
        return None


class _LocalizadorAlias(importlib.abc.MetaPathFinder):
    def find_spec(self, fullname: str, path=None, target=None):
        if not fullname.startswith("fabrica."):
            return None
        partes = fullname.split(".")
        if len(partes) == 2 and partes[1] in MAPA_CAMADAS:
            return importlib.machinery.ModuleSpec(fullname, _CarregadorAlias(partes[1]))
        return None


if not any(isinstance(f, _LocalizadorAlias) for f in sys.meta_path):
    sys.meta_path.append(_LocalizadorAlias())


def __getattr__(nome: str):
    if nome in MAPA_CAMADAS:
        return _carregar_modulo(nome)
    raise AttributeError(f"module 'fabrica' has no attribute {nome!r}")
