---
name: manim-engine
description: Renderiza cenas matemáticas, gráficos animados, curvas, equações, vetores
  e explicadores didáticos estilo 3Blue1Brown 100% offline usando Manim Community
  instalado localmente na Fábrica de Vídeos.
metadata:
  owner: fabrica-para-amigo
  pacote: manim-main
---

# Motor Manim Community Offline na Fábrica

## Quando usar
Use quando o roteiro precisar explicar matemática, física, economia quantitativa, gráficos de função, crescimento exponencial, algoritmos ou diagramas vetoriais geométricos com precisão didática superior ao HTML simples.

## Como usar na fábrica
- Módulo Python integrado: `fabrica.etapas.manim_motor.renderizar_cena(codigo_python, classe, destino_mp4, duracao=None)`.
- 100% offline após a geração do script Python da cena (que funciona com Gemini, Groq, OpenRouter ou escrita local).
- Mantenha margem inferior de 14% livre para legendas do vídeo e use alto contraste sobre fundo escuro editorial (`#0C1017`).
