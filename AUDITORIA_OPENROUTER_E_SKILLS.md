# Auditoria Completa da Fábrica — Skills, Motores e Dependência de OpenRouter

- **Total de skills locais validadas (`quick_validate.py`):** **188/188** (0 erros)
- **Skills 100% offline/locais (funcionam com Gemini, Groq ou OpenRouter):** **148**
- **Skills de provedores externos específicos (não usam OpenRouter; exigem API própria ou internet se acionadas sob demanda):** **40**
- **Skills que exigem exclusivamente OpenRouter:** **0**

## 1. Módulos e Motores da Fábrica (Antigos + Novos)

| Módulo / Recurso | Origem | Precisa de OpenRouter? | Como funciona na prática |
|---|---|---|---|
| Narração local (`voz_local.py` — OmniVoice / Qwen3-TTS / Kokoro) | Antigo | **NÃO precisa de OpenRouter** | 100% local offline na GPU/CPU |
| Narração Fish grátis (`fish.py`) | Antigo | **PRECISA de OpenRouter** | Usa `fish-audio/s2.1-pro-free:free` via OpenRouter (opcional; padrão hoje é `voz_local`) |
| Alinhamento e conferência de voz (`conferencia_voz` / Whisper) | Antigo | **NÃO precisa de OpenRouter** | Usa Groq Whisper grátis (`GROQ_API_KEY`) |
| Roteirista (`roteirista.py` — mapa e cenas) | Antigo (atualizado) | **COM ou SEM OpenRouter** | Com chave: usa DeepSeek V4 Flash no OpenRouter; sem chave: cai automático para `gemini-3-flash-preview` / `groq:qwen/qwen3.8-27b` |
| Escolha e conferência de mídias (`midia.py` / `corrigir.py`) | Antigo (atualizado) | **COM ou SEM OpenRouter** | Pula rotas OpenRouter sem chave e usa `groq:qwen/qwen3.8-27b` + `gemini-3-flash-preview` |
| Juiz Jev (`jev_local.py` / `corrigir.py`) | Antigo | **COM ou SEM OpenRouter** | Com `OPENROUTER_API_KEY` usa `typesafe/jev-router`; sem chave, cai no modelo principal Groq/Gemini |
| Imagens de IA (`imagens.py`) | Antigo | **COM ou SEM OpenRouter** | Suporta OpenRouter, Google Nano Banana (`GEMINI_API_KEY`), Kie.ai ou assinatura ChatGPT |
| Bancos reais (`bancos.py` + `garimpo.py` — Wikimedia, Archive.org, YouTube, Pexels, Pixabay, NASA, iNaturalist, Openverse, Smithsonian, Europeana, Harvard, NYPL, Te Papa) | Antigo + Novo | **NÃO precisa de OpenRouter** | 100% independente de OpenRouter (grátis) |
| Animações `animation_ai.py` + `motor_vox.js` + `tema: contexto` + `animacoes.py` + `direcao.py` | Antigo + Novo | **COM ou SEM OpenRouter** | Render HyperFrames/GSAP é 100% local; planejamento usa Groq/Gemini sem OpenRouter ou OpenRouter com chave |
| Render 1080p + Movimento Dinâmico + Legendas sem travessão (`render.py`) | Antigo + Novo | **NÃO precisa de OpenRouter** | 100% offline via FFmpeg + NVIDIA NVENC |
| Shorts e Kit de Publicação (`shorts.py` / `publicacao.py`) | Antigo (atualizado) | **COM ou SEM OpenRouter** | Com chave usa cadeia completa; sem chave usa Groq/Gemini (e tem fallback 100% offline por regra) |
| Memória persistente (`memoria_claude.py` — claude-mem SQLite + FTS5) | Novo | **NÃO precisa de OpenRouter** | 100% offline em `~/.claude-mem/claude-mem.db` |
| Skills locais + validação (`skills_canal.py` — skill-creator + quick_validate.py) | Novo | **NÃO precisa de OpenRouter** | 100% offline em `.agents/skills/` |
| Diretor Criativo + Auditor Visual + Didática Sob Medida (`diretor_criativo.py`) | Novo | **NÃO precisa de OpenRouter** | Usa `GEMINI_API_KEY` (Gemini 3 Flash texto + visão) com fallback Groq; funciona 100% sem OpenRouter |
| Sincronia Musical por Batida (`audio_ritmo.py` — librosa) | Novo (esta pasta) | **NÃO precisa de OpenRouter** | 100% offline Python local (`librosa 1.0.1`) |
| Motor Matemático/Diagramático (`manim_motor.py` — Manim Community) | Novo (esta pasta) | **NÃO precisa de OpenRouter** | 100% offline Python local (`manim 0.22.1`); geração de código usa Gemini/Groq/OpenRouter |
| Ponte 3D local (`blender_ponte.py` — mcp-for-blender) | Novo (esta pasta) | **NÃO precisa de OpenRouter** | 100% local via Blender + socket MCP (`mcp-for-blender 2.6.7`) |

