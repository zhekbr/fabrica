# Instruções para agentes (Fábrica de Vídeos TipLabs)

> **Leia primeiro [`ARQUITETURA.md`](ARQUITETURA.md)** para ver o mapa completo do sistema, o fluxo da esteira e o status (ativo / opcional / pausado) de cada módulo e provedor.
> O histórico técnico detalhado de decisões de 2026-10 a 2026-11 foi preservado em [`docs/historico/CLAUDE-completo-2026-11.md`](docs/historico/CLAUDE-completo-2026-11.md).
> **Hierarquia da verdade:** `config.yaml` e código > `ARQUITETURA.md` > este arquivo > `docs/historico/`.

Este projeto é uma fábrica de vídeos: recebe um roteiro em texto e um perfil de canal (`perfis/*.yaml`) e entrega um MP4 narrado com fotos e vídeos reais, imagens de IA, cenas animadas (HyperFrames), trilha e legenda.

---

## Regras inegociáveis

1. **Nunca peça nem escreva chaves de API no chat.** Todas ficam apenas no `.env`.
2. **Nunca gaste sem avisar.** Etapas pagas mostram estimativa e pedem confirmação; não use `--sim` sem concordância explícita. Vídeo de IA (`video_ia.py`) e garimpo fora de Creative Commons (`so_creative_commons: false`) nunca devem ser ligados sem pedido explícito.
3. **Teste sem custo primeiro.** Use `--offline` e rode `uv run pytest` antes/depois de alterar regras da esteira.
4. **Use os comandos existentes da `fabrica`.** Não crie scripts paralelos para duplicar etapas que já existem em `fabrica/cli.py`.
5. **Retomada segura.** Cada etapa salva artefatos em `projetos/NOME/`; repetir o comando continua de onde parou sem pagar de novo.
6. **Não inventar o perfil `explicativo-ilustrado.yaml`** (decisão do usuário em 2026-11-20: esse formato fica num projeto Remotion separado).

---

## Regras fixas de qualidade (no código — não desligar)

- **Ritmo e sincronia:** cenas de **3 a 5 s** (definido em `cenas.segundos_minimo` / `segundos_maximo` no `config.yaml`), respeitando o tempo de cada palavra falada. Listas e frases paralelas viram uma cena por item (`fabrica/cenas.py`).
- **Proporção de material real:** pelo menos **70% foto** e **25% vídeo** espalhado no vídeo inteiro; nos primeiros 40 s não entra animação nem cena animada.
- **Precisão literal:** sem substituições de espécie animal, sem B-roll desconexo, sem foto moderna em cena de época (`epoca < 1950`). O Jev (`fabrica/corrigir.py`) exige nota mínima fixa **40** (`midia.NOTA_MINIMA_FIXA`) e julga sujeito, aderência e época.
- **Zero repetição e zero chroma key:** toda mídia passa por impressão visual dHash (`midia.tirar_repetidas`) e detector de fundo verde/overlay de edição (`midia.fundo_de_chroma`).
- **Rostos preservados:** recorte horizontal e vertical usa YuNet (`fabrica/rostos.py`) para não cortar cabeças.
- **Idioma na tela:** textos internos/logs ficam em português, mas **tudo que aparece para o público** (animações, títulos, publicação, shorts) sai obrigatoriamente na língua do roteiro (`fabrica/idioma.py`).
- **Imagens de IA:** teto atual de **75%** (`ia.teto`), adiantadas em paralelo à busca (`imagens.adiantar: true`) e durante conferências (`imagens.ao_fundo`), com reuso via banco próprio (`fabrica/banco_proprio.py`) e conferência pelo Jev (`corrigir.conferir_ia`).
- **Animações:** `animation_ai` (`impacto` / `vox` + `tabuleiro` com `mundo.json`) e `animacoes` em camada estão **ativos**. O antigo `motion_ia` foi removido.
- **Concorrência segura:** juntar/mixar do render e conferência das completadas rodam 1 vídeo por vez (`fabrica/vez.py`); o computador não suspende durante produção (`fabrica/acordado.py`).
- **UTF-8 no Windows:** `cli.main` força UTF-8 na saída para evitar crashes de `charmap` em logs.

---

## Comandos principais

