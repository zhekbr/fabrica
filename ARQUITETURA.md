# Arquitetura da Fábrica de Vídeos (TipLabs)

> **Fonte única da verdade** sobre o que existe nesta pasta, o que roda em produção hoje, o que está pausado/legado e como os módulos se encaixam.
> Regras operacionais rápidas para agentes ficam em [`CLAUDE.md`](CLAUDE.md). O histórico completo anterior a esta organização foi preservado em [`docs/historico/CLAUDE-completo-2026-11.md`](docs/historico/CLAUDE-completo-2026-11.md).

---

## 1. Mapa da pasta raiz (o que é a fábrica e o que está separado)

| Caminho | Papel | Status |
|---|---|---|
| `fabrica/` | Motor principal da fábrica organizado em 5 camadas (`core`, `provedores`, `etapas`, `infra`, `interfaces`) + `recursos/` | **Núcleo ativo** |
| `perfis/` | Identidade de cada canal (`.yaml` com herança via `base:`) | **Ativo** |
| `config.yaml` | Configuração global de modelos, custos, limites, render e animações | **Ativo** |
| `tests/` | Suíte de testes (`uv run pytest`) | **Ativo** |
| `projetos/` | Projetos gerados (`projetos/<NOME>/final.mp4`, caches e JSONs) | **Dados (fora do Git)** |
| `roteiros/`, `musicas/`, `efeitos/`, `simbolos/`, `exemplos/` | Insumos de produção e bibliotecas de canal | **Ativo** |
| `ferramentas/` | Utilitário auxiliar (`montar_mundo.py` para gerar `mundo.json`) | **Auxiliar** |
| `relatorios/` | CSV e planilhas de consumo OpenRouter / vazamento | **Dados (fora do Git)** |
| `motores_voz/` | Motores locais open source (OmniVoice, Kokoro, Qwen3-TTS) | **Opcional** (`voz_local.no_lugar_das_pagas: false`) |
| `palhano/` | Painel SaaS + Robô cliente (usa a `fabrica` como motor) | **Produto irmão** (candidato a repo próprio na Fase 2) |
| `estudio-real/` | Outro produto (vídeo → vídeo para canais com rosto, `.git` e `.venv` próprios) | **Separado** (ignorado pelo Git e pelo `pytest`; pode mover para fora desta pasta) |
| `_referencias/` | Repositórios/amostras de referência (`bang-motion-main`, `lemo-opuscar-main`, `amostras_voz_trico`) | **Somente referência** (fora do Git, não importado) |
| `docs/` | Guia inicial (`COMECE-AQUI.md`) e histórico (`docs/historico/`) | **Documentação** |

### Scripts operacionais na raiz (Windows)
- **TipLabs local (servidor + editor):** `LIGAR-TIPLABS.bat` → `LIGAR-TIPLABS.ps1` + `VIGIA-TIPLABS.ps1` | `DESLIGAR-TIPLABS.bat` → `DESLIGAR-TIPLABS.ps1`.
- **Robô de máquina remota (conectado a um Radar):** `ROBO.ps1`, `INSTALAR-ROBO.ps1`, `CONSTRUIR-INSTALADOR.ps1`.
- **Arquivos de estado/runtime lidos na raiz:** `pronuncia.json`, `genaipro_vozes.json`, `genaipro_medido.json`, `imagens_concorrencia.json`, `fabrica.log`, `vigia.pid`.

---

## 2. A esteira de produção hoje (`fabrica/core/esteira.py`)

> **Orquestrador único:** tanto o editor/Radar (`fabrica/interfaces/api.py`) quanto o terminal/robô (`fabrica/interfaces/cli.py`, comando `fabrica tudo`) chamam **`esteira.executar_criacao(ContextoEsteira)`** em [`fabrica/core/esteira.py`](fabrica/core/esteira.py). A lista oficial de fases está declarada no topo do arquivo em `esteira.ETAPAS`.

```text
Roteiro (.txt) + Perfil (.yaml)
  │
  ├─► [0] Mapa do roteiro (roteirista.mapa → roteiro_mapa.json)
  │
  ├─► [1] Em paralelo:
  │       • Narração + tempo por palavra (narracao.narrar + conferir_voz)
  │       • JSON de cenas (roteirista.roteiro_de_cenas → roteiro_cenas.json)
  │
  ├─► [2] Divisão/encaixe das cenas no tempo real (cenas.planejar → cenas.json)
  │       └─ opcional: vídeo todo em animação (animation_ai.video_todo)
  │
  ├─► [3] Em paralelo:
  │       • Busca de acervo real (midia.buscar: 12 bancos + YouTube CC via garimpo)
  │       • Adiantamento de imagens de IA das cenas marcadas para IA (imagens.adiantar)
  │
  ├─► [4] Conferência do acervo pelo Jev (corrigir.corrigir)
  │       └─ com imagens.ao_fundo gerando em paralelo o que a conferência manda para IA
  │
  ├─► [5] Imagens de IA restantes (imagens.gerar + banco_proprio + conferência do Jev)
  │       └─ render.adiantar_clipes começa em segundo plano
  │
  ├─► [6] Fechamento e garantia de qualidade:
  │       • Completar cenas vazias (até 3 rodadas)
  │       • Eliminar imagens repetidas (dHash) e chroma key (midia.tirar_repetidas)
  │       • Conferência das completadas (corrigir.conferir_completadas, 1 vídeo por vez via vez.py)
  │       • Garantia final: foto ainda ruim → imagem de IA (corrigir.garantir)
  │
  ├─► [7] Cenas animadas complementares (animation_ai.nas_uteis)
  │
  ├─► [8] Em paralelo:
  │       • Animações em camada (animacoes.gerar, HyperFrames)
  │       • Trilha e efeitos gerados por código (trilha.gerar)
  │       • Clipes adiantados do render (render.adiantar_clipes)
  │
  └─► [9] Render final (FFmpeg, 1 vídeo por vez no juntar/mixar via vez.py)
          └─ Checagem técnica (checagem_video) → Revisão visual (revisao_video)
          └─ Kit YouTube (publicacao), capas (thumbnail), shorts (shorts), entrega (entrega_pc / drive / youtube_publicar)
```

