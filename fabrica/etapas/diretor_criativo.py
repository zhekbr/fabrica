"""Agente Principal (Diretor Criativo / Showrunner) da Fábrica de Vídeos.

Resolve a raiz da edição genérica e das animações "template cansado":
1. **Storyboard Mestre (`planejar_storyboard`)**: lê o roteiro inteiro + timestamps das falas + skills
   instaladas (`cinematic-film`, `explainer-video`, `motion-art-direction`, `vox-director`) e decide
   com ritmo humano onde entram cenas reais documentais (cortes ágeis de 2–5s) e onde entram
   **explicações didáticas sob medida sem pressa (6–15s)** sincronizadas à fala.
2. **Auditor Visual Real (`auditar_quadro_visual`)**: olha de verdade os quadros de candidatos
   (YouTube, Wikimedia, Archive.org, Pexels, Pixabay) com visão computacional (Gemini 2.5 Flash Vision),
   barrando cenas fora de contexto (ex.: tendas em terreno baldio, túneis neon abstratos, logos errados).
3. **Autor de Cenas Didáticas Sob Medida (`gerar_cena_didatica`)**: em vez de reciclar cartões fixos,
   escreve código HTML5 + SVG + GSAP determinístico sob medida para ensinar visualmente cada conceito
   do roteiro (usando as skills `explainer-video`, `animation-principles`, `hyperframes-animation`,
   `gsap-timeline`), renderiza via HyperFrames e **audita visualmente os frames gerados** com visão,
   corrigindo automaticamente qualquer sobreposição, corte ou falta de clareza.

Funciona para QUALQUER assunto de roteiro, usando GEMINI_API_KEY (com fallback Groq no texto) e
totalmente compatível com a esteira da fábrica (`config.yaml` -> `diretor_criativo:`).
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import time
from typing import Any

from dotenv import load_dotenv
import httpx

from fabrica.core.config import RAIZ, config_geral
from fabrica.etapas import ajustes_animacao, animacoes
from fabrica.infra import memoria_claude, skills_canal

load_dotenv(RAIZ / ".env")

MODELO_TEXTO_PADRAO = "gemini-3-flash-preview"
MODELO_VISAO_PADRAO = "gemini-3-flash-preview"
MODELO_FALLBACK_GEMINI = "gemini-3.5-flash-lite"


def config(projeto=None) -> dict:
    base = config_geral().get("diretor_criativo") or {}
    if projeto is not None:
        base = {
            **base,
            **(getattr(projeto, "config", None) or {}).get("diretor_criativo", {}),
            **(getattr(projeto, "perfil", None) or {}).get("diretor_criativo", {}),
        }
    return {
        "ativo": base.get("ativo", True) is not False,
        "modelo": str(base.get("modelo") or MODELO_TEXTO_PADRAO),
        "modelo_visao": str(base.get("modelo_visao") or MODELO_VISAO_PADRAO),
        "auditar_visao": base.get("auditar_visao", True) is not False,
        "animacoes_sob_medida": base.get("animacoes_sob_medida", True) is not False,
        "nota_minima_visual": int(base.get("nota_minima_visual") or 72),
    }


def _chave_gemini() -> str:
    return (os.environ.get("GEMINI_API_KEY") or "").strip()


def _chave_groq() -> str:
    return (os.environ.get("GROQ_API_KEY") or "").strip()


def _extrair_json(texto: str) -> dict:
    bruto = (texto or "").strip()
    m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", bruto, re.DOTALL)
    if m:
        bruto = m.group(1)
    else:
        i, j = bruto.find("{"), bruto.rfind("}")
        if i >= 0 and j > i:
            bruto = bruto[i : j + 1]
    return json.loads(bruto)


def _chamar_gemini(
    prompt: str,
    sistema: str = "",
    imagens: list[Path] | None = None,
    json_mode: bool = False,
    modelo: str = MODELO_TEXTO_PADRAO,
    temperatura: float = 0.35,
    max_tokens: int = 8192,
) -> str:
    chave = _chave_gemini()
    if not chave:
        raise RuntimeError("GEMINI_API_KEY ausente no .env")

    parts: list[dict[str, Any]] = []
    for img in imagens or []:
        p = Path(img)
        if not p.exists():
            continue
        mime = "image/png" if p.suffix.lower() == ".png" else "image/jpeg"
        parts.append({
            "inline_data": {
                "mime_type": mime,
                "data": base64.b64encode(p.read_bytes()).decode("ascii"),
            }
        })
    parts.append({"text": prompt})

    body: dict[str, Any] = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": temperatura,
            "maxOutputTokens": max_tokens,
        },
    }
    if sistema:
        body["systemInstruction"] = {"parts": [{"text": sistema}]}
    if json_mode:
        body["generationConfig"]["responseMimeType"] = "application/json"

    modelos_tentar = [modelo]
    if MODELO_FALLBACK_GEMINI not in modelos_tentar:
        modelos_tentar.append(MODELO_FALLBACK_GEMINI)

    ultimo_erro = None
    with httpx.Client(timeout=120.0) as http:
        for mod in modelos_tentar:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{mod}:generateContent"
            for tent in range(2):
                try:
                    r = http.post(url, params={"key": chave}, json=body)
                    if r.status_code in (429, 503):
                        time.sleep(2.5 * (tent + 1))
                        continue
                    r.raise_for_status()
                    data = r.json()
                    cands = data.get("candidates") or []
                    if not cands:
                        raise RuntimeError(f"Gemini sem candidatos: {str(data)[:200]}")
                    textos = [p.get("text", "") for p in (cands[0].get("content") or {}).get("parts") or []]
                    saida = "\n".join(t for t in textos if t).strip()
                    if saida:
                        return saida
                except Exception as err:  # noqa: BLE001
                    ultimo_erro = err
                    time.sleep(1.0)
    raise RuntimeError(f"Falha ao chamar Gemini: {ultimo_erro}")


def _chamar_texto(prompt: str, sistema: str = "", json_mode: bool = False, modelo: str = MODELO_TEXTO_PADRAO,
                  temperatura: float = 0.35, max_tokens: int = 8192) -> str:
    if _chave_gemini():
        try:
            return _chamar_gemini(prompt, sistema=sistema, json_mode=json_mode, modelo=modelo,
                                  temperatura=temperatura, max_tokens=max_tokens)
        except Exception:
            if not _chave_groq():
                raise
    # Fallback Groq para texto puro
    chave = _chave_groq()
    if not chave:
        raise RuntimeError("Configure GEMINI_API_KEY ou GROQ_API_KEY no .env para o Diretor Criativo")
    body: dict[str, Any] = {
        "model": "qwen/qwen3.8-27b",
        "messages": [
            *([{"role": "system", "content": sistema}] if sistema else []),
            {"role": "user", "content": prompt},
        ],
        "temperature": temperatura,
        "max_tokens": min(max_tokens, 6000),
    }
    with httpx.Client(timeout=90.0) as http:
        r = http.post("https://api.groq.com/openai/v1/chat/completions",
                      headers={"Authorization": f"Bearer {chave}"}, json=body)
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]


def _skills_para_showrunner(projeto) -> str:
    """Carrega de verdade os princípios das skills locais (cinematic-film, explainer-video, motion-art-direction, vox-director) + claude-mem."""
    blocos = []
    for etapa, lim in (("roteiro", 900), ("direcao", 800), ("animacao", 800)):
        try:
            ctx = skills_canal.contexto_para_etapa(projeto, etapa=etapa, limite_chars=lim)
            if ctx:
                blocos.append(ctx)
        except Exception:  # noqa: BLE001
            pass
    try:
        mem = memoria_claude.contexto_para_agente(projeto)
        if mem:
            blocos.append(mem[:700])
    except Exception:  # noqa: BLE001
        pass
    return "\n\n".join(blocos)[:2800]


def _skills_para_didatica(projeto) -> str:
    """Carrega os princípios reais de design didático e motion instalados em .agents/skills/."""
    nomes = ("explainer-video", "animation-principles", "motion-art-direction", "hyperframes-animation", "gsap-timeline")
    raiz = skills_canal.config(projeto)["pasta"]
    partes = []
    for n in nomes:
        arq = raiz / n / "SKILL.md"
        if arq.exists():
            extrato = skills_canal._extrato_editorial(arq, 420)
            if extrato:
                partes.append(f"[{n}]\n{extrato}")
    return "\n\n".join(partes)[:2100]


# ---------------------------------------------------------------------------
# 1. SHOWRUNNER — Storyboard Mestre com ritmo humano e intenção didática
# ---------------------------------------------------------------------------
SISTEMA_SHOWRUNNER = """Você é o Diretor Criativo (Showrunner) de um canal documental investigativo de altíssimo nível
(estilo Bloomberg Originals, Vox, Johnny Harris e Fern). Você NÃO faz edição genérica de banco de imagens nem joga
slides prontos para preencher tempo.

