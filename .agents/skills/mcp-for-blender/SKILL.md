---
name: mcp-for-blender
description: Conecta a Fábrica de Vídeos ao Blender 3D local via mcp-for-blender (100%
  offline via socket local) para renderizar cenas 3D cinematográficas, objetos, mapas
  volumétricos e iluminação realista quando o Blender estiver instalado.
metadata:
  owner: fabrica-para-amigo
  pacote: mcp-for-blender-main
---

# Blender 3D Local via MCP na Fábrica

## Quando usar
Use junto com `cinema-skill` quando o projeto pedir renders 3D fotorrealistas ou câmeras volumétricas em Blender local (totalmente offline, sem OpenRouter).

## Como usar na fábrica
- Helper integrado: `fabrica.infra.blender_ponte.status()` verifica se `blender` e `mcp-for-blender` estão instalados e se o servidor local está acessível.
- Se o Blender não estiver aberto, a fábrica segue automaticamente para HyperFrames/Manim (fail-open).