---

## 3. O que está ATIVO vs OPCIONAL vs PAUSADO/LEGADO hoje

### 3.1 Provedores de IA e Mídia (conforme `config.yaml` atual)

| Função | Padrão ATIVO hoje | Reserva / Alternativa | Status / Observação |
|---|---|---|---|
| **Narração** | GenAIPro (`genaipro.py`) | Voz local open source (`voz_local.py`: OmniVoice, Kokoro, Qwen3-TTS) e Fish Audio (`fish.py`, grátis) | `voz_local.no_lugar_das_pagas: false` hoje; **Edge-TTS foi descontinuado** |
| **Transcrição / conferência de voz** | Whisper no Groq (`whisper-large-v3-turbo`) | Estimativa por pausas | Grátis, revezando chaves `GROQ_API_KEY` |
| **Agente de roteiro (mapa e cenas)** | OpenRouter: `deepseek/deepseek-v4-flash` | Cadeia `openrouter.principais` | `roteirista.ativo: true`; Claude só em perfis com personagem/efeitos/abertura |
| **Texto geral (`openrouter.principais`)** | Groq grátis (`qwen3.8-27b`, `gpt-oss-120b`) → OpenRouter grátis (Gemma 4, Dots 3, Nemotron Super) | Pago: `google/gemini-2.5-flash-lite` → `gemini:gemini-3.1-flash-lite` | Pago entra automático (`confirmar_pago: false`), travado pelo teto `teto_pago_por_minuto` |
| **Visão — escolha de acervo (`midia.modelos_visao`)** | Groq grátis (`qwen3.8-27b`) | Pago rápido: Gemini 2.5 Flash-Lite → Gemini 3.1 direto → Qwen 3.7 Flash | `midia.espera_pelo_gratis: 0` |
| **Visão — descrição para o Jev (`descricao`)** | Gemini 3.1 Flash-Lite direto (`GEMINI_API_KEY`, 500/dia grátis) | Cadeia `midia.modelos_visao` | 1 cena por chamada, 512 px, `paralelo: 16` |
| **Juiz de aderência** | Jev via OpenRouter (`typesafe/jev-router`) | Modelo principal (`FABRICA_JULGAR_COM=principal`) | `jev.processos: 12`, nota mínima fixa 40 |
| **Imagens de IA** | Assinatura ChatGPT (`chatgpt_assinatura.py`) / OpenRouter (`openai/gpt-5.4-image-2`, `low`) conforme perfil + reuso no `banco_proprio.py` | Google Nano Banana 2 (`lote: false`), Kie Grok Imagine 2.0 | `ia.ativa: true`, `ia.teto: 0.75`, `imagens.adiantar: true` |
| **Vídeo de IA** | Desligado por padrão (`video_ia.py` / Kie) | Ativável por perfil (`video_ia.fracao`) | Custo alto; exigir confirmação antes de ligar |
| **Acervo real** | Wikimedia, Pexels, Pixabay, Unsplash, iNaturalist, NASA + 6 acervos históricos (`bancos.py`) + YouTube Creative Commons (`garimpo.py`) | Coverr (vídeo, opcional com chave) | 25% mínimo de vídeo, cenas de 3–5 s (`config.yaml`) |

### 3.2 Os sistemas de animação ativos (`motion_ia` foi removido na Fase 2)

| Sistema | Arquivos principais | Status hoje | O que faz |
|---|---|---|---|
| **1. `animation_ai`** | `animation_ai.py`, `motion_figura.py`, `recorte.py` + `recursos/animation_ai/` (`motor_impacto`, `motor_vox`, `motor`, `mundo.json`) | **ATIVO (principal)** | Cenas animadas de modelos prontos que substituem a foto em listas, datas, números, comparações e mapas (`tabuleiro`). Temas: `impacto` (padrão), `vox`, `apple`, etc. |
| **2. `animacoes`** | `animacoes.py`, `animacoes_modelos.py`, `ajustes_animacao.py` | **ATIVO (camadas)** | Camadas animadas (HyperFrames) desenhadas *por cima* da foto/vídeo (diagrama, texto_tela, linha_do_tempo, mapa) com 12 temas. |
| **3. `direcao`** | `direcao.py` + `recursos/direcao/` | **OPCIONAL (sob demanda)** | Cenas dirigidas em 60 fps (`fabrica direcao NOME`), horizontal e vertical. |
| **Efeitos leves** | `efeitos_foto.py` (ativo: rabisco amarelo em foto com pessoa), `camadas.py` (opcional: brasas/poeira) | **ATIVO / OPCIONAL** | Complementos visuais aplicados no render. |