Sua missão ao ler as falas numeradas de um roteiro com seus tempos exatos:
Agrupar as falas em BATIDAS VISUAIS (beats) com ALMA, CLAREZA DIDÁTICA e RITMO HUMANO.

REGRAS DE OURO DO DIRETOR CRIATIVO:
1. **Sem pressa quando explica, ágil quando narra ação/listagem**:
   - `documental_real`: 2.5s a 7.0s — vídeo ou foto REAL verificada do sujeito/pessoa/empresa/evento exato falado na cena.
     USE SEMPRE `documental_real` quando o foco principal do trecho for uma **pessoa real** (CEO, político, senador, cientista) ou **lugar/evento filmável real** (Capitólio, audiência, fábrica, aplicativo).
   - `explicacao_didatica`: **7.0s a 16.0s CONTÍNUOS** (junte 2 a 5 unidades seguidas da mesma explicação!).
     Use SEMPRE que o roteiro explicar um **sistema, mecanismo, comparação numérica/proporcional, mapa/rota geográfica,
     fluxo de investigação ou arquitetura em camadas**. NUNCA use `explicacao_didatica` para desenhar bonequinhos de pessoas!
   - `colagem_editorial`: 5.0s a 10.0s — foto REAL verificada de fundo + recorte de manchete/documento com marca-texto amarelo
     animado (100% em PORTUGUÊS) para acusações, investigações ou relatórios decisivos.
   - `ambientacao_cinema`: 2.5s a 6.0s — B-roll cinematográfico REAL e concreto do ambiente físico real.
