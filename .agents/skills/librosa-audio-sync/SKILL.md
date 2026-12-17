---
name: librosa-audio-sync
description: Analisa trilhas musicais e narrações 100% offline com librosa (BPM, tempos
  exatos de batidas, picos de energia RMS e onsets) para sincronizar cortes de vídeo,
  entradas de animações e efeitos sonoros com o ritmo real da música na Fábrica de
  Vídeos.
metadata:
  owner: fabrica-para-amigo
  pacote: librosa-main
---

# Sincronia Musical Offline com Librosa

## Quando usar
Sempre que a fábrica montar um vídeo com trilha musical (`musicas/`) ou ajustar entradas de cenas animadas e cortes rápidos para bater no compasso exato da música, 100% offline sem nenhuma API.

## Como usar na fábrica
- Módulo Python integrado: `fabrica.infra.audio_ritmo.analisar_trilha(caminho_audio)` devolve `bpm`, `batidas` (lista de segundos exatos), `picos_energia` e `alinhar_tempo_na_batida(t, batidas, tolerancia=0.35)`.
- Prefira alinhar transições de impacto, entradas de carimbos e cortes de enumeração no beat mais próximo quando a diferença for menor que 0,35s.
