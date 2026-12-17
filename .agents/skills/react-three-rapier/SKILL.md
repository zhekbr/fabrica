---
name: react-three-rapier
description: Adiciona simulação de física 3D realista (gravidade, colisões, corpos
  rígidos, juntas e queda de objetos) com Rapier em cenas Three.js / React Three Fiber
  100% offline.
metadata:
  owner: fabrica-para-amigo
  pacote: react-three-rapier-main
---

# Física 3D com React Three Rapier

## Quando usar
Use junto com `threejs-*` e `remotion-video` quando uma cena 3D didática exigir física real (ex.: queda de moedas, empilhamento de blocos de dívida/PIB, colisões mecânicas, pêndulos).

## Regras para vídeo determinístico
- Fixe o `timeStep` em `1/30` ou `1/60` com simulação manual (`step()`) sincronizada ao frame atual — nunca dependa do relógio em tempo real do navegador.