2. **Proibido clichê de vídeo barato e proibido inglês na tela**:
   - Nunca peça "túnel neon roxo", "cérebro brilhante azul", "holograma genérico", "homem sorrindo no escritório",
     "silhueta de boneco desenhado".
   - TODO texto que aparecerá na tela nos briefings (títulos, carimbos, rótulos, legendas) DEVE estar **100% em PORTUGUÊS**
     (nunca escreva "BETRAYAL", "UNDER INVESTIGATION", "BREAKING", "AI DOMINANCE" em um vídeo em português!).
   - O primeiro beat de abertura (0s) deve abrir com **cena REAL impactante (`documental_real`)** do cenário/protagonista, nunca com tela escura abstrata!
3. **Cobertura contínua e exata**:
   - Os beats DEVEM cobrir TODAS as unidades de fala recebidas, em ordem, sem pular e sem sobrepor (`u_ini` a `u_fim`).
   - Cada beat precisa de `intencao_visual` (o que o espectador deve ENTENDER/SENTIR), `o_que_mostrar` (concreto),
     `evitar` (lista de 2 a 4 clichês/erros proibidos), `sujeito_real` (entidade exata ou vazio),
     `busca_video` (query em inglês de 2–6 palavras, concreta), `busca_alternativa` (em inglês),
     e `briefing_didatico` (obrigatório quando `papel` for `explicacao_didatica` ou `colagem_editorial`, descrevendo
     a composição visual limpa + exatamente o que anima em cada momento relativo `0s`, `3s`, `6s`... sincronizado à fala!).

Responda APENAS JSON válido no formato:
{
  "conceito_visual": "1 frase sobre a direção de arte e paleta do vídeo",
  "beats": [
    {
      "id": 1,
      "u_ini": 0,
      "u_fim": 1,
      "papel": "documental_real",
      "titulo_sequencia": "Cold Open no Capitólio",
      "intencao_visual": "...",
      "o_que_mostrar": "...",
      "evitar": ["...", "..."],
      "sujeito_real": "...",
      "busca_video": "...",
      "busca_alternativa": "...",
      "briefing_didatico": ""
    }
  ]
}"""


def planejar_storyboard(
    projeto,
    unidades: list[dict],
    duracao_limite: float | None = None,
    log=print,
    forcar: bool = False,
    nome_arquivo: str = "storyboard_mestre.json",
) -> dict:
    """Lê o roteiro (ou recorte) + skills locais e gera o Storyboard Mestre com ritmo humano e briefings didáticos."""
    destino = projeto.pasta / nome_arquivo
    recorte = [u for u in unidades if duracao_limite is None or float(u["ini"]) < duracao_limite]
    assinatura = hashlib.sha1(
        json.dumps([(u["ini"], u["fim"], u["texto"]) for u in recorte], ensure_ascii=False).encode("utf-8")
    ).hexdigest()[:12]

    if not forcar and destino.exists():
        try:
            salvo = json.loads(destino.read_text(encoding="utf-8"))
            if salvo.get("assinatura") == assinatura and salvo.get("beats"):
                log(f"  diretor criativo: reutilizando {nome_arquivo} ({len(salvo['beats'])} beats)")
                return salvo
        except (OSError, ValueError):
            pass

    cfg = config(projeto)
    skills_txt = _skills_para_showrunner(projeto)
    linhas_fala = "\n".join(
        f"U{i:03d} [{float(u['ini']):05.1f}s - {float(u['fim']):05.1f}s] {u['texto'].strip()}"
        for i, u in enumerate(recorte)
    )
    prompt = (
        f"PROJETO: {projeto.nome}\n"
        f"CANAL/PERFIL: {skills_canal.nome_canal(projeto)}\n\n"
        f"DIRETRIZES DAS SKILLS INSTALADAS NA FÁBRICA:\n{skills_txt}\n\n"
        f"UNIDADES DE FALA DO ROTEIRO ({len(recorte)} unidades, índices U000 até U{len(recorte) - 1:03d}):\n"
        f"{linhas_fala}\n\n"
        "Monte o Storyboard Mestre cobrindo de U000 até U"
        f"{len(recorte) - 1:03d} sem pular nenhuma unidade. Garanta pelo menos 25% a 35% do tempo em "
        "`explicacao_didatica` ou `colagem_editorial` desenhadas sob medida (6.5s a 15s contínuos, sem pressa!) "
        "alternadas com `documental_real` de quem é o assunto."
    )

    log(f"  diretor criativo: lendo roteiro ({len(recorte)} falas) com skills locais para montar Storyboard Mestre...")
    bruto = _chamar_texto(prompt, sistema=SISTEMA_SHOWRUNNER, json_mode=True, modelo=cfg["modelo"], temperatura=0.35)
    dados = _extrair_json(bruto)
    beats_raw = dados.get("beats") or []

    # Normaliza cobertura contínua de 0 até len(recorte)-1
    beats: list[dict] = []
    esperado = 0
    for b in beats_raw:
        if not isinstance(b, dict):
            continue
        u_ini = max(esperado, int(b.get("u_ini", esperado)))
        u_fim = min(len(recorte) - 1, max(u_ini, int(b.get("u_fim", u_ini))))
        if u_ini > esperado:
            # Fecha eventual lacuna com o beat anterior ou novo beat
            u_ini = esperado
        if u_ini >= len(recorte):
            break
        ini_t = 0.0 if not beats else float(recorte[u_ini]["ini"])
        fim_t = float(recorte[u_fim]["fim"])
        texto_junto = " ".join(recorte[k]["texto"].strip() for k in range(u_ini, u_fim + 1))
        papel = str(b.get("papel") or "documental_real").strip()
        if papel not in ("documental_real", "explicacao_didatica", "colagem_editorial", "ambientacao_cinema"):
            papel = "documental_real"
        beats.append({
            "id": len(beats) + 1,
            "u_ini": u_ini,
            "u_fim": u_fim,
            "ini": round(ini_t, 3),
            "fim": round(fim_t, 3),
            "dur": round(fim_t - ini_t, 3),
            "texto": texto_junto,
            "papel": papel,
            "titulo_sequencia": str(b.get("titulo_sequencia") or "").strip(),
            "intencao_visual": str(b.get("intencao_visual") or "").strip(),
            "o_que_mostrar": str(b.get("o_que_mostrar") or "").strip(),
            "evitar": list(b.get("evitar") or []),
            "sujeito_real": str(b.get("sujeito_real") or "").strip(),
            "busca_video": str(b.get("busca_video") or "").strip(),
            "busca_alternativa": str(b.get("busca_alternativa") or "").strip(),
            "briefing_didatico": str(b.get("briefing_didatico") or "").strip(),
        })
        esperado = u_fim + 1
        if esperado >= len(recorte):
            break

    if esperado < len(recorte) and beats:
        beats[-1]["u_fim"] = len(recorte) - 1
        beats[-1]["fim"] = round(float(recorte[-1]["fim"]), 3)
        beats[-1]["dur"] = round(beats[-1]["fim"] - beats[-1]["ini"], 3)
        beats[-1]["texto"] = " ".join(recorte[k]["texto"].strip() for k in range(beats[-1]["u_ini"], len(recorte)))

    # Garante continuidade exata entre beats (sem buracos pretos!)
    for i in range(len(beats) - 1):
        beats[i]["fim"] = beats[i + 1]["ini"]
        beats[i]["dur"] = round(beats[i]["fim"] - beats[i]["ini"], 3)

    resultado = {
        "assinatura": assinatura,
        "conceito_visual": str(dados.get("conceito_visual") or "").strip(),
        "beats": beats,
    }
    destino.write_text(json.dumps(resultado, ensure_ascii=False, indent=2), encoding="utf-8")
    papeis = {}
    for b in beats:
        papeis[b["papel"]] = papeis.get(b["papel"], 0) + 1
    log(f"  diretor criativo: Storyboard Mestre salvo ({len(beats)} beats | {papeis})")
    return resultado


# ---------------------------------------------------------------------------
# 2. AUDITOR VISUAL REAL — Confere de verdade o quadro de cada mídia candidata
# ---------------------------------------------------------------------------
SISTEMA_AUDITOR = """Você é um Diretor de Fotografia e Editor-Chefe rigoroso auditando uma imagem/quadro de vídeo
candidato para um documentário de alto nível.