---

## 4. Estrutura física das 5 camadas em `fabrica/`

```text
fabrica/
├── core/        # 12 módulos — domínio, configuração, projeto, regras de cenas e esteira única
├── provedores/  # 15 módulos — clientes externos (LLMs, voz, bancos de mídia, YouTube e Drive)
├── etapas/      # 31 módulos — processamento do vídeo (roteiro, narração, mídia, animação e render)
├── infra/       # 13 módulos — operacional (custos, consumo, tempos, disco, energia e concorrência)
├── interfaces/  #  3 módulos — portas de entrada (`api.py`, `cli.py`, `robo.py`)
└── recursos/    # assets estáticos (motores JS/CSS de animação, fontes e modelo YuNet)
```

> Imports canônicos seguem o formato `from fabrica.<camada> import <modulo>`. Imports legados (`from fabrica import <modulo>` / `import fabrica.<modulo>`) continuam funcionando via [`fabrica/__init__.py`](fabrica/__init__.py) apontando para o mesmo objeto em `sys.modules`.

1. **`fabrica/core/` (12 módulos — domínio, regras e esteira única):**
   `esteira.py`, `config.py`, `projeto.py`, `texto.py`, `cenas.py`, `idioma.py`, `qualidade.py`, `verificar.py`, `verificar_ia.py`, `aprendizados.py`, `util.py`, `limpeza.py`.
2. **`fabrica/provedores/` (15 módulos — APIs externas):**
   - *LLMs/Visão/Juiz:* `openrouter_local.py`, `groq_local.py`, `gemini_local.py`, `jev_local.py`, `claude_local.py` *(legado/parcial)*.
   - *Voz:* `genaipro.py`, `voz_local.py`, `fish.py`.
   - *Mídia/Imagem:* `bancos.py`, `garimpo.py`, `chatgpt_assinatura.py`, `video_ia.py`.
   - *Publicação/Nuvem:* `drive.py`, `youtube_publicar.py`, `nichos.py`.
3. **`fabrica/etapas/` (31 módulos — processamento da esteira):**
   - *Roteiro e voz:* `roteirista.py`, `narracao.py`, `conferir_voz.py`.
   - *Visual e curadoria:* `midia.py`, `corrigir.py`, `diretor.py`, `imagens.py`, `rostos.py`, `recorte.py`, `motion_figura.py`.
   - *Animação:* `animation_ai.py`, `animacoes.py`, `animacoes_modelos.py`, `ajustes_animacao.py`, `direcao.py`.
   - *Áudio e render:* `trilha.py`, `efeitos.py`, `musica.py`, `abertura.py`, `avatar.py`, `textos.py`, `camadas.py`, `efeitos_foto.py`, `render.py`, `checagem_video.py`, `revisao_video.py`.
   - *Pós-render e modos extras:* `publicacao.py`, `thumbnail.py`, `shorts.py`, `metadados.py`, `meditacao.py` *(modo só áudio)*.
4. **`fabrica/infra/` (13 módulos — infraestrutura operacional):**
   `acordado.py`, `vez.py`, `lixeira.py`, `faxina.py`, `entrega_pc.py`, `pacote.py`, `banco_proprio.py`, `tempos.py`, `relatorio_tempo.py`, `custos.py`, `custos_reais.py`, `consumo.py`, `pago.py`.
5. **`fabrica/interfaces/` (3 módulos — entradas do sistema):**
   `api.py` (FastAPI + editor/Radar), `cli.py` (terminal `uv run fabrica ...`), `robo.py` (worker de fila do Radar).

---

## 5. Evolução concluída da reorganização

- **Fase 1 (concluída):** Higiene da raiz, criação desta `ARQUITETURA.md`, enxugamento do `CLAUDE.md` e `README.md`, limpeza do `config.yaml` e isolamento do `pytest` em `tests/`.
- **Fase 2 (concluída):** Remoção do `motion_ia` legado (`motion_ia`, `motion_modelos`, `motion_estilo`, `movimento`), `teste_vozes.py`, dependência `edge-tts` e `.env.bak`; `palhano/` mantido no repositório.
- **Fase 3 (concluída):** Extração da esteira única ([`fabrica/core/esteira.py`](fabrica/core/esteira.py)) compartilhada por `api.py` e `cli.py`, com suíte dedicada em `tests/test_esteira.py`.
- **Fase 4 (concluída):** Separação física dos 74 módulos nas 5 camadas (`core/`, `provedores/`, `etapas/`, `infra/`, `interfaces/`) com imports canônicos e compatibilidade retroativa transparente em `fabrica/__init__.py`.
