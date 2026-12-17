# Fábrica de Vídeos (TipLabs)

Roteiro pronto entra, vídeo narrado sai — misturando fotos e vídeos reais, imagens de IA, cenas animadas (HyperFrames), trilha sonora e legenda queimada.

- **Quer entender como o sistema está organizado hoje?** Leia [`ARQUITETURA.md`](ARQUITETURA.md).
- **Primeira vez instalando nesta máquina?** Siga [`docs/COMECE-AQUI.md`](docs/COMECE-AQUI.md).
- **Regras operacionais para agentes de IA:** veja [`CLAUDE.md`](CLAUDE.md).

---

## Como funciona (resumo da esteira)

1. **Mapa e cenas (`roteirista` + `cenas`):** lê o roteiro inteiro, divide em cenas de 3 a 5 segundos no tempo exato da fala e define busca de acervo ou prompt de IA.
2. **Narração (`narracao` + `conferir_voz`):** grava pela voz configurada no perfil (GenAIPro, Fish Audio grátis ou motores locais open source em `motores_voz/`) e alinha cada palavra com o Whisper do Groq.
3. **Material real (`midia` + `bancos` + `garimpo`):** busca em até 12 bancos de imagens/vídeos (Wikimedia, Pexels, Pixabay, Unsplash, iNaturalist, NASA e acervos históricos) + trechos Creative Commons do YouTube.
4. **Conferência (`corrigir` + `jev_local`):** modelo de visão descreve a imagem e o juiz Jev confere aderência à fala, sujeito e época.
5. **Imagens de IA (`imagens` + `banco_proprio`):** gera as cenas que o acervo não cobriu (até `ia.teto` no `config.yaml`, com reuso no banco interno e conferência do Jev).
6. **Animações e trilha (`animation_ai`, `animacoes`, `trilha`):** cenas animadas complementares (listas, números, comparações, mapa/tabuleiro), camadas sobre foto e trilha composta por código.
7. **Render e entrega (`render`, `checagem_video`, `publicacao`, `thumbnail`, `shorts`):** FFmpeg monta 16:9 (e opcionalmente 9:16 com `--vertical`), confere tela preta/silêncio e gera kit do YouTube, capas e shorts.

Cada etapa salva o resultado em `projetos/NOME/`. Se algo parar no meio, rodar o mesmo comando retoma de onde parou sem pagar de novo.

---

## Uso rápido

### Pelo editor web (Windows)
- Dê dois cliques em **`LIGAR-TIPLABS.bat`** para subir o servidor e o vigia.
- Dê dois cliques em **`DESLIGAR-TIPLABS.bat`** para encerrar tudo.

### Pelo terminal

```bash
# 1. Teste sem custo (voz do computador + imagens de teste)
uv run fabrica novo teste --roteiro exemplos/roteiro-enoque.txt --perfil perfis/livro-de-enoque.yaml --offline
uv run fabrica tudo teste

# 2. Vídeo real (mostra estimativa e pede confirmação antes de gastar)
uv run fabrica novo meu-video --roteiro roteiros/meu-roteiro.txt --perfil perfis/documentario.yaml
uv run fabrica tudo meu-video

# 3. Revisar e trocar cenas pontuais (render só refaz o que mudou)
uv run fabrica revisar meu-video
uv run fabrica refazer meu-video 12 31
uv run fabrica refazer meu-video 18 --busca "qumran caves interior"
uv run fabrica refazer meu-video 22 --ia
uv run fabrica render meu-video
```

### Comandos principais

| Comando | O que faz |
|---|---|
| `novo` | Cria um projeto com roteiro e perfil |
| `tudo` | Roda a esteira completa |
| `mapa`, `narrar`, `cenas`, `midia`, `corrigir`, `imagens`, `animation-ai`, `animacoes`, `trilha`, `render` | Etapas individuais (`--forcar` refaz do zero) |
| `revisar`, `refazer` | Revisão visual e troca pontual de cenas |
| `checar-video`, `revisar-video`, `conferir-voz` | Checagens de qualidade técnica, visual e de áudio |
| `publicacao`, `thumbs`, `shorts`, `publicar` | Kit do YouTube, capas, shorts e envio |
| `status`, `custo`, `consumo`, `tempos` | Andamento, gastos e gargalos |
| `restaurar` | Recupera projeto excluído da lixeira (7 dias) |
| `servidor` | Sobe a API do editor |

Rode `uv run fabrica --help` para ver todos os comandos (incluindo avatar, meditação, direção e robô).

---

## Marcações aceitas no roteiro

- `[SIMBOLO]` — exibe o símbolo do perfil sem narrar.
- `[TITULO] Nome da parte` — exibe cartão de título numerado sem narrar.
- `[AVATAR] ... [/AVATAR]` e `[INSERTO nome]` — trechos com personagem (HeyGen).
- `[SILENCIO 90]` ou `[SILENCIO 1:30]` — pausa longa no modo `fabrica meditacao`.

---

## Onde fica cada coisa

| Caminho | Conteúdo |
|---|---|
| `ARQUITETURA.md` | Mapa do sistema, esteira e status de cada módulo |
| `config.yaml` | Modelos, limites, preços e opções globais |
| `perfis/` | Um arquivo `.yaml` por canal (suporta herança com `base:`) |
| `fabrica/` | Código-fonte da fábrica |
| `projetos/NOME/` | Arquivos do projeto (`final.mp4`, `creditos.txt`, `legendas_final.srt`, `revisao.html`) |
| `tests/` | Testes automatizados (`uv run pytest`) |
| `docs/` | Guia de instalação (`COMECE-AQUI.md`) e histórico técnico |
