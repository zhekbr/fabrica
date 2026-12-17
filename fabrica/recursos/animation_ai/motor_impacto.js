/* animation-ai, tema impacto: as cenas animadas com foto real, letra gigante e construção progressiva.

   Vem do protótipo de 2026-10-13 (teste-estilos/prototipo), pedido do usuário depois de comparar os modelos antigos
   ("textinho todo feio") com vídeos de referência: escala (letra de 120 a 340 px), movimento o tempo todo, a cena se
   montando peça por peça, a foto da coisa no lugar do cartão de texto, luz e grão, uma cor de destaque.

   Recebe o mesmo window.AAI do motor.js ({tipo, s, dur, estilo, variante}): os campos que a IA preenche e os tempos que
   o Python resolveu (s.t, s.itens[i].t...). Fotos: s.fundo (a foto da cena) e it.foto / s.esq.foto... (as dos itens),
   caminhos dentro da pasta. Seis receitas cobrem os tipos do catálogo (QUAL, no fim); tipo sem receita cai na frase.

   Tudo vai na linha do tempo do GSAP, pausada: o HyperFrames grava quadro a quadro por ela. Nada de relógio do navegador
   nem sorteio. A faixa de baixo (abaixo de 790 px) fica livre para a legenda queimada. */
(function () {
  const A = window.AAI, s = A.s || {}, DUR = A.dur, TIPO = A.tipo;
  const tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = tl;
  const root = document.getElementById("root");
  const palco = document.getElementById("palco");
  const SVGNS = "http://www.w3.org/2000/svg";
  // camadas que se cobrem de propósito (texto sobre foto, cartas empilhadas): a conferência do HyperFrames não reprova
  const PERMITE = "data-layout-allow-overlap data-layout-allow-occlusion";
  const T = (v, padrao) => (typeof v === "number" && isFinite(v) ? v : padrao);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const limpo = v => String(v == null ? "" : v).replace(/\*/g, "").trim();
  const fmt = (v, casas) => Number(v).toLocaleString(document.documentElement.lang || "pt-BR", { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 });
  const FIM = Math.max(0.6, DUR - 0.5);

  function el(html, pai) {
    const m = document.createElement("template");
    m.innerHTML = html.trim();
    const e = m.content.firstElementChild;
    (pai || palco).appendChild(e);
    return e;
  }
  // aparece só entre ini e fim
  function janela(e, ini, fim) {
    tl.set(e, { autoAlpha: 0 }, 0);
    tl.set(e, { autoAlpha: 1 }, ini);
    if (fim !== undefined && fim < DUR) tl.set(e, { autoAlpha: 0 }, fim);
  }
  // entradas: chega desacelerando, de maior, de baixo ou do lado, com desfoque de movimento
  const JEITOS = {
    sobe: { y: 70, autoAlpha: 0, filter: "blur(12px)" },
    // dentro de cartão: os 70 px do sobe passavam da borda de baixo (cenas 94 e 224 do brasil-selvagem)
    curto: { y: 26, autoAlpha: 0, filter: "blur(8px)" },
    soco: { scale: 1.3, autoAlpha: 0, filter: "blur(16px)" },
    esquerda: { x: -240, autoAlpha: 0, filter: "blur(14px)" },
    direita: { x: 240, autoAlpha: 0, filter: "blur(14px)" },
    baixo: { y: 380, autoAlpha: 0, rotation: 4 },
    carimbo: { scale: 2.0, autoAlpha: 0, rotation: -12 },
  };
  function entra(e, t, jeito, d) {
    const de = JEITOS[jeito || "sobe"];
    const para = { duration: d || 0.45, ease: jeito === "carimbo" ? "back.out(1.6)" : "power3.out", autoAlpha: 1 };
    for (const k of Object.keys(de)) if (k !== "autoAlpha") para[k] = k === "filter" ? "blur(0px)" : (k === "scale" ? 1 : 0);
    tl.fromTo(e, de, para, Math.max(0, Math.min(t, FIM)));
    return e;
  }
  function sai(e, t, para, d) {
    tl.to(e, Object.assign({ y: -140, autoAlpha: 0, filter: "blur(12px)", duration: d || 0.25, ease: "power2.in" }, para || {}), t);
  }
  // os contadores: o encaixe mede com o valor final (o número chega maior que o 0) e depois volta ao valor da hora
  const contadores = [];
  function conta(e, ate, t, d, casas) {
    const o = { v: 0 };
    const mostra = () => { e.textContent = fmt(o.v, casas); };
    contadores.push({ e, final: fmt(ate, casas), mostra });
    e.textContent = fmt(0, casas);
    tl.fromTo(o, { v: 0 }, { v: 0, duration: 0.001, ease: "none", immediateRender: false, onUpdate: mostra }, 0);
    tl.to(o, { v: ate, duration: d || 0.8, ease: "power2.out", onUpdate: mostra }, t);
  }
  function brilho(x, y, r, cor, ini) {
    const b = el(`<div class="brilho" ${PERMITE} style="left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;background:${cor}"></div>`);
    // atrás de tudo, logo depois do fundo: desenhado por cima, ele embaçava os cartões (comparar, cena 220 do
    // everything-you-need-to-answer)
    const bg = palco.querySelector(".bg");
    palco.insertBefore(b, bg ? bg.nextSibling : palco.firstChild);
    janela(b, ini);
    tl.fromTo(b, { scale: 0.85 }, { scale: 1.15, duration: 1.2, ease: "sine.inOut", yoyo: true,
                                     repeat: Math.max(0, Math.ceil((DUR - ini) / 1.2) - 1) }, ini);
    return b;
  }
  function flash(t) {
    const f = el(`<div class="flash" ${PERMITE}></div>`, root);
    tl.fromTo(f, { opacity: 0 }, { opacity: 0.45, duration: 0.05, ease: "none" }, t);
    tl.to(f, { opacity: 0, duration: 0.22, ease: "power2.out" }, t + 0.05);
  }
  function linhas() {
    const v = document.createElementNS(SVGNS, "svg");
    v.setAttribute("class", "linhas");
    v.setAttribute("viewBox", "0 0 1920 1080");
    palco.appendChild(v);
    return v;
  }
  function linha(svg, d, t, dur, cor, larg) {
    const p = document.createElementNS(SVGNS, "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", cor || "var(--acc, #FFD23F)");
    p.setAttribute("stroke-width", larg || 7);
    p.setAttribute("stroke-linecap", "round");
    svg.appendChild(p);
    const L = Math.ceil(p.getTotalLength()) + 2;
    p.style.strokeDasharray = L + " " + L;
    tl.fromTo(p, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: dur || 0.6, ease: "power2.inOut" }, t);
  }
  // a foto atrás de tudo, andando devagar; sem foto, um fundo escuro com luz
  function fundo(src, o) {
    o = o || {};
    let b;
    if (src) {
      b = el(`<div class="bg" ${PERMITE}><img alt="" src="${esc(src)}" style="object-position:${o.pos || "50% 50%"};${o.desfoque ? `filter:blur(${o.desfoque}px);` : ""}"><i class="escuro ${o.lado ? "lado" : ""}" style="opacity:${o.escuro == null ? 1 : o.escuro}"></i>${o.forte ? '<i class="escuro forte"></i>' : ""}</div>`);
      tl.fromTo(b.querySelector("img"), { scale: o.de || 1.12, transformOrigin: o.origem || "50% 50%" },
                { scale: o.para || 1.24, duration: DUR, ease: "none" }, 0);
    } else {
      b = el(`<div class="bg vazio" ${PERMITE}></div>`);
      tl.fromTo(b, { scale: 1.0 }, { scale: 1.12, duration: DUR, ease: "none" }, 0);
    }
    palco.insertBefore(b, palco.firstChild);
    return b;
  }
  // cartão com foto (ou um painel escuro, sem foto)
  function carta(src, x, y, w, h, o) {
    o = o || {};
    const c = src
      ? el(`<div class="card" ${PERMITE} style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><img alt="" src="${esc(src)}" style="object-position:${o.pos || "50% 45%"}">${o.sombra ? '<i class="sombra"></i>' : ""}</div>`, o.pai)
      : el(`<div class="card vazio" ${PERMITE} style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${o.sombra ? '<i class="sombra"></i>' : ""}</div>`, o.pai);
    if (src && o.kb) tl.fromTo(c.querySelector("img"), { scale: 1.16 }, { scale: 1.0, duration: Math.max(0.5, DUR - o.kb), ease: "none" }, o.kb);
    return c;
  }
  // texto palavra por palavra a partir de t; *destaque* ganha a tarja colorida
  function escreve(pai, texto, t, o) {
    o = o || {};
    const passo = o.passo == null ? 0.08 : o.passo;
    let i = 0;
    String(texto || "").split(/(\*[^*]+\*)/).filter(Boolean).forEach(parte => {
      const forte = /^\*.+\*$/.test(parte);
      parte.replace(/\*/g, "").split(/\s+/).filter(Boolean).forEach(w => {
        // realce "cor": a palavra em destaque só muda de cor (curiosidade), sem a tarja
        const s_ = forte && o.realce === "cor"
          ? el(`<span class="p cor-acc" ${PERMITE}>${esc(w)}</span>`, pai)
          : forte
          ? el(`<span class="p caixa ${o.cor || "escura"}" ${PERMITE}><i></i>${esc(w)}</span>`, pai)
          : el(`<span class="p" ${PERMITE}>${esc(w)}</span>`, pai);
        const tt = Math.min(t + i * passo, FIM);
        entra(s_, tt, o.jeito || "sobe", o.d);
        if (forte && o.realce !== "cor") tl.fromTo(s_.querySelector("i"), { scaleX: 0 }, { scaleX: 1, duration: 0.32, ease: "power3.out" }, Math.min(tt + 0.1, FIM));
        i++;
      });
    });
  }
  // o texto encolhe até caber na caixa dele (de novo quando as fontes terminam de carregar)
  const encaixes = [];
  function cabe(e, w, h, min) {
    // mede sem as entradas: no começo cada palavra está no ponto de partida (70 px abaixo, 1,3 vez maior, desfocada),
    // e isso conta na área de rolagem. Medindo assim, todo texto encolhia até o mínimo
    const pecas = [e, ...e.querySelectorAll("*")].map(x => [x, x.style.transform, x.style.filter]);
    pecas.forEach(([x]) => { x.style.transform = "none"; x.style.filter = "none"; });
    let f = parseFloat(e.dataset.f || e.style.fontSize) || parseFloat(getComputedStyle(e).fontSize);
    e.dataset.f = e.dataset.f || String(f);
    e.style.fontSize = f + "px";
    let n = 0;
    while ((e.scrollWidth > w + 1 || e.scrollHeight > h + 1) && f > min && n++ < 90) {
      f = Math.max(min, f - 4);
      e.style.fontSize = f + "px";
    }
    pecas.forEach(([x, tr, fi]) => { x.style.transform = tr; x.style.filter = fi; });
  }
  function texto(pai, classe, estilo, w, h, min) {
    const e = el(`<div class="${classe}" ${PERMITE} style="width:${w}px;${estilo || ""}"></div>`, pai);
    encaixes.push([e, w, h, min]);
    return e;
  }
  function camera() {
    tl.fromTo(palco, { scale: 1.0 }, { scale: 1.05, duration: DUR, ease: "sine.inOut" }, 0);
  }

  // ------------------------------------------------------------------------------------------- as receitas
  const R = {};

  // número herói: a foto num cartão e o número gigante contando, com o que ele mede
  R.heroi = function () {
    const t = T(s.t, 0.3);
    fundo(s.fundo, { desfoque: 10 });
    brilho(1350, 430, 340, "rgba(255,210,63,.32)", Math.max(0, t - 0.2));
    let prefixo = "", sufixo = "", numero = null, casas = 0, fixo = null;
    if (TIPO === "porcentagem") { numero = Number(s.valor); casas = T(s.casas, 0); sufixo = "%"; }
    else if (TIPO === "proporcao") { fixo = `${s.parte} em ${s.total}`; }
    else if (s.contar && typeof s.numero === "number") { numero = s.numero; casas = T(s.casas, 0); prefixo = s.prefixo || ""; sufixo = s.sufixo || ""; }
    else { fixo = limpo(s.valor); prefixo = ""; }
    const legenda = limpo(s.legenda || s.rotulo);
    const temFoto = !!s.fundo;
    const bloco = temFoto
      ? el(`<div class="bloco" ${PERMITE} style="left:1040px;top:130px"></div>`)
      : el(`<div class="bloco" ${PERMITE} style="left:160px;top:150px;text-align:center"></div>`);
    const largura = temFoto ? 790 : 1600;
    if (temFoto) {
      const c = carta(s.fundo, 100, 130, 880, 600, { sombra: true, kb: 0 });
      entra(c, Math.max(0.05, t - 0.35), "esquerda", 0.5);
    }
    const n = texto(bloco, "gigante uma-linha cor-acc sombra-txt", "font-size:" + (temFoto ? 300 : 340) + "px", largura, temFoto ? 300 : 340, 90);
    if (prefixo) el(`<span ${PERMITE}>${esc(prefixo)}</span>`, n);
    if (numero !== null) { const v = el(`<span ${PERMITE}>0</span>`, n); conta(v, numero, t + 0.05, 0.9, casas); }
    else el(`<span ${PERMITE}>${esc(fixo)}</span>`, n);
    if (sufixo) el(`<span ${PERMITE} style="font-size:.45em;letter-spacing:-0.02em">${esc(sufixo)}</span>`, n);
    entra(n, t, "soco", 0.5);
    if (legenda) {
      const l = texto(bloco, "medio sombra-txt", "font-size:84px;margin-top:22px", largura, 210, 40);
      escreve(l, legenda, T(s.t_legenda, t + 0.5));
    }
    if (s.nota) {
      const no = texto(bloco, "serif", "font-size:60px;margin-top:18px;color:#fff", largura, 140, 32);
      escreve(no, limpo(s.nota), T(s.t_nota, t + 1.0), { passo: 0.06 });
    }
  };

  // frase: a foto inteira com zoom lento e o texto grande ao lado, com a palavra-chave na tarja
  R.frase = function () {
    const t = T(s.t, 0.3);
    const temFoto = !!s.fundo;
    fundo(s.fundo, { desfoque: 0, escuro: 1, lado: true, de: 1.0, para: 1.2, origem: "30% 50%" });
    let kicker = s.kicker, principal = s.texto, sub = null, chips = null;
    if (TIPO === "palavra_chave") { principal = `*${limpo(s.termo)}*`; chips = s.itens || []; }
    else if (TIPO === "citacao") { principal = `“${limpo(s.texto)}”`; sub = s.autor; }
    else if (TIPO === "definicao") { kicker = s.termo; principal = s.definicao; }
    else if (TIPO === "manchete") { kicker = s.veiculo; principal = s.titulo; sub = s.sub; }
    else if (TIPO === "documento") { principal = s.titulo; chips = s.linhas || []; }
    else if (TIPO === "fato") { sub = s.fonte; }
    principal = principal || s.titulo || s.legenda || s.termo || "";
    const largura = temFoto ? 1040 : 1600;
    const bloco = temFoto
      ? el(`<div class="bloco" ${PERMITE} style="right:110px;top:120px;text-align:right"></div>`)
      : el(`<div class="bloco" ${PERMITE} style="left:160px;top:140px;text-align:center"></div>`);
    if (kicker) escreve(texto(bloco, "leve", "margin-bottom:18px", largura, 80, 30), limpo(kicker), T(s.t_kicker, 0.1), { passo: 0.06 });
    const grande = TIPO === "citacao"
      ? texto(bloco, "serif sombra-txt", "font-size:104px;line-height:1.08;color:#fff", largura, 470, 44)
      : texto(bloco, "gigante sombra-txt", "font-size:" + (TIPO === "palavra_chave" ? 230 : 128) + "px", largura, TIPO === "palavra_chave" ? 280 : 470, 48);
    escreve(grande, principal, t, { jeito: TIPO === "palavra_chave" ? "soco" : "sobe" });
    if (chips && chips.length) {
      const linha_ = texto(bloco, "leve", "margin-top:22px;font-size:54px", largura, 150, 28);
      chips.forEach((it, i) => {
        const c = el(`<span class="p" ${PERMITE} style="margin-right:.6em">${esc(limpo(it.texto || it))}</span>`, linha_);
        entra(c, T(it.t, t + 0.6 + i * 0.4), "sobe");
      });
    }
    if (sub) escreve(texto(bloco, "serif", "font-size:62px;margin-top:20px;color:#fff", largura, 140, 30), limpo(sub), Math.min(t + 1.1, FIM), { passo: 0.06 });
    if (temFoto) flash(Math.max(0, t - 0.05));
  };

  // baralho: uma carta com foto por item, cada uma entrando no seu segundo e empurrando as anteriores para trás
  R.baralho = function () {
    const itens = (s.itens || []).filter(it => it && (it.texto || it.titulo));
    fundo(s.fundo, { desfoque: 5, forte: true });  // com 20, o vídeo todo ficava fosco
    if (s.titulo) {
      const ti = texto(el(`<div class="bloco" ${PERMITE} style="left:0;top:34px;width:1920px;text-align:center"></div>`),
                       "leve sombra-txt", "margin:0 auto", 1700, 80, 30);
      escreve(ti, limpo(s.titulo), T(s.t_titulo, 0.2), { passo: 0.06 });
    }
    // sem bolinha de contagem (1, 2, 3): só a marca que diz alguma coisa (✓, ✕, ★, !)
    const marca = { errado: "✕", alerta: "!", estrela: "★", certo: "✓" }[s.marca] || (TIPO === "checklist" ? "✓" : null);
    const POS = ["50% 40%", "30% 50%", "70% 45%", "50% 70%", "20% 30%", "80% 60%"];
    const pilha = [];
    // com foto própria em algum item, o cartão sem foto fica sem: a foto da cena é a de outro item, e o nome
    // embaixo dela mentiria (o "bichos-preguiça" sobre o macaco-prego)
    const proprias = itens.some(it => it.foto);
    const topo = s.titulo ? 180 : 150;  // com título, o baralho desce para não cobrir o título
    itens.forEach((it, i) => {
      const t = T(it.t, 0.4 + i * 0.8);
      const emb = el(`<div class="embrulho" ${PERMITE} style="left:460px;top:${topo}px;width:1000px;height:560px"></div>`);
      const foto = it.foto || (proprias ? null : s.fundo) || null;
      const c = carta(foto, 0, 0, 1000, 560, { sombra: true, kb: t, pos: it.foto ? "50% 45%" : POS[i % POS.length], pai: emb });
      emb.pelicula = el(`<i class="pelicula" ${PERMITE}></i>`, c);
      // cartão de texto (sem foto): o texto no meio, grande, e não colado embaixo de um vazio escuro
      const caixa = foto
        ? el(`<div class="bloco" ${PERMITE} style="left:54px;bottom:60px"></div>`, c)
        : el(`<div class="bloco" ${PERMITE} style="left:70px;top:150px"></div>`, c);
      emb.caixa = caixa;
      const nome = texto(caixa, "gigante sombra-txt", "font-size:112px", 890, 250, 44);
      escreve(nome, it.titulo || it.texto, t + 0.08, { passo: 0.06, jeito: "curto" });
      if (it.titulo && it.texto) escreve(texto(caixa, "serif", "font-size:46px;margin-top:10px;color:#fff", 890, 120, 26), limpo(it.texto), t + 0.4, { passo: 0.05, jeito: "curto" });
      const simbolo = marca;
      if (simbolo) {
        const selo = el(`<div class="selo" ${PERMITE} style="left:-34px;top:-34px">${esc(simbolo)}</div>`, emb);
        entra(selo, t + 0.3, "carimbo", 0.4);
      }
      if (TIPO === "ranking" && i === s.destaque) c.style.boxShadow = "0 50px 110px rgba(0,0,0,.65), 0 0 0 6px var(--acc, #FFD23F)";
      entra(emb, Math.max(0, t - 0.1), "baixo", 0.5);
      pilha.forEach((ant, j) => {
        const fundo_ = pilha.length - j;
        const leva = { scale: 1 - 0.06 * fundo_, x: -110 * fundo_, y: 14 * fundo_, rotation: -2.5 * fundo_,
                       duration: 0.45, ease: "power3.out" };
        if (fundo_ > 3) leva.autoAlpha = 0;
        tl.to(ant, leva, Math.max(0, t - 0.1));
        tl.to(ant.pelicula, { opacity: Math.min(0.7, 0.24 * fundo_), duration: 0.45, ease: "power3.out" }, Math.max(0, t - 0.1));
        // o texto do cartão de trás some: sob a película, a caixa amarela escurecia e o texto escuro dela sumia
        // (contraste 1,1:1, cena 43 do brasil-selvagem); quem fala é o cartão da frente
        if (fundo_ === 1) tl.to(ant.caixa, { autoAlpha: 0, duration: 0.3, ease: "power2.out" }, Math.max(0, t - 0.1));
      });
      pilha.push(emb);
    });
  };

  // ---- outros desenhos dos tipos de itens (lista, destaques, checklist...). Pedido do usuário em 2026-10-14: 15 dos 19
  // trechos animados do everything-you-need-to-answer saíram como o baralho, e o vídeo ficava sempre igual
  const itensDe = (max) => (s.itens || []).filter(it => it && (it.texto || it.titulo)).slice(0, max);
  const simboloDe = () =>
    ({ errado: "✕", alerta: "!", estrela: "★", certo: "✓" })[s.marca] || (TIPO === "checklist" ? "✓" : null);
  function tituloNoAlto(top) {
    if (!s.titulo) return;
    const ti = texto(el(`<div class="bloco" ${PERMITE} style="left:0;top:${top}px;width:1920px;text-align:center"></div>`),
                     "leve sombra-txt", "margin:0 auto", 1700, 80, 30);
    escreve(ti, limpo(s.titulo), T(s.t_titulo, 0.2), { passo: 0.06 });
  }

  // grade: os itens lado a lado, cada um com a sua foto; quem entra fica aceso e os de antes escurecem um pouco
  R.grade = function () {
    const itens = itensDe(4);
    if (itens.length < 2) { R.baralho(); return; }
    fundo(s.fundo, { desfoque: 5, forte: true });
    tituloNoAlto(40);
    const k = itens.length, gap = 40, w = Math.min(500, (1640 - (k - 1) * gap) / k), h = 540;
    const x0 = (1920 - (k * w + (k - 1) * gap)) / 2, y = 175;
    const feitos = [];
    itens.forEach((it, i) => {
      const t = T(it.t, 0.4 + i * 0.8);
      const emb = el(`<div class="embrulho" ${PERMITE} style="left:${x0 + i * (w + gap)}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
      const c = carta(it.foto || null, 0, 0, w, h, { sombra: true, kb: t, pai: emb });
      emb.pelicula = el(`<i class="pelicula" ${PERMITE}></i>`, c);
      const caixa = it.foto
        ? el(`<div class="bloco" ${PERMITE} style="left:30px;bottom:36px"></div>`, c)
        : el(`<div class="bloco" ${PERMITE} style="left:34px;top:110px"></div>`, c);
      escreve(texto(caixa, "medio sombra-txt", "font-size:62px", w - 64, 230, 28), it.titulo || it.texto, t + 0.08,
              { passo: 0.05, jeito: "curto" });
      const simbolo = simboloDe(i);
      if (simbolo) entra(el(`<div class="selo" ${PERMITE} style="left:-28px;top:-28px">${esc(simbolo)}</div>`, emb), t + 0.25, "carimbo", 0.4);
      entra(emb, Math.max(0, t - 0.1), "baixo", 0.5);
      feitos.forEach(ant => tl.to(ant.pelicula, { opacity: 0.45, duration: 0.4, ease: "power2.out" }, Math.max(0, t - 0.1)));
      feitos.push(emb);
    });
    // no fim, todos acesos de novo: a lista inteira na tela
    const ultimo = T(itens[itens.length - 1].t, DUR * 0.6);
    if (ultimo + 1.2 < FIM) feitos.forEach(ant => tl.to(ant.pelicula, { opacity: 0, duration: 0.4 }, ultimo + 1.0));
  };

  // faixas: linhas largas empilhadas, como um placar; cada uma desliza do lado com miniatura, número e texto grande
  R.faixas = function () {
    const itens = itensDe(5);
    if (itens.length < 2) { R.baralho(); return; }
    fundo(s.fundo, { desfoque: 5, forte: true });
    tituloNoAlto(36);
    const n = itens.length, gap = 22, top0 = 140, alt = Math.min(150, (630 - (n - 1) * gap) / n);
    const fotoW = Math.round(alt * 1.7);
    const feitos = [];
    itens.forEach((it, i) => {
      const t = T(it.t, 0.4 + i * 0.7);
      const y = top0 + i * (alt + gap);
      const fx = el(`<div class="faixa-item" ${PERMITE} style="left:230px;top:${y}px;width:1460px;height:${alt}px"></div>`);
      if (it.foto) carta(it.foto, 0, 0, fotoW, alt, { pai: fx, kb: t });
      const inicioTexto = it.foto ? fotoW + 40 : 50;
      const simbolo = simboloDe(i);
      let x = inicioTexto;
      if (simbolo) {
        el(`<div class="faixa-num" ${PERMITE} style="left:${x}px;height:${alt}px;line-height:${alt}px">${esc(simbolo)}</div>`, fx);
        x += 110;
      }
      const bloco = el(`<div class="bloco" ${PERMITE} style="left:${x}px;top:0;height:${alt}px;display:flex;align-items:center"></div>`, fx);
      escreve(texto(bloco, "gigante sombra-txt uma-linha", `font-size:${Math.round(alt * 0.56)}px`, 1460 - x - 40, alt - 16, 30),
              it.titulo || it.texto, t + 0.1, { passo: 0.05, jeito: "curto" });
      fx.pelicula = el(`<i class="pelicula" ${PERMITE}></i>`, fx);
      entra(fx, Math.max(0, t - 0.1), "esquerda", 0.45);
      feitos.forEach(ant => tl.to(ant.pelicula, { opacity: 0.35, duration: 0.35 }, Math.max(0, t - 0.1)));
      feitos.push(fx);
    });
  };

  // tela cheia: cada item toma a tela inteira com a sua foto, em cortes no ritmo da fala; sem foto, um fundo de cor
  R.telacheia = function () {
    const itens = itensDe(5);
    if (itens.length < 2) { R.baralho(); return; }
    const ts = itens.map((it, i) => T(it.t, 0.3 + i * (DUR - 0.6) / itens.length));
    itens.forEach((it, i) => {
      const t = i ? Math.max(0, ts[i] - 0.12) : 0;
      const fim = i + 1 < itens.length ? ts[i + 1] + 0.25 : undefined;
      const camada = el(`<div class="camada" ${PERMITE}></div>`);
      if (it.foto) {
        const img = el(`<img alt="" src="${esc(it.foto)}">`, camada);
        tl.fromTo(img, { scale: 1.02 }, { scale: 1.14, duration: (fim || DUR) - t, ease: "none" }, t);
        el(`<i class="escuro lado-baixo" ${PERMITE}></i>`, camada);
      } else {
        el(`<div class="bg vazio" ${PERMITE} style="left:0;top:0;width:100%;height:100%"></div>`, camada);
      }
      const bloco = el(`<div class="bloco" ${PERMITE} style="left:120px;top:430px"></div>`, camada);
      escreve(texto(bloco, "gigante sombra-txt", "font-size:170px", 1680, 330, 64), it.titulo || it.texto,
              Math.max(t + 0.1, ts[i] - 0.05), { passo: 0.07, jeito: "soco", d: 0.45 });
      if (i + 1 < itens.length) tl.to(bloco, { autoAlpha: 0, duration: 0.15, ease: "power2.in" }, Math.max(0, ts[i + 1] - 0.15));
      janela(camada, t, fim);
      tl.fromTo(camada, { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.35, ease: "power3.inOut" }, t);
      if (i) flash(t + 0.05);
    });
    tituloNoAlto(40);
  };

  // versus: a tela cortada na diagonal, um lado contra o outro, com o selo VS no meio
  R.versus = function () {
    if (TIPO !== "comparar") { R.comparar(); return; }
    const lados = [s.esq || {}, s.dir || {}];
    const t0 = T(lados[0].t, 0.3), t1 = Math.max(T(lados[1].t, DUR * 0.45), t0 + 0.8);
    fundo(null);
    const CORTE = ["polygon(0 0, 57% 0, 43% 100%, 0 100%)", "polygon(57% 0, 100% 0, 100% 100%, 43% 100%)"];
    lados.forEach((lado, k) => {
      const tlado = k ? t1 : t0;
      const metade = el(`<div class="camada" ${PERMITE} style="clip-path:${CORTE[k]}"></div>`);
      const foto = lado.foto || null;
      if (foto) {
        const img = el(`<img alt="" src="${esc(foto)}" style="object-position:${k ? "70% 50%" : "30% 50%"}">`, metade);
        tl.fromTo(img, { scale: 1.15 }, { scale: 1.0, duration: Math.max(0.5, DUR - tlado), ease: "none" }, tlado);
        el(`<i class="escuro forte" ${PERMITE}></i>`, metade);
      } else {
        el(`<div class="bg vazio" ${PERMITE} style="left:0;top:0;width:100%;height:100%"></div>`, metade);
      }
      el(`<i class="tinta ${k ? "vermelha" : ""}" ${PERMITE}></i>`, metade);
      entra(metade, Math.max(0, tlado - 0.1), k ? "direita" : "esquerda", 0.5);
      const bloco = el(`<div class="bloco" ${PERMITE} style="${k ? "right:110px;top:150px;text-align:right" : "left:110px;top:430px"}"></div>`);
      escreve(texto(bloco, "gigante sombra-txt", "font-size:150px", 760, 240, 50), `*${limpo(lado.titulo || lado.texto)}*`, tlado + 0.1,
              { cor: k && !s.neutro ? "vermelha" : "escura", passo: 0.07 });
      (lado.itens || []).slice(0, 2).forEach((it, i) => escreve(texto(bloco, "leve", "font-size:46px;margin-top:12px", 760, 120, 26),
              limpo(it.texto), T(it.t, tlado + 0.5 + i * 0.4), { passo: 0.05 }));
    });
    entra(el(`<div class="selo vs" ${PERMITE}>VS</div>`), t1 + 0.05, "carimbo", 0.45);
    flash(t1);
    if (s.legenda) escreve(texto(el(`<div class="bloco" ${PERMITE} style="left:0;top:720px;width:1920px;text-align:center"></div>`),
                                  "serif", "font-size:50px;margin:0 auto;color:#fff", 1600, 64, 28), limpo(s.legenda), Math.min(t1 + 0.9, FIM), { passo: 0.05 });
  };

  // comparar: um lado grande no meio; o outro entra e a tela divide (amarelo contra vermelho)
  R.comparar = function () {
    fundo(s.fundo, { desfoque: 5, forte: true });
    const lados = TIPO === "comparar" ? [s.esq || {}, s.dir || {}] : [s.antes || {}, s.depois || {}];
    const t0 = T(lados[0].t, 0.3), t1 = Math.max(T(lados[1].t, DUR * 0.45), t0 + 0.8);
    const neutro = !!s.neutro;
    const colunas = lados.map((lado, k) => {
      const col = el(`<div class="embrulho" ${PERMITE} style="left:${k ? 1010 : 90}px;top:70px;width:820px"></div>`);
      const dentro = el(`<div ${PERMITE}></div>`, col);
      const foto = lado.foto || (lados.some(l => l.foto) ? null : s.fundo) || null;  // como no baralho
      const c = carta(foto, 0, 0, 820, 400, { sombra: true, kb: k ? t1 : t0, pos: lado.foto ? "50% 45%" : (k ? "75% 50%" : "25% 50%"), pai: dentro });
      c.style.position = "relative";
      const tlado = k ? t1 : t0;
      if (TIPO === "comparar") {
        const tit = texto(dentro, "gigante sombra-txt", "font-size:112px;margin-top:30px", 820, 210, 44);
        escreve(tit, `*${limpo(lado.titulo || lado.texto)}*`, tlado + 0.1, { cor: k && !neutro ? "vermelha" : "escura", passo: 0.07 });
        const its = (lado.itens || []).slice(0, 2);
        its.forEach((it, i) => escreve(texto(dentro, "leve", "font-size:46px;margin-top:12px", 820, 120, 26), limpo(it.texto), T(it.t, tlado + 0.5 + i * 0.4), { passo: 0.05 }));
      } else {
        escreve(texto(dentro, "leve", "margin-top:26px", 820, 80, 28), limpo(lado.rotulo), tlado, { passo: 0.06 });
        const v = texto(dentro, "gigante uma-linha sombra-txt " + (k ? "cor-acc2" : "cor-acc"), "font-size:170px;margin-top:8px", 820, 190, 60);
        const m = /^(\D*?)(\d[\d.]*(?:,\d+)?)(.*)$/.exec(limpo(lado.valor));
        if (m) {
          const num = parseFloat(m[2].replace(/\./g, "").replace(",", "."));
          const casas = (m[2].split(",")[1] || "").length;
          if (m[1]) el(`<span ${PERMITE}>${esc(m[1])}</span>`, v);
          const span = el(`<span ${PERMITE}>0</span>`, v);
          conta(span, num, tlado + 0.1, 0.8, casas);
          if (m[3]) el(`<span ${PERMITE} style="font-size:.5em">${esc(m[3])}</span>`, v);
        } else el(`<span ${PERMITE}>${esc(limpo(lado.valor))}</span>`, v);
        entra(v, tlado + 0.05, "soco");
      }
      entra(dentro, Math.max(0, tlado - 0.1), k ? "direita" : "esquerda", 0.5);
      return col;
    });
    // o primeiro lado começa sozinho, grande no meio; abre espaço quando o segundo chega
    tl.set(colunas[0], { x: 410, y: -10, scale: 1.12 }, 0);
    tl.to(colunas[0], { x: 0, y: 0, scale: 1, duration: 0.55, ease: "power3.inOut" }, Math.max(0, t1 - 0.45));
    linha(linhas(), "M 960 110 L 960 760", t1 + 0.05, 0.5, "rgba(255,255,255,.35)", 3);
    brilho(500, 420, 320, "rgba(255,210,63,.32)", t0);
    brilho(1420, 420, 320, neutro ? "rgba(255,210,63,.32)" : "rgba(255,77,61,.32)", t1);
    if (s.legenda) {
      const lg = texto(el(`<div class="bloco" ${PERMITE} style="left:0;top:722px;width:1920px;text-align:center"></div>`),
                       "serif", "font-size:52px;margin:0 auto;color:#fff", 1600, 70, 28);
      escreve(lg, limpo(s.legenda), Math.min(t1 + 0.9, FIM), { passo: 0.05 });
    }
    flash(t1);
  };

  // ligação: as coisas no alto, a consequência (o último item) nasce embaixo e todas se ligam a ela
  R.ligacao = function () {
    const itens = (s.itens || []).filter(it => it && (it.texto || it.data));
    if (itens.length < 2) { R.frase(); return; }
    fundo(s.fundo, { desfoque: 5, forte: true });
    const destino = itens[itens.length - 1], fontes = itens.slice(0, -1);
    const k = fontes.length, w = Math.min(520, (1700 - (k - 1) * 30) / k), h = 250;
    const x0 = (1920 - (k * w + (k - 1) * 30)) / 2;
    const svg = linhas();
    const tDest = Math.max(T(destino.t, DUR * 0.6), T(fontes[k - 1].t, 0) + 0.6);
    fontes.forEach((it, i) => {
      const x = x0 + i * (w + 30), t = T(it.t, 0.3 + i * 0.7);
      const c = carta(it.foto || null, x, 60, w, h, { sombra: true, kb: t, pos: it.foto ? "50% 45%" : "50% 50%" });
      const rot = texto(el(`<div class="bloco" ${PERMITE} style="left:24px;bottom:24px"></div>`, c), "medio sombra-txt", "font-size:46px", w - 48, 110, 22);
      escreve(rot, limpo(it.texto), t + 0.1, { passo: 0.05, jeito: "curto" });
      if (it.data) { const et = el(`<div class="etiqueta" ${PERMITE} style="left:18px;top:16px">${esc(it.data)}</div>`, c); entra(et, t + 0.2, "carimbo", 0.35); }
      entra(c, t, "sobe", 0.5);
      linha(svg, `M ${x + w / 2} ${60 + h} C ${x + w / 2} ${60 + h + 90}, 960 ${330}, 960 ${405}`, tDest - 0.15 + i * 0.08, 0.55);
    });
    // sem foto, o cartão do destino seria um retângulo vazio atrás da frase: fica só a frase (cenas 71 e 296)
    const fotoDest = destino.foto || (fontes.some(it => it.foto) ? null : s.fundo) || null;
    const cd = fotoDest
      ? carta(fotoDest, 410, 410, 1100, 360, { sombra: true, kb: tDest, pos: "50% 55%" })
      : el(`<div class="bloco" ${PERMITE} style="left:410px;top:410px;width:1100px;height:360px"></div>`);
    entra(cd, Math.max(0, tDest - 0.35), "baixo", 0.55);
    if (destino.data) { const et = el(`<div class="etiqueta" ${PERMITE} style="left:24px;top:20px;font-size:40px">${esc(destino.data)}</div>`, cd); entra(et, tDest + 0.2, "carimbo", 0.35); }
    const pino = el(`<div class="pino" ${PERMITE} style="left:938px;top:388px"></div>`);
    entra(pino, tDest + 0.3, "carimbo", 0.4);
    const fim = texto(el(`<div class="bloco" ${PERMITE} style="left:160px;top:575px;text-align:center"></div>`),
                      "gigante sombra-txt", "font-size:150px", 1600, 190, 50);
    escreve(fim, /\*/.test(destino.texto || "") ? destino.texto : `*${limpo(destino.texto)}*`, tDest, { passo: 0.04 });
    flash(tDest + 0.15);
  };

  // título: a palavra gigante sobre a foto, com o que vem em cima e embaixo dela
  R.titulo = function () {
    const tt = T(s.t_titulo, T(s.t, 0.3));
    fundo(s.fundo, { desfoque: 0, escuro: 1, de: 1.1, para: 1.28 });
    brilho(960, 470, 420, "rgba(77,163,255,.45)", Math.max(0, tt - 0.2));
    const bloco = el(`<div class="bloco" ${PERMITE} style="left:110px;top:150px;text-align:center"></div>`);
    if (s.kicker) escreve(texto(bloco, "leve", "margin:0 auto 22px", 1700, 80, 30), limpo(s.kicker), T(s.t_kicker, 0.1), { passo: 0.06 });
    const titulo = s.titulo || s.texto || "";
    const g = texto(bloco, "gigante sombra-txt", "font-size:260px;margin:0 auto", 1700, 400, 80);
    escreve(g, titulo, tt, { jeito: "soco", passo: 0.1, d: 0.5 });
    const sub = s.sub || s.proximo;
    if (sub) escreve(texto(bloco, "serif", "font-size:72px;margin:28px auto 0;color:#fff", 1600, 170, 32), limpo(sub), T(s.t_sub, tt + 1.0), { passo: 0.06 });
  };

  // ---- desenhos pelo material da cena (pedido do usuário em 2026-11-17, do vídeo dos "4 agentes": o canal de
  // história com pintura antiga e mapa, o de curiosidades com vídeo real e letra grande). Somam aos de cima: o material
  // é o protagonista, inteiro na tela, em vez de ficar escurecido atrás de um cartão. Sem foto, cada um volta à
  // receita de sempre do tipo
  const DE_NUMERO = ["numero", "porcentagem", "medidor", "proporcao"];
  // o texto principal de qualquer tipo, como a frase e o herói leem
  function conteudo() {
    const c = { kicker: s.kicker, principal: s.texto, sub: null, num: null, t: T(s.t, 0.3) };
    if (DE_NUMERO.includes(TIPO)) {
      if (TIPO === "porcentagem") c.num = { numero: Number(s.valor), casas: T(s.casas, 0), prefixo: "", sufixo: "%" };
      else if (TIPO === "proporcao") c.num = { fixo: `${s.parte} em ${s.total}` };
      else if (s.contar && typeof s.numero === "number") c.num = { numero: s.numero, casas: T(s.casas, 0), prefixo: s.prefixo || "", sufixo: s.sufixo || "" };
      else c.num = { fixo: limpo(s.valor) };
      c.principal = s.legenda || s.rotulo;
      c.sub = s.nota;
      c.t_principal = T(s.t_legenda, c.t + 0.5);
      return c;
    }
    if (TIPO === "palavra_chave") c.principal = `*${limpo(s.termo)}*`;
    else if (TIPO === "citacao") { c.principal = `“${limpo(s.texto)}”`; c.sub = s.autor; }
    else if (TIPO === "definicao") { c.kicker = s.termo; c.principal = s.definicao; }
    else if (TIPO === "manchete") { c.kicker = s.veiculo; c.principal = s.titulo; c.sub = s.sub; }
    else if (TIPO === "documento") c.principal = s.titulo;
    else if (TIPO === "fato") c.sub = s.fonte;
    c.principal = c.principal || s.titulo || s.legenda || s.termo || "";
    c.t_principal = c.t;
    return c;
  }
  function numeroEm(pai, num, t, classe, tam, w, h, min) {
    const n = texto(pai, classe, "font-size:" + tam + "px", w, h, min);
    if (num.prefixo) el(`<span ${PERMITE}>${esc(num.prefixo)}</span>`, n);
    if (num.fixo != null) el(`<span ${PERMITE}>${esc(num.fixo)}</span>`, n);
    else { const v = el(`<span ${PERMITE}>0</span>`, n); conta(v, num.numero, t + 0.05, 0.9, num.casas); }
    if (num.sufixo) el(`<span ${PERMITE} style="font-size:.45em">${esc(num.sufixo)}</span>`, n);
    return n;
  }

  // quadro: a pintura (gravura, foto de acervo) numa moldura dourada, na parede de um museu sob a luz, com a placa ao lado
  R.quadro = function () {
    if (!s.fundo) { (R[QUAL[TIPO]] || R.frase)(); return; }
    const c = conteudo();
    palco.insertBefore(el(`<div class="parede" ${PERMITE}></div>`), palco.firstChild);
    const luz = el(`<div class="luz-museu" ${PERMITE}></div>`);
    tl.fromTo(luz, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power2.out" }, 0);
    const mold = el(`<div class="moldura" ${PERMITE} style="left:120px;top:80px;width:1060px;height:660px"><div class="tela" ${PERMITE}><img alt="" src="${esc(s.fundo)}"></div></div>`);
    tl.fromTo(mold.querySelector("img"), { scale: 1.03 }, { scale: 1.16, duration: DUR, ease: "none" }, 0);
    entra(mold, 0.05, "sobe", 0.7);
    const placa = el(`<div class="placa" ${PERMITE} style="left:1250px;top:150px;width:560px"></div>`);
    const tp = Math.max(0.3, Math.min(c.t - 0.2, 0.9));
    entra(placa, tp, "direita", 0.55);
    if (c.kicker) escreve(texto(placa, "placa-kicker", "", 480, 60, 22), limpo(c.kicker), T(s.t_kicker, tp + 0.15), { passo: 0.05, jeito: "curto" });
    if (c.num) numeroEm(placa, c.num, c.t, "placa-num uma-linha", 150, 480, 170, 56);
    const fio = el(`<i class="placa-fio" ${PERMITE}></i>`, placa);
    tl.fromTo(fio, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "power3.out" }, tp + 0.2);
    if (c.principal) escreve(texto(placa, "serif placa-txt", "font-size:" + (c.num ? 50 : 62) + "px", 480, c.num ? 250 : 420, 26),
                             limpo(c.principal), c.t_principal, { passo: 0.07, jeito: "curto" });
    if (c.sub) escreve(texto(placa, "placa-sub", "", 480, 90, 22), limpo(c.sub), Math.min(c.t_principal + 0.8, FIM), { passo: 0.05, jeito: "curto" });
  };

  // mapa: o mapa inteiro na tela, andando devagar, e os lugares ditos numa legenda ao lado, cada um no segundo em que a
  // fala chega nele. Nunca um nome num ponto do mapa: os pontos não sabem onde fica cada cidade, e no teste do mapa do
  // Reino Unido "Escócia" caiu sobre a Irlanda. s._antigo (o trecho fala do passado, animation_ai.trecho_antigo):
  // sépia, uma rota decorativa em tinta vermelha (sem nome em ponto nenhum), rosa dos ventos e pergaminho. Sem ele, o
  // mapa de hoje: nítido, sem rota, a legenda e a frase em caixas escuras com a cor de destaque
  R.mapa = function () {
    if (!s.fundo) { (R[QUAL[TIPO]] || R.frase)(); return; }
    const c = conteudo();
    const ANTIGO = !!s._antigo;
    const b = el(`<div class="bg" ${PERMITE}><img alt="" class="${ANTIGO ? "sepia" : ""}" src="${esc(s.fundo)}"><i class="escuro ${ANTIGO ? "mapa" : "mapa-atual"}" ${PERMITE}></i></div>`);
    palco.insertBefore(b, palco.firstChild);
    tl.fromTo(b.querySelector("img"), { scale: 1.08, xPercent: -2 }, { scale: 1.22, xPercent: 2, duration: DUR, ease: "none" }, 0);
    const itens = (s.itens || []).filter(it => it && (it.texto || it.data)).slice(0, 4);
    const ts = itens.map((it, i) => T(it.t, 0.4 + i * 0.9));
    for (let i = 1; i < ts.length; i++) ts[i] = Math.max(ts[i], ts[i - 1] + 0.4);
    if (ANTIGO) {
      // a rota decorativa, na metade esquerda (a direita é da legenda): um trecho a cada lugar dito, ou um só
      const P = [[260, 560], [620, 330], [980, 520], [1180, 300], [1220, 600]].slice(0, Math.max(2, itens.length + 1));
      const tr = P.map((_, i) => i === 0 ? 0.3 : (ts[i - 1] != null ? ts[i - 1] : Math.max(c.t + 0.6, DUR * 0.5)));
      const svg = linhas();
      for (let i = 1; i < P.length; i++) {
        const [x0, y0] = P[i - 1], [x1, y1] = P[i];
        linha(svg, `M ${x0} ${y0} Q ${(x0 + x1) / 2} ${Math.min(y0, y1) - 110} ${x1} ${y1}`, Math.max(0, tr[i] - 0.6), 0.6, "#B3261E", 7);
      }
      P.forEach(([x, y], i) => entra(el(`<div class="pino-mapa" ${PERMITE} style="left:${x - 30}px;top:${y - 30}px"></div>`), tr[i], "carimbo", 0.4));
      const rosa = el(`<div class="rosa" ${PERMITE}><svg viewBox="-100 -100 200 200" width="190" height="190"><circle r="86" fill="none" stroke="#2A1A0C" stroke-width="3"/><circle r="70" fill="none" stroke="#2A1A0C" stroke-width="1.5"/><path d="M0 -92 L12 0 L0 92 L-12 0 Z" fill="#2A1A0C"/><path d="M-92 0 L0 12 L92 0 L0 -12 Z" fill="#7A5A30"/><path d="M0 -92 L12 0 L-12 0 Z" fill="#B3261E"/></svg></div>`);
      tl.fromTo(rosa, { rotation: -120, autoAlpha: 0, scale: 0.6 }, { rotation: 0, autoAlpha: 1, scale: 1, duration: 1.0, ease: "power3.out" }, 0.15);
    }
    // a legenda dos lugares, à direita
    itens.forEach((it, i) => {
      const rot = el(`<div class="rotulo-mapa ${ANTIGO ? "" : "atual"}" ${PERMITE} style="left:1330px;top:${(ANTIGO ? 270 : 150) + i * 128}px;width:480px"></div>`);
      escreve(texto(rot, ANTIGO ? "serif" : "medio", ANTIGO ? "font-size:46px;color:#2A1A0C" : "font-size:42px;color:#FFFFFF", 440, 90, 22),
              [it.data, it.texto].filter(Boolean).map(limpo).join(" · "), ts[i] + 0.1, { passo: 0.05, jeito: "curto" });
      entra(rot, ts[i], "direita", 0.4);
    });
    // a frase (ou o título da lista, ou o número): no alto com a legenda, embaixo sem ela
    const frase = c.num ? null : (itens.length ? s.titulo : c.principal);
    if (frase || c.num) {
      const caixa = el(`<div class="${ANTIGO ? "pergaminho" : "caixa-mapa"}" ${PERMITE} style="left:110px;top:${itens.length ? 40 : (c.num ? 540 : 600)}px"></div>`);
      if (c.num) numeroEm(caixa, c.num, c.t, ANTIGO ? "serif uma-linha cor-tinta" : "gigante uma-linha cor-acc", ANTIGO ? 120 : 150, 1100, 150, 50);
      const txt = c.num ? c.principal : frase;
      const largura = itens.length ? 1080 : 1100;
      if (txt) escreve(texto(caixa, ANTIGO ? "serif" : "medio", ANTIGO ? "font-size:54px;color:#2A1A0C" : "font-size:56px;color:#FFFFFF", largura, c.num ? 70 : 140, 26),
                       ANTIGO ? limpo(txt) : txt, itens.length ? T(s.t_titulo, 0.2) : c.t_principal, { passo: 0.06, jeito: "curto" });
      entra(caixa, Math.max(0, (itens.length ? T(s.t_titulo, 0.2) : c.t) - 0.25), "sobe", 0.5);
    }
  };

  // curiosidade: a foto (ou o vídeo) da cena na tela inteira, sem cartão, e o texto grande em caixa alta em cima, a
  // palavra em destaque em amarelo; o número, gigante. Como o canal de curiosidades do vídeo de referência
  R.curiosidade = function () {
    if (!s.fundo && !s.fundo_video) { (R[QUAL[TIPO]] || R.frase)(); return; }
    const c = conteudo();
    const b = el(`<div class="bg" ${PERMITE}></div>`);
    palco.insertBefore(b, palco.firstChild);
    const midia = s.fundo_video
      ? el(`<video muted playsinline preload="auto" src="${esc(s.fundo_video)}" data-start="0" data-duration="${DUR}"></video>`, b)
      : el(`<img alt="" src="${esc(s.fundo)}">`, b);
    tl.fromTo(midia, { scale: 1.04 }, { scale: 1.14, duration: DUR, ease: "none" }, 0);
    el(`<i class="escuro topo" ${PERMITE}></i>`, b);
    const bloco = el(`<div class="bloco" ${PERMITE} style="left:110px;top:70px;width:1700px;text-align:center"></div>`);
    if (c.kicker) escreve(texto(bloco, "gigante cor-acc contorno", "font-size:96px;margin:0 auto 18px", 1700, 110, 40), limpo(c.kicker),
                          T(s.t_kicker, 0.1), { jeito: "soco", passo: 0.08 });
    if (c.num) {
      const n = numeroEm(bloco, c.num, c.t, "gigante uma-linha cor-acc contorno", 300, 1700, 300, 90);
      n.style.margin = "0 auto";
      entra(n, c.t, "soco", 0.5);
      if (c.principal) escreve(texto(bloco, "gigante contorno", "font-size:96px;margin:14px auto 0", 1600, 230, 40), limpo(c.principal),
                               c.t_principal, { passo: 0.08, jeito: "soco", d: 0.35 });
    } else if (c.principal) {
      escreve(texto(bloco, "gigante contorno", "font-size:128px;margin:0 auto", 1700, c.kicker ? 480 : 600, 48), c.principal,
              c.t_principal, { passo: 0.09, jeito: "soco", d: 0.35, realce: "cor" });
    }
    if (c.sub) escreve(texto(bloco, "medio contorno", "font-size:54px;margin:16px auto 0", 1500, 70, 26), limpo(c.sub),
                       Math.min(c.t_principal + 1.0, FIM), { passo: 0.05 });
    flash(Math.max(0, c.t - 0.05));
  };

  // tabuleiro: o mapa-múndi numa mesa de jogo, em perspectiva, com as peças caindo NO PAÍS CERTO, rotas pontilhadas
  // que se desenham e a plaquinha de nome de cada lugar. Do vídeo de referência que o usuário trouxe em 2026-11-20.
  //
  // O mapa vem de window.MUNDO (fabrica/recursos/animation_ai/mundo.json, Natural Earth 110m, domínio público):
  // `terra` são caminhos SVG num viewBox 2000x1000 equiretangular e `lugares` é o ponto de cada país, império, cidade
  // ou oceano no MESMO viewBox. Tudo (país, peça, rótulo, rota) passa pela mesma projeção `proj`, então a peça cai
  // onde o lugar fica de verdade. Esta é a diferença para R.mapa, que só sabe pôr os nomes numa legenda ao lado.
  const TAB = { cx: 960, topo: 150, base: 944, wTopo: 1090, wBase: 1810, q: 0.55 };
  function proj(x, y) {
    const u = x / 2000, v0 = Math.max(-0.25, Math.min(1.25, y / 1000));   // fora de 0..1 é a moldura
    const v = v0 * (1 + TAB.q * v0) / (1 + TAB.q);        // as linhas se juntam ao longe
    const w = TAB.wTopo + (TAB.wBase - TAB.wTopo) * v;
    return [TAB.cx + (u - 0.5) * w, TAB.topo + (TAB.base - TAB.topo) * v];
  }
  const profundidade = y => 0.95 + 0.75 * Math.max(0, Math.min(1, y / 1000));  // peça perto é maior
  function caminhoProj(d) {
    return d.replace(/M([^MZ]+)Z/g, function (_, corpo) {
      const n = corpo.trim().split(/\s+/).map(Number);
      let fora = "";
      for (let i = 0; i + 1 < n.length; i += 2) {
        const p = proj(n[i], n[i + 1]);
        fora += (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
      }
      return fora + "Z";
    });
  }
  function svgTab(classe) {
    const v = document.createElementNS(SVGNS, "svg");
    v.setAttribute("class", classe);
    v.setAttribute("viewBox", "0 0 1920 1080");
    return v;
  }
  function noSvg(pai, tag, atributos) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k of Object.keys(atributos || {})) e.setAttribute(k, atributos[k]);
    pai.appendChild(e);
    return e;
  }
  const semAcento = v => String(v == null ? "" : v).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  function ondeFica(nome) {
    const L = (window.MUNDO || {}).lugares || {};
    const chave = String(nome == null ? "" : nome).toLowerCase().trim();
    if (L[chave]) return L[chave];
    const curto = semAcento(chave).replace(/^(the|o|a|os|as)\s+/, "");
    for (const k of Object.keys(L)) if (semAcento(k) === curto) return L[k];
    return null;
  }
  // as peças, desenhadas em SVG (nada de imagem): o peão do jogo, o peão coroado e o navio de vela
  function peca(pai, tipo, X, Y, escala, cor) {
    const fora = noSvg(pai, "g", { transform: "translate(" + X.toFixed(1) + " " + Y.toFixed(1) + ") scale(" + escala.toFixed(3) + ")",
                                   "data-layout-allow-overlap": "", "data-layout-allow-occlusion": "" });
    const g = noSvg(fora, "g", {});   // o GSAP só mexe neste: o de fora guarda o lugar no mapa
    noSvg(g, "ellipse", { cx: 0, cy: 4, rx: 34, ry: 11, fill: "rgba(0,0,0,.38)" });   // a sombra na mesa
    if (tipo === "navio") {
      noSvg(g, "path", { d: "M-40 0 L40 0 L30 -22 L-30 -22 Z", fill: "#6B3F23" });
      noSvg(g, "rect", { x: -3, y: -104, width: 6, height: 84, fill: "#6B3F23" });
      noSvg(g, "path", { d: "M-2 -100 L-36 -30 L-2 -30 Z", fill: "#F3EADA" });
      noSvg(g, "path", { d: "M2 -100 L36 -30 L2 -30 Z", fill: "#EADFCB" });
      noSvg(g, "rect", { x: 3, y: -112, width: 26, height: 15, fill: cor });
      return g;
    }
    noSvg(g, "path", { d: "M-26 0 C-26 -16 -14 -22 -11 -34 L11 -34 C14 -22 26 -16 26 0 Z", fill: cor });
    noSvg(g, "path", { d: "M-14 -34 C-14 -44 -9 -48 0 -48 C9 -48 14 -44 14 -34 Z", fill: cor });
    noSvg(g, "circle", { cx: 0, cy: -58, r: 15, fill: cor });
    noSvg(g, "path", { d: "M-26 0 C-26 -16 -14 -22 -11 -34 L-4 -34 C-7 -22 -17 -16 -17 0 Z", fill: "rgba(255,255,255,.18)" });
    if (tipo === "coroa") {
      noSvg(g, "path", { d: "M-22 -74 L-22 -96 L-11 -84 L0 -100 L11 -84 L22 -96 L22 -74 Z", fill: "var(--acc, #D9A441)" });
      noSvg(g, "rect", { x: -22, y: -74, width: 44, height: 8, fill: "var(--acc, #D9A441)" });
    }
    return g;
  }
  R.tabuleiro = function () {
    const MUNDO = window.MUNDO || {};
    const itens = (s.itens || []).filter(it => it && ondeFica(it.lugar)).slice(0, 6);
    if (!MUNDO.terra || !itens.length) { (R[QUAL[TIPO]] || R.frase)(); return; }
    palco.insertBefore(el('<div class="mesa" ' + PERMITE + '></div>'), palco.firstChild);
    const v = svgTab("tab");
    palco.appendChild(v);
    const tabuleiro = noSvg(v, "g", { "data-layout-allow-overlap": "", "data-layout-allow-occlusion": "" });
    // a moldura do jogo: uma faixa em volta do mapa, com os quadrados coloridos do tabuleiro
    const canto = (u, w) => proj(u * 2000, w * 1000);
    const fora = [canto(-0.055, -0.1), canto(1.055, -0.1), canto(1.055, 1.07), canto(-0.055, 1.07)];
    const dentro = [canto(0, 0), canto(1, 0), canto(1, 1), canto(0, 1)];
    const d = p => "M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + "Z";
    noSvg(tabuleiro, "path", { d: d(fora) + d(dentro), "fill-rule": "evenodd", fill: "var(--tab-moldura, #15283F)" });
    const CASAS = ["#C8502F", "#E7D5AC", "#2E8B82", "#D9A441"];
    for (let i = 0; i < 20; i++) {           // os quadrados de cima e de baixo, como num tabuleiro
      const u0 = -0.055 + i * 0.111, u1 = u0 + 0.105;
      if (u0 > 1.055) break;
      [[-0.1, -0.014], [1.014, 1.07]].forEach(function (w) {
        noSvg(tabuleiro, "path", { d: d([canto(u0, w[0]), canto(Math.min(u1, 1.055), w[0]), canto(Math.min(u1, 1.055), w[1]), canto(u0, w[1])]),
                                   fill: CASAS[i % CASAS.length], opacity: 0.85 });
      });
    }
    noSvg(tabuleiro, "path", { d: d(dentro), fill: "var(--tab-mar, #17565E)" });
    // os paralelos, apagados, e a terra
    for (let k = 1; k < 6; k++) {
      const pts = [];
      for (let i = 0; i <= 40; i++) pts.push(proj(i * 50, k * 1000 / 6));
      noSvg(tabuleiro, "path", { d: "M" + pts.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L"),
                                 fill: "none", stroke: "rgba(233,213,172,.13)", "stroke-width": 2 });
    }
    noSvg(tabuleiro, "path", { d: MUNDO.terra.map(caminhoProj).join(""), fill: "var(--tab-terra, #E7D5AC)",
                               stroke: "rgba(0,0,0,.10)", "stroke-width": 1.2 });
    // a câmera do tabuleiro: nunca parado (o quadro morto reprova cena parada)
    tl.fromTo(v, { scale: 1.02, yPercent: 1.2 }, { scale: 1.09, yPercent: -1.2, duration: DUR, ease: "none" }, 0);
    const marcas = svgTab("tab rotas");
    palco.appendChild(marcas);
    tl.fromTo(marcas, { scale: 1.02, yPercent: 1.2 }, { scale: 1.09, yPercent: -1.2, duration: DUR, ease: "none" }, 0);
    const rotulos = el('<div class="camada tab-rotulos" ' + PERMITE + '></div>');
    tl.fromTo(rotulos, { scale: 1.02, yPercent: 1.2 }, { scale: 1.09, yPercent: -1.2, duration: DUR, ease: "none" }, 0);
    const CORES = { acc: "var(--acc, #D9A441)", acc2: "var(--acc2, #2E8B82)", verm: "#C8502F", txt: "#EFE6D2" };
    const ocupado = [];   // duas plaquinhas perto uma da outra se afastam, para nenhuma cobrir a outra
    function lugarDaPlaca(X, Y) {
      let y = Y;
      for (let volta = 0; volta < 10; volta++) {
        if (!ocupado.some(o => Math.abs(o[0] - X) < 236 && Math.abs(o[1] - y) < 46)) break;
        y += 48;
      }
      ocupado.push([X, y]);
      return y;
    }
    itens.forEach(function (it, i) {
      const lugar = ondeFica(it.lugar), t = T(it.t, 0.6 + i * 0.9);
      const p = proj(lugar[0], lugar[1]), escala = profundidade(lugar[1]);
      const cor = CORES[it.cor] || CORES.txt;
      // a rota: pontinhos que chegam um atrás do outro, do lugar de origem até aqui
      const origem = it.de ? ondeFica(it.de) : null;
      if (origem) {
        const a = proj(origem[0], origem[1]);
        const meio = [(a[0] + p[0]) / 2, Math.min(a[1], p[1]) - Math.abs(p[0] - a[0]) * 0.18 - 40];
        const N = 22;
        for (let k = 1; k < N; k++) {
          const q = k / N, r = 1 - q;
          const X = r * r * a[0] + 2 * r * q * meio[0] + q * q * p[0];
          const Y = r * r * a[1] + 2 * r * q * meio[1] + q * q * p[1];
          const ponto = noSvg(marcas, "circle", { cx: X.toFixed(1), cy: Y.toFixed(1), r: 5,
                                                  fill: "var(--acc2, #2E8B82)",
                                                  "data-layout-allow-overlap": "", "data-layout-allow-occlusion": "" });
          const tp = Math.max(0, Math.min(t - 0.9 + k * 0.045, FIM));
          tl.fromTo(ponto, { autoAlpha: 0, scale: 0.2, transformOrigin: "50% 50%" },
                    { autoAlpha: 1, scale: 1, duration: 0.25, ease: "back.out(2)" }, tp);
        }
      }
      const g = peca(marcas, it.peca || "peao", p[0], p[1], escala, cor);
      tl.fromTo(g, { autoAlpha: 0, y: -180, scale: 0.7, transformOrigin: "50% 100%" },
                { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.5)" }, Math.min(t, FIM));
      if (it.texto) {   // a plaquinha branca com o nome, presa na peça
        const topo = lugarDaPlaca(p[0], p[1] + 12);
        const placa = el('<div class="placa-tab" ' + PERMITE + ' style="left:' + (p[0] - 120).toFixed(0) + 'px;top:' + topo.toFixed(0) + 'px;width:240px"></div>', rotulos);
        texto(placa, "placa-tab-txt", "font-size:26px", 214, 38, 15).textContent = limpo(it.texto);
        entra(placa, Math.min(t + 0.2, FIM), "curto", 0.35);
      }
    });
    // a plaquinha do trecho, no alto à esquerda, como o "THE BALTIC -> AMSTERDAM" da referência
    if (s.titulo) {
      const faixa = el('<div class="faixa-tab" ' + PERMITE + ' style="left:70px;top:46px;width:760px"></div>');
      texto(faixa, "faixa-tab-txt", "font-size:34px", 690, 52, 20).textContent = limpo(s.titulo);
      entra(faixa, 0.1, "esquerda", 0.5);
    }
  };

  // indicadores: o painel de medidores de ponteiro (o "Scoreboard" do vídeo de referência), 2 a 6 indicadores lado a
  // lado, cada um entrando na palavra dele. Com `valor2`, dois lados no mesmo painel (dois países comparados).
  // Pedido do usuário em 2026-11-20: o `medidor` de hoje é UM valor; o painel é a tela que volta o vídeo inteiro.
  function arco(pai, cx, cy, r, de, ate, cor, larg) {
    const p = (g) => [cx + r * Math.cos((180 + g) * Math.PI / 180), cy + r * Math.sin((180 + g) * Math.PI / 180)];
    const a = p(de), b = p(ate);
    return noSvg(pai, "path", { d: "M" + a[0].toFixed(1) + " " + a[1].toFixed(1) + "A" + r + " " + r + " 0 " +
                                  (ate - de > 180 ? 1 : 0) + " 1 " + b[0].toFixed(1) + " " + b[1].toFixed(1),
                                fill: "none", stroke: cor, "stroke-width": larg || 9, "stroke-linecap": "round" });
  }
  R.indicadores = function () {
    const itens = (s.itens || []).filter(it => it && (it.texto || it.rotulo)).slice(0, 6);
    if (!itens.length) { (R[QUAL[TIPO]] || R.frase)(); return; }
    fundo(s.fundo, { desfoque: 12, forte: true });
    const n = itens.length, larg = Math.min(300, Math.floor(1660 / n));
    const total = n * larg, x0 = (1920 - total) / 2;
    const alto = el(`<div class="painel-ind" ${PERMITE} style="left:${x0 - 40}px;top:250px;width:${total + 80}px"></div>`);
    if (s.titulo) {
      const tit = texto(alto, "serif", "font-size:46px", total - 40, 62, 26);
      tit.textContent = limpo(s.titulo);
    }
    if (s.rotulo) {
      const selo = el(`<div class="selo-ind" ${PERMITE}></div>`, alto);
      selo.textContent = limpo(s.rotulo);
    }
    entra(alto, 0.12, "sobe", 0.5);
    const v = svgTab("ponteiros");
    palco.appendChild(v);
    const MAX = Math.max(1, Number(s.maximo) || 10);
    itens.forEach((it, i) => {
      const t = Math.min(T(it.t, 0.6 + i * 0.6), FIM);
      const cx = x0 + i * larg + larg / 2, cy = 452;
      const cel = el(`<div class="cel-ind${it.destaque ? " forte" : ""}" ${PERMITE} style="left:${(cx - larg / 2 + 8).toFixed(0)}px;top:350px;width:${larg - 16}px"></div>`);
      entra(cel, t, "curto", 0.4);
      const g = noSvg(v, "g", { "data-layout-allow-overlap": "", "data-layout-allow-occlusion": "" });
      arco(g, cx, cy, 64, 0, 180, "rgba(240,230,210,.22)", 10);
      const fatia = Math.max(0, Math.min(1, (Number(it.valor) || 0) / MAX));
      const marca = arco(g, cx, cy, 64, 0, Math.max(1, 180 * fatia), it.destaque ? "var(--acc, #D9A441)" : "var(--acc2, #2E8B82)", 10);
      const L = Math.ceil(marca.getTotalLength()) + 2;
      marca.style.strokeDasharray = L + " " + L;
      tl.fromTo(marca, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: 0.7, ease: "power2.out" }, t + 0.12);
      for (let k = 0; k <= 8; k++) {   // os tracinhos da escala
        const ang = (180 + k * 180 / 8) * Math.PI / 180;
        noSvg(g, "line", { x1: (cx + 52 * Math.cos(ang)).toFixed(1), y1: (cy + 52 * Math.sin(ang)).toFixed(1),
                           x2: (cx + 44 * Math.cos(ang)).toFixed(1), y2: (cy + 44 * Math.sin(ang)).toFixed(1),
                           stroke: "rgba(240,230,210,.30)", "stroke-width": 3 });
      }
      const eixo = noSvg(g, "g", { transform: "translate(" + cx.toFixed(1) + " " + cy.toFixed(1) + ")" });
      const agulha = noSvg(eixo, "g", {});
      noSvg(agulha, "path", { d: "M0 0 L-60 -5 L-60 5 Z", fill: "var(--txt, #F0E6D2)" });
      noSvg(agulha, "circle", { cx: 0, cy: 0, r: 8, fill: "var(--txt, #F0E6D2)" });
      tl.fromTo(agulha, { rotation: 0, transformOrigin: "0px 0px" },
                { rotation: 180 * fatia, duration: 0.7, ease: "power2.out" }, t + 0.12);
      const rot = texto(cel, "leve", "font-size:28px;margin-top:150px;text-align:center", larg - 40, 40, 16);
      rot.textContent = limpo(it.texto || it.rotulo);
      const vals = el(`<div class="vals-ind" ${PERMITE}></div>`, cel);
      const um = texto(vals, "val-ind", "font-size:30px", Math.floor((larg - 60) / (it.valor2 == null ? 1 : 2)), 40, 16);
      conta(el(`<span ${PERMITE}>0</span>`, um), Number(it.valor) || 0, t + 0.15, 0.7, 0);
      if (it.valor2 != null) {
        const dois = texto(vals, "val-ind dois", "font-size:30px", Math.floor((larg - 60) / 2), 40, 16);
        conta(el(`<span ${PERMITE}>0</span>`, dois), Number(it.valor2) || 0, t + 0.25, 0.7, 0);
      }
    });
    if (s.nota) {
      const no = el(`<div class="nota-ind" ${PERMITE}></div>`);
      no.textContent = limpo(s.nota);
      entra(no, Math.min(DUR - 1.2, FIM), "curto", 0.4);
    }
  };

  // pilha_valor: uma ou duas pilhas de objetos que crescem com o valor (sacas, moedas, barris), com o número
  // contando em cima. Do pedido do usuário em 2026-11-20 (PilhaValor).
  R.pilha_valor = function () {
    const lados = [s.esq, s.dir].filter(l => l && (l.valor != null || l.rotulo));
    if (!lados.length) { (R[QUAL[TIPO]] || R.frase)(); return; }
    fundo(s.fundo, { desfoque: 12, forte: true });
    if (s.titulo) {
      const faixa = el(`<div class="bloco" ${PERMITE} style="left:160px;top:90px;width:1600px;text-align:center"></div>`);
      const tit = texto(faixa, "serif", "font-size:62px", 1600, 86, 30);
      tit.textContent = limpo(s.titulo);
      entra(faixa, 0.12, "curto", 0.45);
    }
    const v = svgTab("pilhas");
    palco.appendChild(v);
    const soNumero = v_ => {
      const m = /(\d[\d.]*(?:,\d+)?)/.exec(String(v_ == null ? "" : v_));
      return m ? Math.abs(parseFloat(m[1].replace(/\./g, "").replace(",", "."))) : 0;
    };
    const maior = Math.max(1, ...lados.map(l => soNumero(l.valor)));
    lados.forEach((lado, k) => {
      const cx = lados.length === 1 ? 960 : (k ? 1300 : 620);
      const t = Math.min(T(lado.t, 0.5 + k * 0.9), FIM);
      const quantos = Math.max(1, Math.round(14 * (soNumero(lado.valor) / maior)));
      const base = 760, alturaPeca = 34;
      for (let i = 0; i < quantos; i++) {
        const y = base - i * alturaPeca;
        const g = noSvg(v, "g", { transform: "translate(" + cx + " " + y + ")",
                                  "data-layout-allow-overlap": "", "data-layout-allow-occlusion": "" });
        const peca_ = noSvg(g, "g", {});
        noSvg(peca_, "ellipse", { cx: 0, cy: 14, rx: 86, ry: 13, fill: "rgba(0,0,0,.30)" });
        noSvg(peca_, "rect", { x: -82, y: -14, width: 164, height: 30, rx: 10,
                               fill: k ? "var(--acc, #D9A441)" : "var(--acc2, #2E8B82)" });
        noSvg(peca_, "rect", { x: -82, y: -14, width: 164, height: 10, rx: 5, fill: "rgba(255,255,255,.16)" });
        tl.fromTo(peca_, { autoAlpha: 0, y: -150, transformOrigin: "50% 100%" },
                  { autoAlpha: 1, y: 0, duration: 0.42, ease: "back.out(1.4)" },
                  Math.min(t + i * 0.09, FIM));
      }
      const bloco = el(`<div class="bloco" ${PERMITE} style="left:${cx - 320}px;top:${base - quantos * alturaPeca - 190}px;width:640px;text-align:center"></div>`);
      const num = texto(bloco, "gigante uma-linha sombra-txt " + (k ? "cor-acc" : "cor-acc2"), "font-size:120px", 640, 140, 50);
      const m = /^(\D*?)(\d[\d.]*(?:,\d+)?)(.*)$/.exec(limpo(lado.valor));
      if (m) {
        if (m[1]) el(`<span ${PERMITE}>${esc(m[1])}</span>`, num);
        conta(el(`<span ${PERMITE}>0</span>`, num), parseFloat(m[2].replace(/\./g, "").replace(",", ".")),
              t + 0.1, Math.max(0.6, quantos * 0.09), (m[2].split(",")[1] || "").length);
        if (m[3]) el(`<span ${PERMITE} style="font-size:.5em">${esc(m[3])}</span>`, num);
      } else el(`<span ${PERMITE}>${esc(limpo(lado.valor))}</span>`, num);
      entra(num, t, "soco", 0.45);
      if (lado.rotulo) {
        const r = texto(bloco, "leve", "font-size:44px;margin-top:10px", 640, 110, 24);
        r.textContent = limpo(lado.rotulo);
      }
    });
    if (s.legenda) {
      const le = el(`<div class="bloco" ${PERMITE} style="left:160px;top:820px;width:1600px;text-align:center"></div>`);
      const e = texto(le, "leve", "font-size:40px", 1600, 90, 22);
      e.textContent = limpo(s.legenda);
      entra(le, Math.min(DUR - 1.0, FIM), "curto", 0.4);
    }
  };

  const QUAL = {
    numero: "heroi", porcentagem: "heroi", medidor: "heroi", proporcao: "heroi",
    frase: "frase", pergunta: "frase", fato: "frase", palavra_chave: "frase", citacao: "frase", definicao: "frase",
    manchete: "frase", documento: "frase",
    lista: "baralho", destaques: "baralho", checklist: "baralho", cartoes: "baralho", pilha_cartoes: "baralho",
    ranking: "baralho", passos: "baralho",
    comparar: "comparar", antes_depois: "comparar", deslizar: "comparar",
    causa_efeito: "ligacao", linha_do_tempo: "ligacao",
    abertura: "titulo", capitulo: "titulo", revelacao: "titulo", encerramento: "titulo",
    tabuleiro: "tabuleiro", indicadores: "indicadores", pilha_valor: "pilha_valor",
  };
  camera();
  // s._layout: outro desenho do mesmo tipo (grade, faixas, telacheia; versus no comparar), escolhido pelo Python
  // para duas cenas animadas seguidas não saírem iguais
  const receita = s._layout && R[s._layout] ? s._layout : QUAL[TIPO];
  (R[receita] || R.frase)();
  // o acabamento fica por cima de tudo, de propósito: a conferência não conta como texto escondido
  el(`<div class="vinheta" ${PERMITE}></div>`, root);
  el(`<div class="faixa" ${PERMITE}></div>`, root);
  const grao = el(`<div class="grao" ${PERMITE}></div>`, root);
  tl.to(grao, { x: 180, y: 140, duration: DUR, ease: `steps(${Math.max(1, Math.round(DUR * 24))})` }, 0);

  function encaixar() {
    contadores.forEach(c => { c.e.textContent = c.final; });
    encaixes.forEach(([e, w, h, min]) => cabe(e, w, h, min));
    contadores.forEach(c => c.mostra());
  }
  encaixar();
  tl.seek(0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { encaixar(); tl.seek(tl.time()); });
  window.quadro = t => tl.seek(t);
})();