```bash
# Criar e produzir
uv run fabrica novo NOME --roteiro caminho.txt --perfil perfis/canal.yaml [--offline]
uv run fabrica tudo NOME              # esteira completa
uv run fabrica estimar roteiro.txt --perfil perfis/canal.yaml

# Etapas avulsas (aceitam --forcar)
uv run fabrica mapa NOME              # mapa do roteiro + JSON de cenas
uv run fabrica narrar NOME            # narração + alinhamento + conferência de voz
uv run fabrica cenas NOME             # encaixe das cenas no tempo da narração
uv run fabrica midia NOME             # busca nos bancos + YouTube CC
uv run fabrica corrigir NOME          # conferência do Jev e troca de mídia ruim
uv run fabrica imagens NOME           # geração de imagens de IA
uv run fabrica animation-ai NOME      # cenas animadas complementares
uv run fabrica animacoes NOME         # camadas animadas (HyperFrames)
uv run fabrica trilha NOME            # trilha e efeitos gerados
uv run fabrica render NOME [--vertical]

# Revisão, pós-produção e operação
uv run fabrica checar-video NOME      # checagem técnica FFmpeg (grátis)
uv run fabrica revisar-video NOME     # revisão visual por IA
uv run fabrica conferir-voz NOME      # audição da narração via Whisper
uv run fabrica revisar NOME           # página HTML de revisão das cenas
uv run fabrica refazer NOME 12 31     # refaz cenas específicas (--busca / --ia / --prompt)
uv run fabrica publicacao NOME        # título, descrição com capítulos e tags
uv run fabrica thumbs NOME            # 3 thumbnails + prancha mobile
uv run fabrica shorts NOME            # até 3 shorts 9:16
uv run fabrica publicar NOME --simular
uv run fabrica status NOME            # andamento do projeto
uv run fabrica custo NOME             # estimativa + gasto real
uv run fabrica consumo                # planilha central OpenRouter (relatorios/)
uv run fabrica tempos NOME            # relatório de gargalos por etapa/IA
uv run fabrica restaurar NOME         # restaura projeto da lixeira (7 dias)
uv run fabrica servidor               # sobe API do editor (Windows: LIGAR-TIPLABS.bat)
```

Rode `uv run fabrica --help` para a lista completa (inclui `diretor`, `direcao`, `pago`, `pacote`, `maquina`, `painel`, `robo`, `avatar`, `meditacao`, `vozes`, `creditos`).

---

## Configuração inicial (primeira vez numa máquina)

Veja o passo a passo completo em [`docs/COMECE-AQUI.md`](docs/COMECE-AQUI.md):
1. Conferir `uv`, `ffmpeg` e (opcional para animações) `node >= 22`; rodar `uv sync`.
2. Copiar `.env.exemplo` para `.env` e preencher as chaves localmente (`OPENROUTER_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `PEXELS_API_KEY`, `PIXABAY_API_KEY`, e `GENAIPRO_API` se usar narração GenAIPro).
3. Conferir e-mail em `midia.contato` no `config.yaml` (obrigatório para Wikimedia).
4. Testar primeiro com `--offline` antes de qualquer gasto.

---

## Erros comuns

| Sintoma | Causa e solução |
|---|---|
| Wikimedia devolve 403 | Falta e-mail em `midia.contato` no `config.yaml` |
| Google recusa 429 / cota | Cota gratuita diária atingida (500/dia); a cadeia cai sozinha para reserva |
| GenAIPro 401/403 ou `invalid_voice_id` | Conferir `GENAIPRO_API` com `uv run fabrica creditos` e voz com `uv run fabrica vozes` |
| `charmap` em log no Windows | Conferir força de UTF-8 em `fabrica/cli.py` |
| Render ou criação pausada pedindo confirmação | Teto de gasto pago (`openrouter.teto_pago_por_minuto`) ou cena sem solução; ver status no editor ou `fabrica pago NOME` |
| Produção parou por horas sem erro | Verificar `fabrica/acordado.py` e se o servidor foi reiniciado após atualização |

---

## Testes

```bash
uv run pytest                  # roda apenas tests/ (configurado em pyproject.toml)
uv run pytest tests/test_X.py  # teste pontual
```