## 2. Auditoria 1-a-1 de Todas as 188 Skills Instaladas (Antigas + 175 + 8 Novas)

| Skill | Pacote de origem | Etapas | Modo | Dependência OpenRouter / API |
|---|---|---|---|---|
| `3d-asset-generation` | OpenMontage-main | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (usa Gateways de mídia (fal.ai/Atlas/Replicate/local)) |
| `ab-testing` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `acestep` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ComfyUI local ou fal.ai / Replicate) |
| `ad-creative` | marketingskills-main | publicacao, shorts | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ads` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `agents` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ElevenLabs API) |
| `ai-seo` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ai-video-gen` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
| `analytics` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `animated-infographic` | motion-skills-master | animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `animation-principles` | motion-skills-master | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `aso` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `atlas-cloud` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Atlas Cloud API) |
| `attribution` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `avatar-video` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
| `azure-speech-to-text` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Azure AI Speech API) |
| `azure-text-to-speech` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Azure AI Speech API) |
| `beautiful-mermaid` | OpenMontage-main | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `bfl-api` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa BFL FLUX API) |
| `canvas-procedural-animation` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `character-animation-qa` | OpenMontage-main | animacao, render | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `character-rigging` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `chart-animation` | motion-skills-master | animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `churn-prevention` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `cinema-skill` | cinema-skill | roteiro, direcao, animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `cinematic-film` | cinematic-skill-main | roteiro, direcao, animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `co-marketing` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `cold-email` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `comfyui` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ComfyUI local (sem OpenRouter)) |
| `community-marketing` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `competitor-profiling` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `competitors` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `content-strategy` | marketingskills-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `conversion-tracking` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `copy-editing` | marketingskills-main | publicacao, roteiro | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `copywriting` | marketingskills-main | publicacao, shorts | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `create-video` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
| `cro` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `customer-research` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `d3-viz` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `dashscope` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Alibaba DashScope API) |
| `directory-submissions` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `doubao-tts` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ByteDance / Volcengine / fal.ai API) |
| `elevenlabs` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ElevenLabs API) |
| `emails` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `events` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `explainer-video` | explainer-video-main | roteiro, animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `fabrica-canal-documentario` | canal | roteiro | offline_auto | NÃO precisa de OpenRouter (100% offline) |
| `fabrica-canal-geral` | canal | roteiro | offline_auto | NÃO precisa de OpenRouter (100% offline) |
| `fabrica-canal-vox` | canal | roteiro | offline_auto | NÃO precisa de OpenRouter (100% offline) |
| `fabrica-canal-vox-puro` | canal | roteiro | offline_auto | NÃO precisa de OpenRouter (100% offline) |
| `faceswap` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
| `ffmpeg` | OpenMontage-main | render | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `fish-audio-tts` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Fish Audio API) |
| `flux-best-practices` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa BFL FLUX API) |
| `framer-motion` | OpenMontage-main | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `free-tools` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `gemini-omni` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Google Gemini / Atlas Cloud API) |
| `grok-media` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa xAI Grok API) |
| `gsap-core` | gsap-skills-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `gsap-frameworks` | gsap-skills-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `gsap-performance` | gsap-skills-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `gsap-plugins` | gsap-skills-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `gsap-react` | gsap-skills-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `gsap-scrolltrigger` | gsap-skills-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `gsap-timeline` | gsap-skills-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `gsap-utils` | gsap-skills-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `heygen` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
| `hyperframes` | OpenMontage-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `hyperframes-animation` | OpenMontage-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `hyperframes-cli` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `hyperframes-core` | OpenMontage-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `hyperframes-creative` | OpenMontage-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `hyperframes-media` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `hyperframes-registry` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-audit` | instagram-agent-skill-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-caption` | instagram-agent-skill-main | shorts, publicacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-carousel` | instagram-agent-skill-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-comment` | instagram-agent-skill-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-dm` | instagram-agent-skill-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-human` | instagram-agent-skill-main | roteiro, shorts, publicacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-plan` | instagram-agent-skill-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-profile` | instagram-agent-skill-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-reel` | instagram-agent-skill-main | shorts | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-reply` | instagram-agent-skill-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-repurpose` | instagram-agent-skill-main | shorts | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-story` | instagram-agent-skill-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ig-viral` | instagram-agent-skill-main | shorts | online_api | NÃO precisa de OpenRouter (usa Acesso web/social online (sem OpenRouter)) |
| `image` | marketingskills-main | publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `influencer-marketing` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `javascript-animation` | motion-skills-master | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `kling-official` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Kling API) |
| `last30days` | last30days-skill-main | pesquisa | online_api | NÃO precisa de OpenRouter (usa Acesso web/social online (sem OpenRouter)) |
| `launch` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `lead-magnets` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `lemo-opuscar` | lemo-opuscar-main | direcao, animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `librosa-audio-sync` | librosa-main | render, direcao, animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `link-building` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `lottie-bodymovin` | OpenMontage-main | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `lower-thirds` | motion-skills-master | animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `ltx2` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ComfyUI local ou fal.ai / Replicate) |
| `lyria` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Google Gemini Lyria API) |
| `manim-composer` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `manim-engine` | manim-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `manimce-best-practices` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `manimgl-best-practices` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `marketing-council` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `marketing-ideas` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `marketing-loops` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `marketing-plan` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `marketing-psychology` | marketingskills-main | publicacao, shorts | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `mcp-for-blender` | mcp-for-blender-main | animacao, direcao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `media-use` | OpenMontage-main | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (usa Gateways de mídia (fal.ai/Atlas/Replicate/local)) |
| `minimax-h3` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa MiniMax / fal.ai API) |
| `motion-art-direction` | motion-skills-master | roteiro, animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `motion-explainer-video` | motion-skills-master | roteiro, animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `motion-graphics` | OpenMontage-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `motionmaxxing` | motionmaxxing-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `music` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ElevenLabs API) |
| `music-to-video` | OpenMontage-main | animacao, render | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `offers` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `onboarding` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `paywalls` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `pika-h3-flex` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Pika API) |
| `pixelfx` | pixelfx-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `playwright-recording` | OpenMontage-main | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `popups` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `pose-library-design` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `pricing` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `product-marketing` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `programmatic-seo` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `prospecting` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `provider-model-refresh` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa Gateways de mídia (fal.ai/Atlas/Replicate/local)) |
| `provider-refresh-oct23` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ElevenLabs API) |
| `public-relations` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `react-three-rapier` | react-three-rapier-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `referrals` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remocn` | remocn-main | animacao, direcao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remocn-add` | remocn-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remocn-changelog` | remocn-main | roteiro | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remocn-setup` | remocn-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remocn-video` | remocn-main | animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remotion` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remotion-best-practices` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remotion-to-hyperframes` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `remotion-video` | motion-skills-master | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `repo-launch-video` | motion-skills-master | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `reverse-engineer-marketing` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `revops` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `sales-enablement` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `schema` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `seedance-2-0` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
| `seedance-2-5` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ByteDance / Volcengine / fal.ai API) |
| `seo-audit` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `setup-api-key` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ElevenLabs API) |
| `signup` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `site-architecture` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `skill-creator` | core-instalada | meta | meta | NÃO precisa de OpenRouter (100% offline) |
| `sms` | marketingskills-main | marketing | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `social` | marketingskills-main | shorts, publicacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `sound-effects` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ElevenLabs API) |
| `speech-to-text` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa ElevenLabs API) |
| `svg-character-animation` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `synthetic-screen-recording` | OpenMontage-main | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `talking-head-b-roll` | motion-skills-master | roteiro, animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `text-to-speech` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
| `threejs-animation` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-fundamentals` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-geometry` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-interaction` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-lighting` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-loaders` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-materials` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-postprocessing` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-shaders` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-textures` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `threejs-world-generation` | OpenMontage-main | animacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `video` | marketingskills-main | roteiro, publicacao | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `video-download` | OpenMontage-main | midia | online_api | NÃO precisa de OpenRouter (usa Internet (yt-dlp, grátis sem API)) |
| `video-edit` | OpenMontage-main | render | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `video-shotcraft` | video-shotcraft-main | direcao, animacao, render | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `video-toolkit` | OpenMontage-main | sob_demanda | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `video-translate` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
| `video-understand` | OpenMontage-main | render | sob_demanda | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `visual-style` | OpenMontage-main | roteiro, animacao, direcao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `voicestudio` | VoiceStudio-main | narracao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `vox-director` | vox-director-main | roteiro, animacao | offline_auto | NÃO precisa de OpenRouter (100% offline/local — funciona com Gemini, Groq ou OpenRouter) |
| `website-to-video` | OpenMontage-main | provedor_externo | online_api | NÃO precisa de OpenRouter (usa HeyGen API) |