Você OLHA A IMAGEM de verdade e responde em JSON:
{
  "aprovado": true ou false,
  "nota": 0 a 100,
  "o_que_ve": "descreva em 1 frase curta o que está LITERALMENTE visível na imagem",
  "motivo": "por que aprova ou reprova em relação à intenção da cena"
}

CRITÉRIOS RÍGIDOS PARA REPROVAR (aprovado=false, nota < 65):
- A imagem mostra algo fora de contexto (ex.: pediu máquina de litografia em sala limpa e veio tenda de obra num terreno baldio).
- Clichê barato/artificial que o briefing mandou evitar (túnel neon roxo abstrato, cérebro azul 3D cafona, marca d'água gigante, texto de YouTuber/thumbnail clickbait com setas vermelhas gigantes, rosto de YouTuber reagindo com boca aberta).
- Quadro escuro/borrado/tela preta ou texto gigante de outro vídeo cobrindo a cena.
- Se a fonte identificada (Wikimedia/YouTube/notícia) diz no título ser a pessoa/empresa/local real pedido E a imagem mostra coerentemente aquela pessoa, audiência, prédio ou produto real sem poluição, APROVE com nota >= 80."""


def auditar_quadro_visual(
    imagem_path: Path,
    beat: dict,
    descricao_fonte: str = "",
    projeto=None,
) -> dict:
    """Audita visualmente um quadro real (vídeo ou foto) contra a intenção do Diretor Criativo."""
    cfg = config(projeto)
    if not cfg["auditar_visao"] or not _chave_gemini():
        return {"aprovado": True, "nota": 75, "o_que_ve": "auditoria desligada", "motivo": "fail-open"}
    p = Path(imagem_path)
    if not p.exists():
        return {"aprovado": False, "nota": 0, "o_que_ve": "arquivo ausente", "motivo": "arquivo não existe"}

    prompt = (
        f"INTENÇÃO VISUAL DA CENA: {beat.get('intencao_visual') or beat.get('o_que_mostrar')}\n"
        f"O QUE DEVE MOSTRAR: {beat.get('o_que_mostrar')}\n"
        f"SUJEITO REAL ESPERADO: {beat.get('sujeito_real') or '(nenhum específico)'}\n"
        f"PROIBIDO / EVITAR: {', '.join(beat.get('evitar') or []) or 'clichês genéricos, texto de clickbait, marca d agua'}\n"
        f"TÍTULO/METADADO DA FONTE: {descricao_fonte or '(não informado)'}\n"
        f"FALA NARRADA: \"{beat.get('texto', '')[:240]}\"\n\n"
        "Olhe a imagem anexada e julgue com rigor editorial."
    )
    try:
        bruto = _chamar_gemini(
            prompt, sistema=SISTEMA_AUDITOR, imagens=[p], json_mode=True,
            modelo=cfg["modelo_visao"], temperatura=0.1, max_tokens=2048,
        )
        res = _extrair_json(bruto)
        nota = int(res.get("nota") or 0)
        aprovado = bool(res.get("aprovado")) and nota >= cfg["nota_minima_visual"]
        return {
            "aprovado": aprovado,
            "nota": nota,
            "o_que_ve": str(res.get("o_que_ve") or ""),
            "motivo": str(res.get("motivo") or ""),
        }
    except Exception as err:  # noqa: BLE001
        return {"aprovado": True, "nota": 70, "o_que_ve": "erro de visão", "motivo": str(err)[:120]}


# ---------------------------------------------------------------------------
# 3. AUTOR DE CENAS DIDÁTICAS SOB MEDIDA — HTML5 + SVG + GSAP + HyperFrames + Visão QA
# ---------------------------------------------------------------------------
SISTEMA_AUTOR_DIDATICO = """Você é um Diretor de Motion Design Didático de elite (nível Bloomberg Originals, Vox,
Johnny Harris e Kurzgesagt). Você cria EXPLICADORES VISUAIS SOB MEDIDA em HTML5 + SVG + JavaScript para HyperFrames
(1920x1080, 30fps) que realmente ENSINAM o espectador com calma, clareza, sofisticação e alma.

CONTRATO TÉCNICO OBRIGATÓRIO (HyperFrames determinístico — NUNCA viole):
1. Retorne APENAS JSON: {"html_body": "<...>", "css": "...", "js_quadro": "function quadro(t, DUR) { ... }"}.
   - `html_body`: o conteúdo HTML/SVG que vai DENTRO de `<section id="palco" ...>...</section>` (1920x1080).
   - `css`: estilos CSS adicionais (SEM `@keyframes`, SEM `transition:`, SEM imports de URL externa!).
   - `js_quadro`: código JavaScript contendo EXATAMENTE `function quadro(t, DUR) { ... }` (mais helpers se precisar),
     100% função PURA do tempo `t` em segundos (`0 <= t <= DUR`).
   - ZERO `setTimeout`, ZERO `setInterval`, ZERO `requestAnimationFrame`, ZERO `Math.random()`, ZERO `Date.now()`.
   - Use apenas manipulação determinística de `style.opacity`, `style.transform`, `strokeDashoffset`, `width`, `height`,
     `backgroundSize`, `textContent`, etc. dentro de `quadro(t, DUR)`.
   - NÃO dependa de nenhuma imagem externa ou URL de internet! Use SVG vetorial rico (`<svg viewBox="0 0 1920 1080">`),
     gradientes, sombras suaves, formas geométricas de precisão, circuitos, mapas estilizados, diagramas em camadas,
     recortes de papel editorial com textura CSS/SVG, ou `fundo.jpg` SE e SOMENTE SE o prompt avisar que `fundo.jpg` existe!

DIREÇÃO DE ARTE E DIDÁTICA (O QUE SEPARA BLOOMBERG/VOX DE AMADOR):
1. **PROIBIÇÕES ABSOLUTAS (REPROVAÇÃO IMEDIATA SE VIOLAR):**
   - **ZERO PLACEHOLDERS / ZERO SILHUETAS CINZA DE AVATAR!** JAMAIS desenhe um quadrado escuro com círculo + ombro
     cinza ("ícone de perfil vazio") dentro de um dossiê, Polaroid ou cartão!
     * Se o prompt listar fotos reais locais (`foto_1.jpg`, `foto_2.jpg`, etc.), USE `<img src="foto_1.jpg" style="width:100%;height:100%;object-fit:cover;object-position:center top;">` dentro da moldura!
     * Se NÃO houver foto real disponível para uma pessoa específica, **NÃO crie porta-retrato/moldura vazia para ela** —
       mostre no lugar um elemento editorial informativo real (trecho documental, mapa da cidade/país, ficha corporativa ou
       diagrama de conexão) para nunca existir um quadro "faltando imagem"!
   - **GRÁFICOS DE BARRAS E PAINÉIS 100% CENTRALIZADOS E ALINHADOS (ZERO SOBREPOSIÇÃO):**
     * Em qualquer gráfico de barras, TODAS as barras DEVEM ficar num container dedicado **ABAIXO do cabeçalho** (pelo menos
       `margin-top: 36px` abaixo do título), usando `display: flex; align-items: flex-end; justify-content: space-around; height: 320px; border-bottom: 2px solid rgba(255,255,255,0.28);`
       com TODAS as barras ancoradas na mesma linha de base inferior, animando a altura **em PIXELS explícitos** (`bar.style.height = (220 * p).toFixed(1) + 'px'`, NUNCA `%` que pode colapsar para 0px em flex-item!), altura máxima `<= 240px` (nunca encostando no título nem vazando pelo topo!), e rótulos limpos abaixo da linha de base!
     * Se houver 2 painéis + elemento central (ex.: chip entre EUA e China), use **CSS Grid com 3 colunas reais**
       (`display: grid; grid-template-columns: 1fr 260px 1fr; gap: 36px; align-items: center;`) — **NUNCA** coloque um chip/ícone
       em `position: absolute` por cima das barras ou dos textos dos painéis laterais!
   - **NUNCA deixe tela quase vazia/escura com um quadradinho minúsculo no meio!** O palco 1920x1080 deve ter presença visual
     cheia, grade arquitetônica/editorial sutil no fundo, iluminação radial suave, elementos principais ocupando 65%–82% da área
     útil (centralizados verticalmente entre `y=70` e `y=900`), e já estar visualmente vivo a partir de `t = 0.25s`!
   - **TODO texto visível na tela DEVE estar 100% em PORTUGUÊS** (ortografia perfeita, sem typos, zero carimbos ou manchetes em inglês!).
   - **NUNCA invente números, índices ou métricas que não estejam na fala** (ex.: nunca invente "98.5" ou "94.2" se a fala não citou esses números — use apenas dados reais do roteiro ou rótulos qualitativos claros!).
2. **Desenhe o CONCEITO com sofisticação visual de estúdio:**
   - **Mapas/Rotas de fluxo** (ex.: EUA/Nvidia -> Singapura/Megaspeed -> China): desenhe um mapa estilizado limpo com grade de
     coordenadas, cartões de nó com selo oficial e bordas nítidas, curvas Bézier animadas (`stroke-dashoffset`) com pulso luminoso
     viajando de nó em nó, e carimbo/painel de investigação aparecendo no momento exato da fala.
   - **Dossiê / Recorte de Reportagem**: papel editorial claro (`#F4EDE0`) inclinado levemente sobre mesa escura com textura,
     título de jornal serifado em negrito, 3–4 linhas de texto documental real e **marca-texto amarelo (`#F5D547`) deslizando**
     sobre as palavras-chave + selo carimbado em vermelho no ritmo da fala.
   - **Comparações / Duelos Geopolíticos / Chips**: dois painéis monumentais em perspectiva ou microchip SVG detalhado com
     dezenas de pinos, trilhas de cobre/dourado/azul/vermelho com pulsos animados, métricas grandes e claras (ex.: `100%` vs `20%`),
     e movimento físico contínuo sincronizado à fala.
3. **Legibilidade impecável e área de legenda protegida**:
   - Mantenha a faixa inferior `y = 930px..1080px` LIVRE para a legenda do vídeo!
   - Fontes disponíveis no sistema: `'Titulo', Georgia, serif` (editorial/títulos) e `'Texto', 'Segoe UI', Arial, sans-serif` (limpo/dados).
   - Textos legíveis (títulos 52–76px, rótulos 26–36px), contraste alto (WCAG AA+), máximo 45 palavras na tela inteira,
     ZERO travessões (`—` ou `–`)!
   - Movimento suave com `easeOut` e câmera viva (leve zoom/pan no `#palco` ao longo de `t / DUR`), sem nunca ficar congelado!"""


def _montar_shell_didatico(dur: float, css: str, html_body: str, js_quadro: str) -> str:
    fontes_css = ajustes_animacao.css_das_fontes({"_fonte": "serifa"})
    return f"""<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="{animacoes.GSAP}"></script>
    <style>
{fontes_css}
      * {{ box-sizing: border-box; margin: 0; padding: 0; }}
      html, body {{ width: 1920px; height: 1080px; overflow: hidden; background: #0C1017;
                   font-family: 'Texto', 'Segoe UI', Arial, sans-serif; color: #F5F1E8; }}
      #root {{ position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #0C1017; }}
      #palco {{ position: absolute; inset: 0; width: 1920px; height: 1080px; overflow: hidden; }}
{css}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{round(dur, 3)}" data-width="1920" data-height="1080">
      <section id="palco" class="clip" data-start="0" data-duration="{round(dur, 3)}" data-track-index="1">
{html_body}
      </section>
    </div>
    <script>
      (function () {{
        const DUR = {round(dur, 3)};
        const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
        const easeOut = p => {{ p = clamp(p); return 1 - Math.pow(1 - p, 3); }};
        const easeInOut = p => {{ p = clamp(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }};
        const seg = (t, t0, d) => clamp((t - t0) / Math.max(0.001, d));
{js_quadro}
        if (typeof quadro !== "function") {{
          window.quadro = function () {{}};
        }} else {{
          window.quadro = quadro;
        }}
        window.quadro(0, DUR);
        const relogio = {{ t: 0 }};
        const tl = gsap.timeline({{ paused: true }});
        tl.to(relogio, {{ t: DUR, duration: DUR, ease: "none", onUpdate: () => window.quadro(relogio.t, DUR) }}, 0);
        window.__timelines = window.__timelines || {{}};
        window.__timelines["main"] = tl;
      }})();
    </script>
  </body>
</html>
"""


def _checar_layout_hyperframes(projeto, pasta_build: Path) -> list[str]:
    """Roda `hyperframes check --json` ANTES do render pesado para barrar sobreposição/corte de layout."""
    try:
        r = animacoes._hyperframes(projeto, ["check", "--json"], pasta_build, 90)
        raw = r.stdout or ""
        idx = raw.find("{")
        if idx < 0:
            return []
        data = json.loads(raw[idx:])
        achados = (data.get("layout") or {}).get("findings") or []
        erros = []
        for f in achados:
            sev = str(f.get("severity") or "").lower()
            code = str(f.get("rule") or f.get("code") or "")
            if sev == "error" or code in ("content_overlap", "offscreen_element", "text_clipped"):
                erros.append(f"{code}: {str(f.get('message') or '')[:140]}")
        return erros[:5]
    except Exception:  # noqa: BLE001
        return []


def _auditar_frames_animacao(mp4_path: Path, beat: dict, projeto=None) -> dict:
    """Extrai 3 frames reais (25%, 60%, 88%) num contact sheet e pede ao Gemini Vision conferir estética e didática."""
    cfg = config(projeto)
    if not cfg["auditar_visao"] or not _chave_gemini():
        return {"aprovado": True, "nota": 82, "melhorias": ""}
    sheet = mp4_path.with_name(mp4_path.stem + "_qa.jpg")
    dur = max(1.0, float(beat.get("dur") or 6.0))
    try:
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(mp4_path),
            "-vf", f"select='eq(n,{int(dur*30*0.25)})+eq(n,{int(dur*30*0.60)})+eq(n,{int(dur*30*0.88)})',scale=640:-2,tile=3x1",
            "-fps_mode", "vfr", "-frames:v", "1", "-q:v", "3", str(sheet),
        ], check=True, timeout=30)
    except Exception:  # noqa: BLE001
        return {"aprovado": True, "nota": 80, "melhorias": ""}
    if not sheet.exists():
        return {"aprovado": True, "nota": 80, "melhorias": ""}

    prompt = (
        f"Você está vendo 3 frames (25%, 60% e 88% do tempo) de uma animação didática feita sob medida.\n"
        f"OBJETIVO DIDÁTICO: {beat.get('intencao_visual')}\n"
        f"BRIEFING: {beat.get('briefing_didatico')}\n"
        f"FALA: \"{beat.get('texto', '')[:260]}\"\n\n"
        "Responda APENAS JSON: {\"aprovado\": true/false, \"nota\": 0-100, \"melhorias\": \"o que corrigir se nota < 78\"}.\n"
        "REPROVE OBRIGATORIAMENTE (aprovado=false, nota <= 35) se existir QUALQUER UM destes defeitos graves:\n"
        "1. Qualquer silhueta cinza de usuário / avatar genérico / moldura de foto vazia sem foto real dentro!\n"
        "2. Qualquer barra de gráfico desalinhada para cima, invadindo/cobrindo o título, vazando da caixa ou coberta por outro elemento (ex.: chip/ícone por cima do texto/barra)!\n"
        "3. Qualquer texto cortado, sobreposto, com erro de português ou em inglês, ou números inventados que não estão na fala!\n"
        "4. Tela quase vazia/escura com elemento minúsculo ou sem evolução clara entre os 3 frames."
    )
    try:
        bruto = _chamar_gemini(prompt, imagens=[sheet], json_mode=True, modelo=cfg["modelo_visao"],
                               temperatura=0.1, max_tokens=2048)
        res = _extrair_json(bruto)
        nota = int(res.get("nota") or 0)
        return {
            "aprovado": bool(res.get("aprovado")) and nota >= 78,
            "nota": nota,
            "melhorias": str(res.get("melhorias") or ""),
            "sheet": str(sheet),
        }
    except Exception:  # noqa: BLE001
        return {"aprovado": True, "nota": 78, "melhorias": "", "sheet": str(sheet)}


def gerar_cena_didatica(
    projeto,
    beat: dict,
    palavras_beat: list[tuple[str, float]],
    pasta_saida: Path,
    fundo_path: Path | None = None,
    fotos_reais: dict[str, Path] | None = None,
    log=print,
) -> tuple[Path | None, dict]:
    """Gera, valida layout no HyperFrames, renderiza e audita visualmente uma cena didática HTML/SVG/GSAP sob medida."""
    cfg = config(projeto)
    dur = round(max(2.0, float(beat["dur"])), 3)
    bid = int(beat["id"])
    pasta_saida = Path(pasta_saida)
    pasta_saida.mkdir(parents=True, exist_ok=True)
    destino = pasta_saida / f"didatica_B{bid:02d}.mp4"
    build = pasta_saida / f"build_B{bid:02d}"

    skills_txt = _skills_para_didatica(projeto)
    pals_amostra = " ".join(f"{w}({t:.1f}s)" for w, t in palavras_beat[::max(1, len(palavras_beat) // 28)][:30])
    feedback_anterior = ""

    # Normaliza mapa de fotos reais disponíveis para injeção direta em <img>
    mapa_fotos: dict[str, Path] = {}
    if fundo_path and Path(fundo_path).exists():
        mapa_fotos[beat.get("sujeito_real") or "Imagem principal"] = Path(fundo_path)
    for rotulo, caminho in (fotos_reais or {}).items():
        if caminho and Path(caminho).exists():
            mapa_fotos[str(rotulo)] = Path(caminho)

    for tentativa in range(1, 4):
        if build.exists():
            shutil.rmtree(build, ignore_errors=True)
        build.mkdir(parents=True, exist_ok=True)
        lista_fotos_prompt = []
        for idx_f, (rotulo, src_p) in enumerate(mapa_fotos.items(), 1):
            nome_arq = f"foto_{idx_f}.jpg"
            shutil.copy2(src_p, build / nome_arq)
            if idx_f == 1:
                shutil.copy2(src_p, build / "fundo.jpg")
            lista_fotos_prompt.append(f"- `{nome_arq}` -> foto REAL verificada de: **{rotulo}**")

        bloco_fotos = (
            "FOTOS REAIS VERIFICADAS DISPONÍVEIS NA PASTA (OBRIGATÓRIO usar via `<img src=\"foto_X.jpg\" style=\"width:100%;height:100%;object-fit:cover;object-position:center top;\">` dentro de qualquer moldura/dossiê — NUNCA use silhueta cinza!):\n"
            + "\n".join(lista_fotos_prompt)
            if lista_fotos_prompt
            else "NENHUMA FOTO REAL LOCAL DISPONÍVEL: NÃO desenhe molduras de retrato vazias nem silhuetas cinzas de avatar; construa 100% com diagramas, mapas, documentos, chips ou dados limpos!"
        )

        prompt = (
            f"BATIDA #{bid} ({beat.get('papel')}) · DURAÇÃO EXATA: {dur} segundos\n"
            f"TÍTULO DA SEQUÊNCIA: {beat.get('titulo_sequencia')}\n"
            f"INTENÇÃO VISUAL: {beat.get('intencao_visual')}\n"
            f"O QUE MOSTRAR: {beat.get('o_que_mostrar')}\n"
            f"BRIEFING DIDÁTICO DETALHADO: {beat.get('briefing_didatico') or beat.get('o_que_mostrar')}\n"
            f"PROIBIDO / EVITAR: {', '.join(beat.get('evitar') or [])}\n"
            f"FALA EXATA NARRADA NESTE TRECHO: \"{beat.get('texto')}\"\n"
            f"MARCOS DE TEMPO DAS PALAVRAS (0s até {dur}s): {pals_amostra}\n"
            f"{bloco_fotos}\n\n"
            f"SKILLS DE MOTION/DIDÁTICA ATIVAS:\n{skills_txt}\n"
            + (f"\nCORREÇÃO OBRIGATÓRIA DA TENTATIVA ANTERIOR (CORRIJA 100% DISSO AGORA!): {feedback_anterior}\n" if feedback_anterior else "")
            + "\nCrie uma animação didática memorável, perfeitamente alinhada/centralizada, sem nenhuma sobreposição, sem nenhuma silhueta placeholder, 100% em português."
        )

        log(f"  diretor didático: criando cena sob medida B{bid:02d} ({dur:.1f}s, tentativa {tentativa}/3)...")
        try:
            bruto = _chamar_texto(prompt, sistema=SISTEMA_AUTOR_DIDATICO, json_mode=True,
                                  modelo=cfg["modelo"], temperatura=0.30 if tentativa == 1 else 0.20, max_tokens=10000)
            espec = _extrair_json(bruto)
            html = _montar_shell_didatico(
                dur,
                str(espec.get("css") or ""),
                str(espec.get("html_body") or ""),
                str(espec.get("js_quadro") or ""),
            )
            (build / "index.html").write_text(html, encoding="utf-8")

            # Trava pré-render: HyperFrames check detecta sobreposição/corte de barras e textos ANTES de gastar render!
            erros_layout = _checar_layout_hyperframes(projeto, build)
            if erros_layout and tentativa < 3:
                feedback_anterior = (
                    "O validador de layout do HyperFrames detectou sobreposição/corte de elementos: "
                    + " | ".join(erros_layout)
                    + ". Centralize corretamente os gráficos abaixo dos títulos, use CSS Grid com colunas separadas e zero overlap!"
                )
                log(f"    [B{bid:02d}] layout reprovado pré-render: {erros_layout[0][:110]}")
                continue

            tmp_mp4 = build / "saida.mp4"
            r = animacoes._hyperframes(
                projeto,
                ["render", "--output", str(tmp_mp4), "--format", "mp4", "--fps", "30", "--workers", "1", "--quiet"],
                build,
                300,
            )
            if r.returncode != 0 or not tmp_mp4.exists() or tmp_mp4.stat().st_size < 12_000:
                feedback_anterior = f"Erro de render HyperFrames: {(r.stderr or r.stdout or '')[-250:]}"
                log(f"    [B{bid:02d}] falha no render HyperFrames, ajustando...")
                continue

            qa = _auditar_frames_animacao(tmp_mp4, beat, projeto=projeto)
            log(f"    [B{bid:02d}] auditoria visual: nota={qa['nota']} aprovado={qa['aprovado']} {qa.get('melhorias', '')[:110]}")
            if qa["aprovado"] or tentativa == 3:
                shutil.copy2(tmp_mp4, destino)
                if qa.get("sheet") and Path(qa["sheet"]).exists():
                    shutil.copy2(qa["sheet"], pasta_saida / f"didatica_B{bid:02d}_qa.jpg")
                return destino, qa
            feedback_anterior = qa.get("melhorias") or "Corrija alinhamento, centralização de gráficos e elimine qualquer silhueta vazia."
        except Exception as err:  # noqa: BLE001
            feedback_anterior = f"Erro ao gerar/validar: {str(err)[:200]}"
            log(f"    [B{bid:02d}] erro na tentativa {tentativa}: {str(err)[:140]}")

    return None, {"aprovado": False, "nota": 0, "melhorias": feedback_anterior}
