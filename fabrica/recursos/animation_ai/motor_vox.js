/* animation-ai, tema vox v2 (fabrica/animation_ai.py): motor cinematográfico de colagem editorial retrô.
   - Câmera 3D em perspectiva com whip-pans de entrada/saída (motion blur direcional SVG #v-mblur),
     foco dinâmico (waypoints acompanhando os elementos que entram) e paralaxe em 3 planos.
   - 5 superfícies de estúdio em canvas procedural (100% função pura do tempo):
     ambar (grade âmbar + gobo de janela + poeira brilhante), milimetrado (papel amassado + vincos +
     recortes fibrosos vermelho/azul), crt (fumaça + scanlines + moldura 3D + digitação letra a letra RGB),
     madeira (tábuas escuras + holofote), jornal (meio-tom + starburst + recortes fibrosos + confete).
   - Zero CSS animations, zero Math.random/Date.now/rAF/setTimeout. Totalmente determinístico em quadro(t). */
(function () {
  const A = window.AAI, s = A.s || {}, DUR = A.dur || 6.0;
  const root = document.getElementById("root");
  const palco = document.getElementById("palco");
  const entradas = [], passos = [], impactos = [], respiracoes = [], posEncaixe = [];
  const waypoints = []; // [{t, x, y, z, rx, ry, rz}] — câmera ativa que acompanha os elementos
  const PERMITE = "data-layout-allow-overlap data-layout-allow-occlusion";

  const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const T = (v, padrao) => (typeof v === "number" && isFinite(v) ? v : padrao);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const rico = v => esc(v).replace(/\*(.+?)\*/g, '<span class="v-hl">$1</span>');
  const ricoAcc = v => esc(v).replace(/\*(.+?)\*/g, '<span class="v-hl-acc">$1</span>');
  const fmt = (v, casas) => Number(v).toLocaleString(document.documentElement.lang || "pt-BR",
    { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 });

  function ease(e, p) {
    p = lim(p);
    if (e === "linear") return p;
    if (e === "smooth") return p * p * (3 - 2 * p);
    if (e === "in") return p * p * p;
    if (e === "out") return 1 - Math.pow(1 - p, 3);
    if (e === "expo") return p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
    if (e === "back") { const c = 1.70158, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; }
    if (e === "bounce") {
      if (p < 1 / 2.75) return 7.5625 * p * p;
      if (p < 2 / 2.75) { p -= 1.5 / 2.75; return 7.5625 * p * p + 0.75; }
      if (p < 2.5 / 2.75) { p -= 2.25 / 2.75; return 7.5625 * p * p + 0.9375; }
      p -= 2.625 / 2.75; return 7.5625 * p * p + 0.984375;
    }
    return p;
  }

  function sorteio(semente) {
    let a = (semente >>> 0) || 17;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return n >>> 0; };

  const cssVar = nome => getComputedStyle(root).getPropertyValue("--" + nome).trim();
  const hexParaRgb = cor => {
    const m = /^#?([0-9a-f]{6})$/i.exec(cor || "");
    if (!m) return [239, 229, 207];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const hexa = (cor, a) => { const [r, g, b] = hexParaRgb(cor); return `rgba(${r},${g},${b},${a})`; };
  const lum = cor => {
    const cs = hexParaRgb(cor).map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * cs[0] + 0.7152 * cs[1] + 0.0722 * cs[2];
  };
  const tintaPara = cor => (lum(cor) > 0.34 ? "#161412" : "#FAF5E8");

  // 5 superfícies de estúdio
  const SUPERFICIES = [
    { nome: "ambar",       fundo: "#AD621B", painel: "#FAF7F0", painel2: "#EFE5D1", acc: "#B82018", acc2: "#E5A812", rec3: "#183354", txt: "#FAF7F0", cardTxt: "#161412", cardTxt2: "#3B362E", mut: "#524A3E", escura: true },
    { nome: "milimetrado", fundo: "#DCE0E3", painel: "#FAF9F5", painel2: "#ECEAE3", acc: "#C82222", acc2: "#16325C", rec3: "#8E1616", txt: "#15171A", cardTxt: "#15171A", cardTxt2: "#383C42", mut: "#4E535A", escura: false },
    { nome: "crt",         fundo: "#101215", painel: "#FAF5E8", painel2: "#EAE2D0", acc: "#D62828", acc2: "#F2C94C", rec3: "#1E4B7A", txt: "#FFFFFF", cardTxt: "#161412", cardTxt2: "#3B362E", mut: "#524A3E", escura: true },
    { nome: "madeira",     fundo: "#1E2023", painel: "#FAF6EC", painel2: "#EAE1CE", acc: "#C8281E", acc2: "#E5A812", rec3: "#2A586E", txt: "#F7F3EA", cardTxt: "#161412", cardTxt2: "#3B362E", mut: "#524A3E", escura: true },
    { nome: "jornal",      fundo: "#EFE5CF", painel: "#FAF5E8", painel2: "#E5D8BC", acc: "#C8281E", acc2: "#E5A812", rec3: "#1B3A5C", txt: "#161412", cardTxt: "#161412", cardTxt2: "#3B362E", mut: "#524A3E", escura: false },
  ];

  const VAR = A.variante || 0;
  const fAtual = cssVar("fundo").toUpperCase();
  const aAtual = cssVar("acc").toUpperCase();
  const a2Atual = cssVar("acc2").toUpperCase();
  const tAtual = cssVar("txt").toUpperCase();
  const ehPadrao = fAtual === "#EFE5CF" && aAtual === "#C8281E" && a2Atual === "#E5A812" && tAtual === "#161412";

  const MAPA_TIPO = {
    palavra_chave: "crt", revelacao: "crt", encerramento: "crt",
    manchete: "jornal", documento: "jornal",
    numero: "ambar", porcentagem: "ambar",
  };
  let SUP;
  if (ehPadrao) {
    const pedida = s._superficie || ((VAR % 3 === 0 && MAPA_TIPO[A.tipo]) ? MAPA_TIPO[A.tipo] : SUPERFICIES[VAR % SUPERFICIES.length].nome);
    SUP = SUPERFICIES.find(x => x.nome === pedida) || SUPERFICIES[VAR % SUPERFICIES.length];
  } else {
    const f = cssVar("fundo") || "#EFE5CF";
    const escF = lum(f) < 0.25;
    SUP = {
      nome: escF ? "madeira" : "milimetrado",
      fundo: f,
      painel: cssVar("painel") || "#FAF5E8",
      painel2: cssVar("painel2") || "#E6DAC0",
      acc: cssVar("acc") || "#C8281E",
      acc2: cssVar("acc2") || "#E5A812",
      rec3: cssVar("linha") || "#1B3A5C",
      txt: cssVar("txt") || (escF ? "#FAF5E8" : "#161412"),
      cardTxt: lum(cssVar("painel") || "#FAF5E8") < 0.3 ? "#FAF5E8" : "#161412",
      cardTxt2: lum(cssVar("painel") || "#FAF5E8") < 0.3 ? "#D8D0C2" : "#3B362E",
      mut: cssVar("mut") || "#524A3E",
      escura: escF,
    };
  }

  root.style.setProperty("--fundo", SUP.fundo);
  root.style.setProperty("--painel", SUP.painel);
  root.style.setProperty("--painel2", SUP.painel2);
  root.style.setProperty("--acc", SUP.acc);
  root.style.setProperty("--acc2", SUP.acc2);
  root.style.setProperty("--txt", SUP.txt);
  root.style.setProperty("--card-txt", SUP.cardTxt);
  root.style.setProperty("--card-txt2", SUP.cardTxt2);
  root.style.setProperty("--mut", SUP.mut);
  root.style.setProperty("--tinta", tintaPara(SUP.acc));
  root.style.setProperty("--tinta2", tintaPara(SUP.acc2));
  root.style.setProperty("--hl-bg", SUP.acc2);
  root.style.setProperty("--hl-txt", tintaPara(SUP.acc2));
  const TINTA_ACC = tintaPara(SUP.acc);
  const TINTA_ACC2 = tintaPara(SUP.acc2);

  function cria(html, pai) {
    const m = document.createElement("template");
    m.innerHTML = html.trim();
    const e = m.content.firstElementChild;
    (pai || palco).appendChild(e);
    return e;
  }

  // filtro SVG de motion blur direcional (horizontal/vertical real nos whip-pans)
  const svgFiltros = cria(`<svg ${PERMITE} style="position:absolute;width:0;height:0;overflow:hidden"><defs>`
    + `<filter id="v-mblur" x="-10%" y="-10%" width="120%" height="120%">`
    + `<feGaussianBlur id="v-mblur-g" in="SourceGraphic" stdDeviation="0 0"/></filter>`
    + `</defs></svg>`, root);
  const blurNode = svgFiltros.querySelector("#v-mblur-g");

  const fita = (tipo = "top") => `<i class="v-tape v-tape-${tipo}" ${PERMITE}></i>`;
  const tachinha = style => `<i class="v-pin" ${PERMITE} style="${style}"></i>`;

  // registra waypoint de câmera para foco dinâmico
  function foco(t, x, y, z, rx = 0, ry = 0, rz = 0) {
    waypoints.push({ t: lim(T(t, 0), 0, DUR), x, y, z, rx, ry, rz });
  }

  // entradas de papel/estúdio com foco e rotação 3D
  function entra(e, t, jeito, d, giroBase) {
    const t0 = lim(T(t, 0.18), 0, Math.max(0.1, DUR - 0.45));
    const j = jeito || "fly_b";
    const durE = d || (j === "slap" ? 0.30 : j === "drop" ? 0.56 : j === "swing3d" ? 0.58 : 0.42);
    entradas.push({ e, t: t0, jeito: j, d: durE, g: giroBase || 0 });
    if (j === "slap" || j === "drop") impactos.push(t0 + durE * 0.62);
    return e;
  }
  function respira(e, sway = 0.45, pulse = 0.008, fase = 0) {
    respiracoes.push({ e, sway, pulse, fase });
    return e;
  }
  function conta(e, valor, casas, t, d) {
    const t0 = T(t, 0.25), durC = d || 0.95;
    passos.push(tt => { e.textContent = fmt(valor * ease("out", (tt - t0) / durC), casas); });
  }
  function digita(e, textoFinal, t, d) {
    const t0 = T(t, 0.25), durD = d || 0.55;
    const cheio = String(textoFinal || "");
    e.textContent = cheio;
    // mede tamanho com o texto completo; depois digita caractere por caractere
    passos.push(tt => {
      const p = lim((tt - t0) / durD);
      if (p <= 0) { e.textContent = "\u00A0"; return; }
      const n = Math.max(1, Math.round(cheio.length * ease("out", p)));
      e.textContent = cheio.slice(0, n);
    });
  }
  function desenha(caminho, t, d) {
    const L = Math.ceil(caminho.getTotalLength ? caminho.getTotalLength() : 2000) + 2;
    caminho.style.strokeDasharray = L + " " + L;
    const t0 = T(t, 0.25), durD = d || 0.65;
    passos.push(tt => { caminho.style.strokeDashoffset = (L * (1 - ease("smooth", (tt - t0) / durD))).toFixed(2); });
  }
  function svg(html) { return cria(`<svg class="v-svg" ${PERMITE} viewBox="0 0 1920 1080">${html}</svg>`); }

  // rabisco de caneta vermelha desenhado à mão (círculo ou sublinhado)
  function rabiscoSublinhado(x, y, w, t, cor) {
    const d = `M ${x} ${y + 6} Q ${x + w * 0.32} ${y - 5} ${x + w * 0.65} ${y + 4} T ${x + w} ${y + 1}`;
    const sv = svg(`<path d="${d}" fill="none" stroke="${cor || SUP.acc}" stroke-width="8" stroke-linecap="round"/>`);
    desenha(sv.querySelector("path"), t, 0.45);
  }

  const ICONES = {
    certo: '<path d="M4 12.5l5.2 5.2L20 6.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
    errado: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
    alerta: '<path d="M12 3.2L22 20.5H2z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M12 9.5v5.2" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.6" fill="currentColor"/>',
    estrela: '<path d="M12 2.6l2.9 6.1 6.6.7-5 4.5 1.4 6.5L12 17.1l-5.9 3.3 1.4-6.5-5-4.5 6.6-.7z" fill="currentColor"/>',
    seta: '<path d="M3 12h16M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    lupa: '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    info: '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M12 10.5v6.5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="12" cy="7.2" r="1.6" fill="currentColor"/>',
  };
  const icone = (nome, px, cor) =>
    `<span class="v-icone" style="width:${px}px;height:${px}px;color:${cor || "var(--acc)"}"><svg viewBox="0 0 24 24">${ICONES[nome] || ICONES.info}</svg></span>`;

  // ------------------------------------------------------------------------------- canvas procedural de estúdio (3 planos)
  const FOTO = s.fundo || "";
  const FOTO2 = s.fundo2 || "";
  const RECORTE = s.recorte || "";
  // modo ambientação (oficina de época, cela de prisão, figura histórica):
  // deixa a cena/personagem inteiro visível em tela cheia com texto cinético + primeiro plano 2.5D por cima
  const MODO_CENA = Boolean(FOTO) && (Boolean(s._ambientacao) || (["abertura", "capitulo", "revelacao"].includes(A.tipo) && SUP.nome !== "crt"));
  if (FOTO) {
    const fc = cria(`<div class="${MODO_CENA ? "v-foto-cena" : "v-foto-fundo"}" ${PERMITE}><img alt="" src="${esc(FOTO)}"></div>`);
    if (MODO_CENA) {
      cria(`<div class="v-scrim-baixo" ${PERMITE}></div>`);
      cria(`<div class="v-scrim" ${PERMITE}></div>`);
      const imgCena = fc.querySelector("img");
      passos.push(tt => {
        const k = lim(tt / DUR);
        imgCena.style.transform = `scale(${(1.02 + 0.08 * k).toFixed(4)}) translate(${lerp(-14, 14, k).toFixed(1)}px, ${lerp(8, -8, k).toFixed(1)}px)`;
      });
    }
  }
  const cv = cria(`<canvas class="v-canvas" ${PERMITE} width="2400" height="1400"></canvas>`);
  const ctx = cv.getContext("2d");
  const CW = 2400, CH = 1400, OX = 240, OY = 160;

  function polyRasgado(x, y, w, h, seed, amp = 20) {
    const rnd = sorteio(seed);
    const pts = [];
    const nx = 18, ny = 12;
    for (let i = 0; i <= nx; i++) pts.push([x + (w * i) / nx, y + (rnd() - 0.5) * amp]);
    for (let i = 1; i <= ny; i++) pts.push([x + w + (rnd() - 0.5) * amp, y + (h * i) / ny]);
    for (let i = nx - 1; i >= 0; i--) pts.push([x + (w * i) / nx, y + h + (rnd() - 0.5) * amp]);
    for (let i = ny - 1; i >= 1; i--) pts.push([x + (rnd() - 0.5) * amp, y + (h * i) / ny]);
    return pts;
  }

  // recortes fibrosos de cartolina rasgada (com camada branca interna de fibra de papel + sombra funda!)
  const RECORTES_MILI = [
    { pts: polyRasgado(-150, -110, 680, 350, VAR * 17 + 1, 24), ptsFibra: polyRasgado(-146, -104, 686, 358, VAR * 17 + 11, 28), cor: "#7A0D12", cor2: "#58080C", rot: -0.26, vx: 18, vy: 7, px: 1.5 },
    { pts: polyRasgado(1460, 720, 720, 460, VAR * 17 + 2, 24), ptsFibra: polyRasgado(1454, 714, 726, 466, VAR * 17 + 12, 28), cor: "#0D2446", cor2: "#081730", rot: -0.22, vx: -22, vy: -8, px: 1.6 },
    { pts: polyRasgado(1580, -140, 440, 220, VAR * 17 + 3, 20), ptsFibra: polyRasgado(1575, -135, 446, 226, VAR * 17 + 13, 24), cor: "#D6C5A2", cor2: "#BFA980", rot: 0.16, vx: -12, vy: 6, px: 1.2 },
  ];
  const RECORTES_JORNAL = [
    { pts: polyRasgado(-120, -60, 620, 340, VAR * 13 + 1, 22), ptsFibra: polyRasgado(-115, -54, 626, 346, VAR * 13 + 11, 26), cor: SUP.acc2, cor2: "#C28B0A", rot: -0.12, vx: 20, vy: 8, px: 1.4 },
    { pts: polyRasgado(1500, -50, 590, 300, VAR * 13 + 2, 22), ptsFibra: polyRasgado(1495, -44, 596, 306, VAR * 13 + 12, 26), cor: SUP.acc, cor2: "#8E1610", rot: 0.09, vx: -18, vy: 9, px: 1.5 },
    { pts: polyRasgado(1460, 740, 660, 400, VAR * 13 + 3, 22), ptsFibra: polyRasgado(1454, 734, 666, 406, VAR * 13 + 13, 26), cor: SUP.rec3, cor2: "#10233A", rot: 0.10, vx: -22, vy: -9, px: 1.6 },
  ];

  // vincos de papel amassado
  const rngVin = sorteio(VAR * 43 + 9);
  const VINCOS = Array.from({ length: 18 }, () => ({
    x0: rngVin() * CW, y0: rngVin() * CH,
    ang: -0.9 + rngVin() * 1.8, len: 420 + rngVin() * 880, w: 18 + rngVin() * 48,
  }));

  // tábuas de madeira escura desgastada
  const rngMad = sorteio(VAR * 71 + 5);
  const TABUAS = Array.from({ length: 10 }, (_, i) => ({
    y: i * 142, h: 140, tom: 24 + Math.floor(rngMad() * 16),
    fibras: Array.from({ length: 16 }, () => ({ y: rngMad() * 136, amp: 2 + rngMad() * 6, a: 0.05 + rngMad() * 0.10 })),
  }));

  // poeira luminosa flutuando no feixe de luz (âmbar / madeira / crt)
  const rngPoe = sorteio(VAR * 89 + 23);
  const POEIRA = Array.from({ length: 42 }, () => ({
    x0: rngPoe() * CW, y0: rngPoe() * CH,
    vx: 14 + rngPoe() * 34, vy: -12 - rngPoe() * 26,
    r: 1.5 + rngPoe() * 3.8, fase: rngPoe() * 6.28, op: 0.20 + rngPoe() * 0.55,
  }));

  // confete de papel (jornal)
  const rngCf = sorteio(VAR * 131 + 7);
  const coresCf = [SUP.acc, SUP.acc2, SUP.rec3, SUP.painel, "#161412"];
  const CONFETE = Array.from({ length: 34 }, () => ({
    x0: rngCf() * CW, y0: rngCf() * CH,
    vx: (rngCf() - 0.5) * 32, vy: 42 + rngCf() * 78,
    w: 9 + rngCf() * 11, h: 11 + rngCf() * 13,
    r0: rngCf() * 6.28, vr: (rngCf() - 0.5) * 2.6, fase: rngCf() * 6.28,
    cor: coresCf[Math.floor(rngCf() * coresCf.length)],
  }));

  // textura de grão analógico 12 fps
  const tileG = document.createElement("canvas");
  tileG.width = tileG.height = 180;
  const gt = tileG.getContext("2d");
  const imgG = gt.createImageData(180, 180);
  const rngGr = sorteio(41);
  for (let i = 0; i < imgG.data.length; i += 4) {
    const v = rngGr() > 0.5 ? 250 : 14;
    imgG.data[i] = imgG.data[i + 1] = imgG.data[i + 2] = v;
    imgG.data[i + 3] = Math.floor(rngGr() * 28);
  }
  gt.putImageData(imgG, 0, 0);
  const padraoGrao = ctx.createPattern(tileG, "repeat");

  function desenharRecorteFibroso(r, t, camX, camY) {
    ctx.save();
    ctx.translate(OX + r.vx * t + camX * (r.px - 1), OY + r.vy * t + camY * (r.px - 1));
    ctx.rotate(r.rot + 0.015 * Math.sin(t * 1.1));
    // sombra profunda de estúdio
    ctx.fillStyle = "rgba(6, 4, 2, 0.34)";
    ctx.beginPath();
    r.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px + 16, py + 22) : ctx.moveTo(px + 16, py + 22)));
    ctx.closePath(); ctx.fill();
    // borda interna fibrosa branca do rasgo de papel
    ctx.fillStyle = "#EFEAE0";
    ctx.beginPath();
    r.ptsFibra.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath(); ctx.fill();
    // papel colorido com gradiente direcional
    const gr = ctx.createLinearGradient(0, 0, 420, 320);
    gr.addColorStop(0, r.cor);
    gr.addColorStop(1, r.cor2 || r.cor);
    ctx.fillStyle = gr;
    ctx.beginPath();
    r.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function desenharGoboJanela(t, op = 0.34) {
    ctx.save();
    const dx = lerp(-130, 170, ease("smooth", t / DUR));
    const dy = lerp(-35, 45, t / DUR);
    ctx.translate(CW * 0.54 + dx, CH * 0.44 + dy);
    ctx.rotate(-0.42 + 0.04 * (t / DUR));
    const gr = ctx.createRadialGradient(0, -60, 70, 0, 0, 1080);
    gr.addColorStop(0, `rgba(255, 228, 154, ${(op * 0.82).toFixed(3)})`);
    gr.addColorStop(0.55, `rgba(255, 198, 104, ${(op * 0.28).toFixed(3)})`);
    gr.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = gr;
    ctx.fillRect(-1500, -950, 3000, 1900);
    ctx.fillStyle = `rgba(34, 14, 2, ${(op * 0.68).toFixed(3)})`;
    ctx.fillRect(-1500, -350, 3000, 62);
    ctx.fillRect(-1500, 145, 3000, 72);
    ctx.fillRect(-165, -1100, 62, 2200);
    ctx.fillRect(435, -1100, 58, 2200);
    ctx.restore();
  }

  function desenharPoeira(t, cor) {
    for (const p of POEIRA) {
      const x = ((p.x0 + p.vx * t + 18 * Math.sin(t * 1.4 + p.fase)) % CW + CW) % CW;
      const y = ((p.y0 + p.vy * t) % CH + CH) % CH;
      const br = p.op * (0.55 + 0.45 * Math.sin(t * 3.2 + p.fase));
      ctx.fillStyle = hexa(cor, br.toFixed(3));
      ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill();
    }
  }

  let camAtualX = 0, camAtualY = 0;

  function desenharFundo(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (MODO_CENA) {
      // na ambientação de cena real/IA, o canvas só acrescenta poeira cinematográfica + grão analógico 12 fps
      ctx.clearRect(0, 0, CW, CH);
      desenharPoeira(t, "#FFE8B8");
      const k = Math.floor(t * 12);
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.translate(-(hash(k * 17) % 180), -(hash(k * 31) % 180));
      ctx.fillStyle = padraoGrao;
      ctx.fillRect(0, 0, CW + 180, CH + 180);
      ctx.restore();
      return;
    }
    if (FOTO) {
      ctx.clearRect(0, 0, CW, CH);
      ctx.globalAlpha = 0.74;
      ctx.fillStyle = SUP.fundo;
      ctx.fillRect(0, 0, CW, CH);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = SUP.fundo;
      ctx.fillRect(0, 0, CW, CH);
    }

    // deslocamento de paralaxe do fundo (0.45x mais lento que a câmera)
    const bx = -camAtualX * 0.45, by = -camAtualY * 0.45;
    ctx.save();
    ctx.translate(bx, by);

    if (SUP.nome === "ambar") {
      const g = ctx.createRadialGradient(CW * 0.60 + 60 * Math.sin(t * 0.8), CH * 0.36, 90, CW * 0.5, CH * 0.5, 1380);
      g.addColorStop(0, "rgba(250, 184, 78, 0.64)");
      g.addColorStop(0.55, "rgba(173, 98, 27, 0.14)");
      g.addColorStop(1, "rgba(42, 18, 2, 0.72)");
      ctx.fillStyle = g; ctx.fillRect(-300, -300, CW + 600, CH + 600);
      ctx.strokeStyle = "rgba(255, 234, 192, 0.15)"; ctx.lineWidth = 1.2;
      for (let x = OX % 36; x < CW; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
      for (let y = OY % 36; y < CH; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }
      desenharGoboJanela(t, 0.36);
      desenharPoeira(t, "#FFE8B8");

    } else if (SUP.nome === "milimetrado") {
      const g = ctx.createRadialGradient(CW * 0.44 + 50 * Math.sin(t * 0.7), CH * 0.38, 110, CW * 0.5, CH * 0.5, 1380);
      g.addColorStop(0, "rgba(255, 255, 255, 0.52)");
      g.addColorStop(0.62, "rgba(210, 214, 218, 0.08)");
      g.addColorStop(1, "rgba(56, 62, 70, 0.42)");
      ctx.fillStyle = g; ctx.fillRect(-300, -300, CW + 600, CH + 600);
      ctx.strokeStyle = "rgba(68, 80, 94, 0.17)"; ctx.lineWidth = 1.2;
      for (let x = OX % 34; x < CW; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
      for (let y = OY % 34; y < CH; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }
      for (const v of VINCOS) {
        ctx.save(); ctx.translate(v.x0, v.y0); ctx.rotate(v.ang);
        const vg = ctx.createLinearGradient(0, -v.w, 0, v.w);
        vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(0.47, "rgba(38,44,52,0.09)");
        vg.addColorStop(0.53, "rgba(255,255,255,0.26)"); vg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = vg; ctx.fillRect(-v.len / 2, -v.w, v.len, v.w * 2); ctx.restore();
      }
      ctx.restore(); // recortes fibrosos usam paralaxe própria de primeiro plano
      for (const r of RECORTES_MILI) desenharRecorteFibroso(r, t, camAtualX, camAtualY);
      ctx.save();

    } else if (SUP.nome === "crt") {
      const a = 2 * Math.PI * (t / DUR);
      const sm1 = ctx.createRadialGradient(CW * 0.30 + 130 * Math.cos(a), CH * 0.34 + 70 * Math.sin(a), 60, CW * 0.30, CH * 0.34, 780);
      sm1.addColorStop(0, "rgba(255, 255, 255, 0.11)"); sm1.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = sm1; ctx.fillRect(0, 0, CW, CH);
      const sm2 = ctx.createRadialGradient(CW * 0.72 - 120 * Math.sin(a), CH * 0.68, 50, CW * 0.72, CH * 0.68, 720);
      sm2.addColorStop(0, "rgba(90, 195, 255, 0.09)"); sm2.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = sm2; ctx.fillRect(0, 0, CW, CH);
      ctx.fillStyle = "rgba(255, 255, 255, 0.038)";
      for (let y = 0; y < CH; y += 5) ctx.fillRect(0, y, CW, 1.5);
      // varredura de brilho CRT
      const sy = ((t * 280) % CH);
      const sg = ctx.createLinearGradient(0, sy - 70, 0, sy + 70);
      sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(180,235,255,0.06)"); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sg; ctx.fillRect(0, sy - 70, CW, 140);
      desenharPoeira(t, "#C8EEFF");

    } else if (SUP.nome === "madeira") {
      for (const tb of TABUAS) {
        ctx.fillStyle = `rgb(${tb.tom},${tb.tom + 1},${tb.tom + 3})`;
        ctx.fillRect(0, tb.y, CW, tb.h);
        ctx.fillStyle = "rgba(0, 0, 0, 0.60)"; ctx.fillRect(0, tb.y + tb.h - 2, CW, 4);
        ctx.fillStyle = "rgba(255, 255, 255, 0.05)"; ctx.fillRect(0, tb.y, CW, 2);
        for (const fb of tb.fibras) {
          ctx.strokeStyle = `rgba(255, 246, 232, ${fb.a.toFixed(3)})`; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(0, tb.y + fb.y);
          ctx.bezierCurveTo(CW * 0.33, tb.y + fb.y + fb.amp, CW * 0.66, tb.y + fb.y - fb.amp, CW, tb.y + fb.y);
          ctx.stroke();
        }
      }
      const spot = ctx.createRadialGradient(CW * 0.5 + 80 * Math.sin(t * 0.9), CH * 0.44, 80, CW * 0.5, CH * 0.48, 1140);
      spot.addColorStop(0, "rgba(255, 238, 206, 0.19)"); spot.addColorStop(0.52, "rgba(0, 0, 0, 0.10)"); spot.addColorStop(1, "rgba(0, 0, 0, 0.68)");
      ctx.fillStyle = spot; ctx.fillRect(0, 0, CW, CH);
      desenharPoeira(t, "#F7E6C4");

    } else {
      ctx.strokeStyle = hexa("#161412", 0.06); ctx.lineWidth = 1.5;
      for (let x = OX + 120; x < CW - OX; x += 340) { ctx.beginPath(); ctx.moveTo(x, OY + 40); ctx.lineTo(x, CH - OY - 40); ctx.stroke(); }
      const passoPonto = 34, rP = 2.0 + 0.35 * Math.sin(t * 2.4);
      ctx.fillStyle = hexa("#161412", 0.085);
      for (let y = OY; y < CH - OY; y += passoPonto) {
        const off = ((y / passoPonto) | 0) % 2 ? passoPonto / 2 : 0;
        for (let x = OX + off; x < CW - OX; x += passoPonto) { ctx.beginPath(); ctx.arc(x, y, rP, 0, 6.283); ctx.fill(); }
      }
      ctx.save();
      ctx.translate(OX + 960, OY + 445);
      ctx.rotate((t * 16 * Math.PI) / 180);
      ctx.fillStyle = hexa(SUP.acc2, 0.17);
      for (let i = 0; i < 24; i++) {
        const a0 = (i * 2 * Math.PI) / 24, a1 = ((i + 0.46) * 2 * Math.PI) / 24;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060 * Math.cos(a0), 1060 * Math.sin(a0));
        ctx.lineTo(1060 * Math.cos(a1), 1060 * Math.sin(a1)); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.restore();
      for (const r of RECORTES_JORNAL) desenharRecorteFibroso(r, t, camAtualX, camAtualY);
      ctx.save();
      for (const p of CONFETE) {
        const x = ((p.x0 + p.vx * t + 16 * Math.sin(t * 1.8 + p.fase)) % CW + CW) % CW;
        const y = ((p.y0 + p.vy * t) % (CH + 40) + (CH + 40)) % (CH + 40) - 20;
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.r0 + p.vr * t);
        ctx.globalAlpha = 0.62; ctx.fillStyle = p.cor;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      }
    }
    ctx.restore();

    // grão analógico 12 fps determinístico
    const k = Math.floor(t * 12);
    ctx.save();
    ctx.globalAlpha = SUP.escura ? 0.60 : 0.74;
    ctx.translate(-(hash(k * 17) % 180), -(hash(k * 31) % 180));
    ctx.fillStyle = padraoGrao;
    ctx.fillRect(0, 0, CW + 180, CH + 180);
    ctx.restore();
  }
  passos.push(desenharFundo);

  if (A.canal) {
    root.appendChild(Object.assign(document.createElement("div"), {
      className: "v-canal", innerHTML: `<i></i>${esc(A.canal)}`
    }));
  }

  // ------------------------------------------------------------------------------- auxiliares de colagem
  const NA_PILHA = ["lista", "checklist", "destaques"].includes(A.tipo) && (s.itens || []).some(it => it.foto);
  const LARG = NA_PILHA ? 840 : 1560;

  function pilhaPolaroids(itens) {
    if (!NA_PILHA) return;
    let k = 0;
    itens.forEach(it => {
      if (!it.foto) return;
      const giros = [-4.4, 3.2, -2.2, 3.8, -2.6, 2.2];
      const dx = [0, 22, -16, 14, -10, 16][k % 6], dy = [0, -12, 16, -8, 12, -14][k % 6];
      const card = cria(`<div class="v-polaroid" ${PERMITE} style="left:${1090 + dx}px;top:${155 + dy}px;width:650px;height:575px">`
        + `<img alt="" src="${esc(it.foto)}">`
        + `<div class="v-polaroid-cap" ${PERMITE}>${esc(String(it.texto || it.titulo || "").replace(/\*/g, ""))}</div></div>`);
      entra(card, it.t, "swing3d", 0.52, giros[k % giros.length]);
      respira(card, 0.45, 0.006, k * 1.1);
      k++;
    });
  }

  function cabeca(y) {
    let fim = y;
    if (s.kicker) {
      const k = cria(`<div class="v-kick" style="position:absolute;left:150px;top:${fim}px;height:52px;display:inline-flex;align-items:center">${esc(s.kicker)}</div>`);
      entra(k, T(s.t_kicker, 0.1), "fly_l", 0.36, -1.2);
      fim += 68;
    }
    if (s.titulo) {
      if (SUP.nome === "milimetrado" && !NA_PILHA) {
        // fita vermelha desenrolando da esquerda para a direita (como no frame "he improved the design...")
        const rib = cria(`<div class="v-ribbon" style="top:${fim}px;height:86px">`
          + `<div data-fit="1660,72,30" style="width:1660px;text-align:center;white-space:nowrap">${esc(String(s.titulo).replace(/\*/g, ""))}</div></div>`);
        const tRib = T(s.t_titulo, 0.14);
        passos.push(tt => {
          const p = ease("out", (tt - tRib) / 0.62);
          rib.style.opacity = p > 0 ? 1 : 0;
          rib.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
        });
        fim += 116;
      } else {
        const box = cria(`<div class="v-card v-rasgado" style="left:150px;top:${fim}px;width:${LARG}px;height:112px;padding:0 34px;display:flex;align-items:center">`
          + `${fita("tr")}<div class="v-tit" data-fit="${LARG - 72},84,34" style="width:${LARG - 72}px;font-size:62px;white-space:nowrap">${rico(s.titulo)}</div></div>`);
        entra(box, T(s.t_titulo, 0.15), "slap", 0.34, -0.5);
        fim += 140;
      }
    }
    return fim;
  }

  // CRT 3D com balanço de perspectiva + digitação letra por letra multicolorida RGB!
  function renderCrtStack(linhas, tempos) {
    const coresCrt = ["#FFFFFF", "#3AE6FF", "#FF3B4E", "#FFE135", "#4BFF5C", "#FFFFFF"];
    const crt = cria(`<div class="v-crt" style="left:280px;top:95px;width:1360px;height:690px;padding:54px 86px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px"></div>`);
    // entrada 3D dramática da moldura CRT (como strip_crt.jpg!)
    entra(crt, 0.08, "swing3d", 0.56, 0);
    respira(crt, 0.35, 0.008, 0.2);
    foco(0.0, 0, 18, 0.96, 3, -5, -1.2);
    foco(0.65, 0, 0, 1.01, 0.8, -1.5, -0.3);
    foco(DUR * 0.72, 0, -6, 1.07, -1.2, 2.2, 0.5);
    foco(DUR, 0, -10, 1.10, -1.5, 2.8, 0.7);

    const tamBase = linhas.length <= 2 ? 128 : linhas.length <= 4 ? 94 : 72;
    linhas.forEach((txt, i) => {
      const cor = coresCrt[i % coresCrt.length];
      const limpoTxt = String(txt || "").replace(/\*/g, "");
      const ln = cria(`<div class="v-crt-txt" data-fit="1160,${Math.floor(540 / Math.max(1, linhas.length))},34" style="width:1160px;text-align:center;font-size:${tamBase}px;color:${cor}">${esc(limpoTxt)}</div>`, crt);
      const tL = tempos[i];
      entra(ln, tL, "slap", 0.24, 0);
      digita(ln, limpoTxt, tL + 0.04, Math.min(0.46, Math.max(0.22, limpoTxt.length * 0.028)));
    });
  }

  // MODO 1: Ambientação 2.5D em tela cheia — ZERO caixa de slide!
  // Texto dourado itálico ou vermelho 3D flutuando direto na cena + primeiro plano em paralaxe (grades/moldura)
  function renderAmbientacaoTexto(titulo, sub, kicker, impactoVermelho = false) {
    foco(0.0, 0, 10, 1.03, 1.2, -1.8, -0.4);
    foco(DUR, 0, -8, 1.11, -0.8, 2.0, 0.5);
    // primeiro plano 2.5D: grades metálicas desfocadas passando mais rápido na frente da lente!
    if (impactoVermelho || s._grades) {
      const fg = cria(`<svg class="v-fg-grades" ${PERMITE} viewBox="0 0 2400 1320"></svg>`, root);
      let bars = `<rect x="0" y="210" width="2400" height="24" fill="#0B0A09" opacity="0.88"/>`
        + `<rect x="0" y="980" width="2400" height="28" fill="#0B0A09" opacity="0.88"/>`;
      for (let x = 140; x < 2360; x += 260) {
        bars += `<rect x="${x}" y="0" width="28" height="1320" fill="#12100E" opacity="0.86"/>`
          + `<rect x="${x + 4}" y="0" width="6" height="1320" fill="#3B3630" opacity="0.35"/>`;
      }
      fg.innerHTML = bars;
      passos.push(tt => {
        const k = lim(tt / DUR);
        // paralaxe 1.85x mais rápida que a cena + leve aumento de escala
        fg.style.transform = `translateX(${lerp(-95, 95, ease("smooth", k)).toFixed(1)}px) scale(${(1.0 + 0.14 * k).toFixed(4)})`;
      });
    }
    // véu suave sem bordas (garante contraste WCAG AA sem cara de caixa)
    const faixa = cria(`<div ${PERMITE} style="position:absolute;left:130px;top:${impactoVermelho ? 260 : 160}px;width:1660px;padding:38px 48px;text-align:center;background:radial-gradient(ellipse at 50% 50%, rgba(10,8,6,0.72) 0%, rgba(10,8,6,0.52) 55%, rgba(10,8,6,0) 100%)"></div>`);
    if (kicker) {
      const k = cria(`<div ${PERMITE} style="display:inline-block;padding:6px 18px;margin-bottom:18px;background:${impactoVermelho ? "#B81D1D" : "#161412"};color:${impactoVermelho ? "#FFFFFF" : "#FFE066"};font:800 28px var(--f-txt);letter-spacing:3px;text-transform:uppercase">${esc(kicker)}</div>`, faixa);
      entra(k, 0.14, "drop", 0.40, -0.8);
    }
    const cls = impactoVermelho ? "v-cena-impacto" : "v-cena-tit";
    const cor = impactoVermelho ? "#FF4242" : "#FFE066";
    const tit = cria(`<div class="${cls}" ${PERMITE} data-fit="1540,280,54" style="width:1540px;margin:0 auto;font-size:${impactoVermelho ? 142 : 118}px;color:${cor}">${esc(String(titulo || "").replace(/\*/g, ""))}</div>`, faixa);
    entra(tit, T(s.t_titulo || s.t, 0.22), "slap", 0.36, 0);
    if (sub) {
      const sb = cria(`<div ${PERMITE} style="margin-top:20px;font:600 38px var(--f-txt);color:#F7F3EA;text-shadow:0 4px 16px rgba(0,0,0,0.95)" data-fit="1460,96,26">${esc(String(sub).replace(/\*/g, ""))}</div>`, faixa);
      entra(sb, T(s.t_sub, 0.85), "fly_b", 0.42, 0);
    }
    if (RECORTE) {
      const rec = cria(`<div class="v-recorte" ${PERMITE} style="left:750px;top:410px;width:420px;height:420px"><img alt="" src="${esc(RECORTE)}"></div>`);
      entra(rec, 0.45, "slap", 0.36, -6);
      respira(rec, 1.4, 0.015, 0.4);
    }
  }

  // MODO 2: Palavras flutuando em espaço 3D no escuro (como "And / the / strangest / part?" em 0:26!)
  function renderPalavras3D(texto, tIni) {
    const palavras = String(texto || "").replace(/\*/g, "").trim().split(/\s+/).filter(Boolean);
    const n = Math.max(1, palavras.length);
    const posicoes = [
      { x: 340, y: 310, z0: -320 }, { x: 1080, y: 210, z0: -480 }, { x: 760, y: 470, z0: -620 },
      { x: 420, y: 600, z0: -760 }, { x: 1180, y: 540, z0: -900 }, { x: 720, y: 260, z0: -1020 },
    ];
    foco(0.0, 0, 0, 1.0, 0, -2, -0.5);
    foco(DUR, 0, 0, 1.12, 0, 2, 0.5);
    const passoT = Math.min(0.45, (DUR - 0.9) / n);
    palavras.forEach((p, i) => {
      const pos = posicoes[i % posicoes.length];
      const wEl = cria(`<div class="v-3d-word" ${PERMITE} data-layout-allow-overflow style="left:${pos.x}px;top:${pos.y}px;font-size:${i === n - 1 ? 116 : 92}px">${esc(p)}</div>`);
      const tP = T(tIni, 0.16) + i * passoT;
      passos.push(tt => {
        const dt = tt - tP;
        if (dt < -0.25) { wEl.style.opacity = 0; wEl.style.visibility = "hidden"; return; }
        wEl.style.visibility = "visible";
        const k = lim((dt + 0.25) / (DUR * 0.58));
        const z = lerp(-420, 220, ease("smooth", k));
        const distFoco = Math.abs(z);
        const bl = lim((distFoco - 35) / 38, 0, 12);
        const op = dt < 0 ? lim((dt + 0.25) / 0.25) : (z > 150 ? lim(1 - (z - 150) / 80) : 1);
        wEl.style.opacity = op.toFixed(3);
        wEl.style.transform = `perspective(950px) translate3d(0,0,${z.toFixed(1)}px)`;
        wEl.style.filter = bl > 0.3 ? `blur(${bl.toFixed(1)}px)` : "none";
      });
    });
  }

  // MODO 3: Mesa panorâmica contínua de papel milimetrado + título editorial limpo + Polaroids soltas
  function renderMesaPanoramica(titulo, itens) {
    const n = Math.max(1, itens.length);
    const espaco = 520;
    const larguraTotal = Math.max(2100, 420 + n * espaco);
    const deslocMax = Math.max(240, larguraTotal - 1860);
    const pano = cria(`<div class="v-pano" ${PERMITE} data-layout-allow-overflow style="width:${larguraTotal}px"></div>`);
    // título editorial centralizado com traço carmesim desenhando por baixo (nunca corta na borda nem atropela os recortes)
    const head = cria(`<div class="v-pano-head" ${PERMITE}>`
      + `<div class="v-pano-title" ${PERMITE}>${rico(String(titulo || ""))}</div>`
      + `<div class="v-pano-rule" ${PERMITE}></div></div>`);
    const rule = head.querySelector(".v-pano-rule");
    passos.push(tt => {
      const kPan = ease("smooth", lim(tt / DUR));
      pano.style.transform = `translateX(${(-deslocMax * kPan).toFixed(1)}px)`;
      const kIn = ease("out", lim((tt - 0.06) / 0.55));
      head.style.opacity = kIn.toFixed(3);
      head.style.transform = `translate(${((0.5 - kPan) * 32).toFixed(1)}px, ${(18 * (1 - kIn)).toFixed(1)}px)`;
      const kRule = ease("out", lim((tt - 0.16) / 0.72));
      rule.style.transform = `scaleX(${Math.max(0.01, kRule).toFixed(3)})`;
    });
    const giros = [-3.2, 2.4, -2.0, 3.0, -1.5, 2.6];
    itens.forEach((it, i) => {
      const x = 220 + i * espaco;
      const y = 310 + (i % 2 ? 32 : 0);
      const wrap = cria(`<div class="v-pano-item" ${PERMITE} data-layout-allow-overflow style="left:${x}px;top:${y}px;width:410px"></div>`, pano);
      if (it.foto) {
        cria(`<div class="v-pano-foto" ${PERMITE}><img alt="" src="${esc(it.foto)}">`
          + `<div class="v-polaroid-cap" ${PERMITE} style="bottom:10px;font-size:24px">${esc(String(it.texto || it.titulo || "").replace(/\*/g, ""))}</div></div>`, wrap);
      } else {
        cria(`<div class="v-card v-rasgado" ${PERMITE} style="position:relative;width:410px;min-height:280px;padding:34px 28px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px">`
          + `${fita("top")}<span class="v-selo" ${PERMITE}>${i + 1}</span>`
          + `<div class="v-tit" ${PERMITE} style="font-size:34px;width:340px">${rico(it.texto || it.titulo)}</div></div>`, wrap);
      }
      entra(wrap, T(it.t, 0.25 + i * 0.65), "drop", 0.50, giros[i % giros.length]);
      respira(wrap, 0.4, 0.005, i * 0.9);
    });
  }

  // MODO 4: Mesa de madeira vista de cima + cenas/fotos entrando sem caixinha + legenda itálica embaixo (0:12-0:16!)
  function renderMesaMadeira(itens) {
    const n = Math.max(1, itens.length);
    foco(0.0, 0, 10, 1.02, 1.0, -1.5, -0.3);
    foco(DUR, 0, -10, 1.08, -0.8, 1.5, 0.3);
    const passoT = DUR / n;
    itens.forEach((it, i) => {
      const tIni = i === 0 ? 0.06 : Math.min(T(it.t, i * passoT), DUR - 0.8);
      const tFim = i === n - 1 ? DUR + 0.5 : Math.min(T((itens[i + 1] || {}).t, (i + 1) * passoT), DUR - 0.3);
      const stage = cria(`<div class="v-wood-stage" ${PERMITE}><img alt="" src="${esc(it.foto)}"></div>`);
      const cap = cria(`<div class="v-wood-cap" ${PERMITE}>${esc(String(it.texto || "").replace(/\*/g, ""))}</div>`);
      passos.push(tt => {
        const ativo = tt >= tIni && tt < tFim;
        if (!ativo) { stage.style.opacity = 0; stage.style.visibility = "hidden"; cap.style.opacity = 0; cap.style.visibility = "hidden"; return; }
        stage.style.visibility = "visible"; cap.style.visibility = "visible";
        const pIn = ease("back", (tt - tIni) / 0.36);
        const pOut = lim((tFim - tt) / 0.18);
        const op = Math.min(lim((tt - tIni) / 0.14), pOut);
        const dx = (i % 2 ? 1 : -1) * lerp(90, 0, lim(pIn, 0, 1.1));
        const sc = 1.0 + 0.04 * lim((tt - tIni) / Math.max(0.5, tFim - tIni));
        const bl = (tt - tIni < 0.24) ? (1 - (tt - tIni) / 0.24) * 8 : 0;
        stage.style.opacity = op.toFixed(3);
        stage.style.transform = `translateX(${dx.toFixed(1)}px) rotate(${(i % 2 ? 1.1 : -1.1).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        stage.style.filter = bl > 0.3 ? `blur(${bl.toFixed(1)}px)` : "none";
        cap.style.opacity = op.toFixed(3);
        cap.style.transform = `translateY(${lerp(18, 0, lim(pIn, 0, 1.05)).toFixed(1)}px)`;
      });
    });
  }

  // colagem dividida de storytelling: à esquerda a figura pública / cena histórica (recorte ou Polaroid);
  // à direita o cartão rasgado de texto/fato/citação com carimbo e fita washi
  function renderColagemDividida(opts) {
    const legendaFoto = opts.legendaFoto || s.assunto || s.autor || s.kicker || "";
    foco(0.0, 38, 10, 1.06, 1.5, -2.8, -0.7);
    foco(DUR * 0.48, -12, -4, 1.04, 0.2, 1.2, 0.3);
    foco(DUR, -26, -10, 1.07, -1.0, 2.4, 0.6);
    if (RECORTE) {
      const rec = cria(`<div class="v-recorte" ${PERMITE} style="left:110px;top:125px;width:620px;height:620px"><img alt="" src="${esc(RECORTE)}"></div>`);
      entra(rec, 0.16, "slap", 0.42, -3.5);
      respira(rec, 0.8, 0.008, 0.2);
    } else {
      const pol = cria(`<div class="v-polaroid" ${PERMITE} style="left:125px;top:145px;width:595px;height:555px">`
        + `${fita("top")}<img alt="" src="${esc(FOTO)}">`
        + `<div class="v-polaroid-cap" ${PERMITE}>${esc(String(legendaFoto).replace(/\*/g, ""))}</div></div>`);
      entra(pol, 0.14, "swing3d", 0.52, -3.2);
      respira(pol, 0.45, 0.006, 0.2);
    }
    const card = cria(`<div class="v-card v-rasgado" style="left:775px;top:135px;width:1010px;min-height:540px;padding:46px 56px;display:flex;flex-direction:column;justify-content:center;gap:22px">`
      + `${fita("tr")}${fita("tl")}`
      + (opts.badge ? `<div><span class="${opts.carimbo ? "v-stamp" : "v-kick"}" ${PERMITE} style="${opts.carimbo ? "font-size:30px;padding:5px 16px;border-width:4px" : ""}">${esc(opts.badge)}</span></div>` : "")
      + `<div class="v-tit" data-fit="890,340,36" style="width:890px;font-size:${opts.fs || 64}px;${opts.italico ? "font-style:italic;" : ""}line-height:1.18">${rico(opts.texto)}</div>`
      + (opts.rodape ? `<div style="border-top:3px solid #161412;padding-top:14px;font:700 30px var(--f-txt);color:${SUP.cardTxt2}">${esc(opts.rodape)}</div>` : "")
      + `</div>`);
    entra(card, T(opts.t, 0.32), "fly_r", 0.46, 0.9);
    respira(card, 0.28, 0.004, 1.1);
  }

  // ------------------------------------------------------------------------------- as 30 receitas cinematográficas
  const CENAS = {
    abertura() {
      if (MODO_CENA) { renderAmbientacaoTexto(s.titulo, s.sub, s.kicker, false); return; }
      const yBase = s.kicker ? 190 : 230;
      foco(0.0, 0, 16, 1.08, 2.5, -3, -0.8);
      foco(0.7, 0, 0, 1.0, 0, 0, 0);
      foco(DUR, 0, -8, 1.07, -1.5, 2.5, 0.6);
      if (s.kicker) {
        const k = cria(`<div class="v-kick" style="position:absolute;left:560px;top:${yBase - 76}px;width:800px;text-align:center">${esc(s.kicker)}</div>`);
        entra(k, 0.12, "drop", 0.46, -1.4);
      }
      const faixa = cria(`<div class="v-card v-rasgado" style="left:170px;top:${yBase}px;width:1580px;padding:44px 60px;text-align:center">`
        + `${fita("tl")}${fita("tr")}`
        + `<div class="v-tit" data-fit="1450,240,56" style="width:1450px;margin:0 auto;font-size:132px">${rico(s.titulo)}</div></div>`);
      entra(faixa, T(s.t_titulo, 0.22), "slap", 0.36, -1.0);
      respira(faixa, 0.45, 0.007, 0);
      if (s.sub) {
        const sb = cria(`<div class="v-card v-card-alt" style="left:280px;top:${yBase + 355}px;width:1360px;padding:22px 42px;text-align:center">`
          + `<div class="v-sub" data-fit="1270,96,26" style="width:1270px;margin:0 auto">${rico(s.sub)}</div></div>`);
        entra(sb, T(s.t_sub, 0.9), "fly_b", 0.44, 0.8);
      }
    },

    capitulo() {
      if (MODO_CENA) { renderAmbientacaoTexto(s.titulo, s.sub, s.kicker, false); return; }
      const y = s.sub ? 215 : 270;
      foco(0, -24, 8, 1.06, 1.5, -2.5, -0.6);
      foco(1.2, 0, 0, 1.01, 0, 0, 0);
      foco(DUR, 20, -6, 1.07, -1, 2.5, 0.5);
      if (s.kicker) {
        entra(cria(`<div class="v-kick" style="position:absolute;left:170px;top:${y - 72}px">${esc(s.kicker)}</div>`), T(s.t_kicker, 0.12), "fly_l", 0.36, -1.6);
      }
      const card = cria(`<div class="v-card v-rasgado" style="left:170px;top:${y}px;width:1580px;padding:44px 56px">`
        + `${fita("top")}<div class="v-tit" data-fit="1460,220,52" style="width:1460px;font-size:112px">${rico(s.titulo)}</div></div>`);
      entra(card, T(s.t_titulo, 0.22), "slap", 0.36, -0.8);
      respira(card, 0.38, 0.006, 0.4);
      const barra = cria(`<div ${PERMITE} style="position:absolute;left:180px;top:${y + 332}px;width:540px;height:14px;background:${SUP.acc};border:2px solid #161412;transform-origin:0 50%"></div>`);
      entra(barra, T(s.t_titulo, 0.22) + 0.28, "risca", 0.52, 0);
      if (s.sub) {
        const sb = cria(`<div class="v-card v-card-alt" style="left:170px;top:${y + 370}px;width:1420px;padding:22px 38px">`
          + `<div class="v-sub" data-fit="1340,100,26" style="width:1340px">${rico(s.sub)}</div></div>`);
        entra(sb, T(s.t_sub, 0.85), "fly_b", 0.44, 0.7);
      }
    },

    pergunta() {
      if (s._modo === "palavras3d" || (SUP.nome === "crt" && !FOTO)) {
        renderPalavras3D(s.texto, s.t);
        return;
      }
      if ((FOTO || RECORTE) && SUP.nome !== "crt") {
        renderColagemDividida({ badge: s.kicker || "PERGUNTA", texto: s.texto, t: s.t, fs: 66 });
        return;
      }
      foco(0, -18, 12, 1.05, 1.5, -2.5, -0.7);
      foco(DUR, 16, -10, 1.08, -1.5, 2.2, 0.6);
      const q = cria(`<div ${PERMITE} style="position:absolute;left:1410px;top:110px;width:360px;height:620px;opacity:.26">`
        + `<svg viewBox="0 0 24 40" width="360" height="620"><path d="M4 11a8 8 0 1 1 13 6.3c-2.6 2-4 3.3-4 6.7v2" fill="none" stroke="${SUP.acc}" stroke-width="5.5" stroke-linecap="round"/><circle cx="13" cy="35" r="3.2" fill="${SUP.acc}"/></svg></div>`);
      entra(q, 0.1, "drop", 0.56, 6);
      respira(q, 1.6, 0.015, 0.3);
      if (s.kicker) {
        entra(cria(`<div class="v-kick" style="position:absolute;left:170px;top:155px">${esc(s.kicker)}</div>`), T(s.t_kicker, 0.12), "fly_l", 0.36, -1.8);
      }
      const card = cria(`<div class="v-card v-rasgado" style="left:170px;top:245px;width:1440px;padding:48px 58px">`
        + `${fita("tl")}${fita("tr")}<div class="v-tit" data-fit="1320,380,48" style="width:1320px;font-size:94px;line-height:1.12">${rico(s.texto)}</div></div>`);
      entra(card, T(s.t, 0.22), "swing3d", 0.48, -0.8);
      respira(card, 0.4, 0.006, 0.7);
    },

    frase() {
      if (s._modo === "palavras3d") { renderPalavras3D(s.texto, s.t); return; }
      if (MODO_CENA) { renderAmbientacaoTexto(s.texto, "", s.kicker || "", Boolean(s._impacto)); return; }
      const palavras = String(s.texto || "").replace(/\*/g, "").trim().split(/\s+/).filter(Boolean);
      if ((FOTO || RECORTE) && SUP.nome !== "crt") {
        renderColagemDividida({ badge: s.kicker || "", texto: s.texto, t: s.t, fs: 64 });
        return;
      }
      if (SUP.nome === "milimetrado" && palavras.length >= 4 && palavras.length <= 8 && !FOTO) {
        // escada diagonal cinematográfica com câmera acompanhando a descida + rabisco vermelho na última palavra!
        const n = palavras.length;
        const passoY = Math.min(84, Math.floor(590 / n));
        const fs = Math.min(66, Math.floor(passoY * 0.72));
        const passoX = Math.min(115, Math.floor(680 / Math.max(1, n - 1)));
        foco(0.0, 48, 36, 1.07, 2.0, -3.0, -0.9);
        foco(DUR * 0.52, 0, 0, 1.03, 0.4, 0.5, 0.2);
        foco(DUR, -42, -30, 1.08, -1.6, 3.0, 0.9);
        const card = cria(`<div style="position:absolute;left:430px;top:165px;width:1180px;height:620px"></div>`);
        const passoT = Math.min(0.28, (DUR - 1.5) / n);
        palavras.forEach((p, i) => {
          const tP = T(s.t, 0.22) + i * passoT;
          const wEl = cria(`<div style="position:absolute;left:${i * passoX}px;top:${i * passoY}px;font-family:var(--f-tit),Georgia,serif;font-style:italic;font-weight:700;font-size:${fs}px;line-height:1;color:#15171A;white-space:nowrap">${esc(p)}</div>`, card);
          entra(wEl, tP, "pop", 0.30, 0);
          if (i === n - 1) {
            rabiscoSublinhado(430 + i * passoX - 6, 165 + i * passoY + fs + 6, Math.max(95, p.length * fs * 0.54), tP + 0.16, SUP.acc);
          }
        });
        return;
      }
      if (SUP.nome === "crt") {
        const tam = Math.max(1, Math.ceil(palavras.length / 4));
        const grupos = [];
        for (let i = 0; i < palavras.length; i += tam) grupos.push(palavras.slice(i, i + tam).join(" "));
        renderCrtStack(grupos, grupos.map((_, i) => T(s.t, 0.2) + i * 0.42));
        return;
      }
      foco(0, -16, 12, 1.06, 2, -2.5, -0.7);
      foco(DUR, 16, -12, 1.08, -1.5, 2.5, 0.6);
      const card = cria(`<div class="v-card v-rasgado" style="left:170px;top:205px;width:1580px;padding:56px 68px;text-align:center">`
        + `${fita("tl")}${fita("tr")}`
        + `<div style="width:180px;height:10px;background:${SUP.acc};margin:0 auto 28px;border:2px solid #161412"></div>`
        + `<div class="v-tit" data-fit="1440,360,48" style="width:1440px;margin:0 auto;font-size:90px;line-height:1.15">${rico(s.texto)}</div></div>`);
      entra(card, T(s.t, 0.2), "swing3d", 0.48, -0.8);
      respira(card, 0.42, 0.006, 0.2);
    },

    numero() {
      // COREOGRAFIA ASSINATURA DO VÍDEO DE REFERÊNCIA ("1780" -> sobe e dá lugar ao Polaroid com giro 3D!)
      if ((SUP.nome === "ambar" || SUP.nome === "madeira") && !s.nota) {
        const temFoto = Boolean(FOTO);
        const t0 = T(s.t, 0.16);
        const num = cria(`<div class="v-hero-ano" ${PERMITE} data-layout-allow-overflow data-fit="1520,250,90" style="position:absolute;left:200px;top:${temFoto ? 100 : 195}px;width:1520px;text-align:center;font-size:${temFoto ? 168 : 230}px;color:#FAF7F0">${esc(s.valor)}</div>`);
        if (s.contar && typeof s.numero === "number") {
          num.innerHTML = `${esc(s.prefixo || "")}<span class="v-cnt">0</span>${esc(s.sufixo || "")}`;
          conta(num.querySelector(".v-cnt"), s.numero, s.casas || 0, t0 + 0.12, 0.85);
        }
        if (temFoto) {
          // Fase 1 (0..1.15s): 1780 nasce GRANDE no centro; Fase 2 (1.15..1.75s): 1780 sobe com elegância
          // enquanto o Polaroid dispara de baixo, faz um giro/flip 3D dinâmico e pousa com sombra de janela!
          const tHandoff = Math.min(1.15, DUR * 0.28);
          const tSpin = Math.min(2.15, DUR * 0.52);
          foco(0.0, 0, 24, 1.09, 2.2, -2.5, -0.8);
          foco(tHandoff, 0, 8, 1.03, 0.6, -0.8, -0.3);
          foco(tSpin, 0, -14, 1.06, -1.2, 2.6, 0.8);
          foco(DUR, 0, -20, 1.09, -1.6, 3.2, 0.9);
          passos.push(tt => {
            const pIn = ease("back", (tt - t0) / 0.36);
            const pUp = ease("smooth", (tt - tHandoff) / 0.52);
            const op = lim((tt - t0) / 0.12);
            const dy = lerp(240, 0, pUp);
            const sc = lerp(1.32, 1.0, pUp) * lerp(1.22, 1.0, lim(pIn, 0, 1.1));
            const bl = tt - t0 < 0.25 ? (1 - (tt - t0) / 0.25) * 9 : 0;
            num.style.opacity = op.toFixed(3);
            num.style.transform = `translateY(${dy.toFixed(1)}px) scale(${sc.toFixed(4)})`;
            num.style.filter = bl > 0.3 ? `blur(${bl.toFixed(1)}px)` : "none";
          });
          impactos.push(t0 + 0.22);

          const capTxt = esc(String(s.legenda || "").replace(/\*/g, ""));
          if (FOTO2) {
            // MODO 5: Polaroid Flip 3D REAL de 2 fotos (retrato limpo da figura pública -> vira 180° para a cena!)
            const wrap = cria(`<div class="v-flip-wrap" ${PERMITE} style="left:695px;top:300px;width:530px;height:475px">`
              + `<div class="v-flip-card" ${PERMITE}>`
              + `<div class="v-flip-face" ${PERMITE}><img alt="" src="${esc(FOTO)}"><div class="v-polaroid-cap" ${PERMITE}>${capTxt}</div></div>`
              + `<div class="v-flip-face v-flip-verso" ${PERMITE}><img alt="" src="${esc(FOTO2)}"><div class="v-polaroid-cap" ${PERMITE}>${capTxt}</div></div>`
              + `</div></div>`);
            const card3d = wrap.querySelector(".v-flip-card");
            impactos.push(tHandoff + 0.38);
            passos.push(tt => {
              const pIn = ease("back", (tt - tHandoff) / 0.50);
              const pFlip = ease("smooth", (tt - tSpin) / 0.82);
              if (tt < tHandoff) { wrap.style.opacity = 0; wrap.style.visibility = "hidden"; return; }
              wrap.style.visibility = "visible";
              const op = lim((tt - tHandoff) / 0.14);
              const dy = lerp(340, 0, pIn);
              const rz = lerp(-16, -2.0, lim(pIn, 0, 1.1)) + (pFlip > 0 && pFlip < 1 ? Math.sin(pFlip * Math.PI) * 24 : 0) + 0.5 * Math.sin(tt * 1.5);
              const sc = lerp(0.78, 1.0, lim(pIn, 0, 1.12)) + (pFlip > 0 && pFlip < 1 ? Math.sin(pFlip * Math.PI) * 0.10 : 0);
              const bl = (tt - tHandoff < 0.28) ? (1 - (tt - tHandoff) / 0.28) * 10 : (pFlip > 0.20 && pFlip < 0.80 ? Math.sin(pFlip * Math.PI) * 4.0 : 0);
              wrap.style.opacity = op.toFixed(3);
              wrap.style.transform = `translateY(${dy.toFixed(1)}px) rotate(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
              wrap.style.filter = bl > 0.3 ? `blur(${bl.toFixed(1)}px)` : "none";
              card3d.style.transform = `rotateY(${(180 * pFlip).toFixed(2)}deg)`;
            });
          } else {
            const pol = cria(`<div class="v-polaroid" ${PERMITE} style="left:695px;top:300px;width:530px;height:475px">`
              + `<img alt="" src="${esc(FOTO)}">`
              + `<div class="v-polaroid-cap" ${PERMITE}>${capTxt}</div></div>`);
            impactos.push(tHandoff + 0.38);
            passos.push(tt => {
              const pIn = ease("back", (tt - tHandoff) / 0.52);
              const pSpin = ease("smooth", (tt - tSpin) / 0.85);
              if (tt < tHandoff) { pol.style.opacity = 0; pol.style.visibility = "hidden"; return; }
              pol.style.visibility = "visible";
              const op = lim((tt - tHandoff) / 0.14);
              const dy = lerp(340, 0, pIn);
              const spinZ = pSpin > 0 && pSpin < 1 ? Math.sin(pSpin * Math.PI) * 26 : 0;
              const spinY = pSpin > 0 && pSpin < 1 ? Math.sin(pSpin * Math.PI * 2) * 22 : 0;
              const rz = lerp(-16, -2.5, lim(pIn, 0, 1.1)) + spinZ + 0.6 * Math.sin(tt * 1.5);
              const sc = lerp(0.78, 1.0, lim(pIn, 0, 1.12)) + (pSpin > 0 && pSpin < 1 ? Math.sin(pSpin * Math.PI) * 0.08 : 0);
              const bl = (tt - tHandoff < 0.28) ? (1 - (tt - tHandoff) / 0.28) * 10 : (pSpin > 0.15 && pSpin < 0.85 ? Math.sin(pSpin * Math.PI) * 3.5 : 0);
              pol.style.opacity = op.toFixed(3);
              pol.style.transform = `perspective(1200px) translateY(${dy.toFixed(1)}px) rotateY(${spinY.toFixed(2)}deg) rotate(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
              pol.style.filter = bl > 0.3 ? `blur(${bl.toFixed(1)}px)` : "none";
            });
          }
        } else {
          foco(0.0, 0, 16, 1.09, 2.0, -2.5, -0.7);
          foco(DUR, 0, -14, 1.05, -1.5, 2.5, 0.7);
          entra(num, t0, "slap", 0.36, 0);
          respira(num, 0.3, 0.008, 0);
          const leg = cria(`<div class="v-card" style="left:290px;top:495px;width:1340px;padding:28px 48px;text-align:center">`
            + `${fita("top")}<div class="v-tit" data-fit="1240,140,34" style="width:1240px;margin:0 auto;font-size:56px">${rico(s.legenda)}</div></div>`);
          entra(leg, t0 + 0.38, "swing3d", 0.48, -0.8);
        }
        return;
      }
      foco(0, -14, 12, 1.06, 1.8, -2.2, -0.6);
      foco(DUR, 14, -10, 1.08, -1.2, 2.2, 0.6);
      const card = cria(`<div class="v-card v-rasgado" style="left:180px;top:145px;width:1560px;padding:48px 64px 52px;text-align:center">`
        + `${fita("top")}${tachinha("left:26px;top:24px")}${tachinha("right:26px;top:24px")}`
        + `<div class="v-num" data-fit="1420,245,84" style="width:1420px;margin:0 auto;font-size:205px;color:${SUP.acc}">${esc(s.valor)}</div>`
        + `<div style="width:320px;height:10px;background:${SUP.acc2};border:2px solid #161412;margin:20px auto 24px"></div>`
        + `<div class="v-tit" data-fit="1400,130,34" style="width:1400px;margin:0 auto;font-size:52px">${rico(s.legenda)}</div></div>`);
      const numEl = card.querySelector(".v-num");
      entra(card, T(s.t, 0.2), "swing3d", 0.46, -0.8);
      respira(card, 0.35, 0.006, 0);
      if (s.contar && typeof s.numero === "number") {
        numEl.innerHTML = `${esc(s.prefixo || "")}<span class="v-cnt">0</span>${esc(s.sufixo || "")}`;
        conta(numEl.querySelector(".v-cnt"), s.numero, s.casas || 0, T(s.t, 0.2) + 0.12, 1.0);
      }
      if (s.nota) {
        const nota = cria(`<div class="v-card v-card-alt" style="left:360px;top:675px;width:1200px;padding:18px 34px;text-align:center">`
          + `${fita("tl")}<div class="v-sub" data-fit="1130,68,24" style="width:1130px;margin:0 auto;font-size:32px">${rico(s.nota)}</div></div>`);
        entra(nota, T(s.t, 0.2) + 0.85, "fly_b", 0.44, 1.0);
      }
    },

    lista() {
      const itens = s.itens || [];
      if (s._modo === "panoramica" || (SUP.nome === "milimetrado" && itens.some(it => it.foto))) {
        renderMesaPanoramica(s.titulo, itens);
        return;
      }
      const y = cabeca(76);
      pilhaPolaroids(itens);
      const passo = Math.min(116, Math.floor((800 - y) / Math.max(1, itens.length)));
      const hRow = Math.max(72, passo - 18);
      // câmera acompanha a lista descendo e depois abre no plano final
      foco(0.0, 26, 22, 1.05, 1.6, -2.4, -0.6);
      itens.forEach((it, i) => {
        const row = cria(`<div class="v-card" style="left:150px;top:${y + i * passo}px;width:${LARG}px;height:${hRow}px;padding:0 26px;display:flex;align-items:center;gap:22px">`
          + `${i === 0 ? fita("tr") : ""}`
          + `<span class="v-selo">${i + 1}</span>`
          + `<div class="v-tit" data-fit="${LARG - 160},${hRow - 16},26" style="font-size:42px;width:${LARG - 160}px">${rico(it.texto)}</div></div>`);
        entra(row, it.t, i % 2 ? "fly_r" : "fly_l", 0.40, i % 2 ? 0.65 : -0.65);
        respira(row, 0.22, 0.003, i * 0.8);
        foco(T(it.t, 0.4 + i * 0.7) + 0.1, i % 2 ? -18 : 18, 18 - i * 16, 1.04, 0.8 - i * 0.5, i % 2 ? 1.8 : -1.8, i % 2 ? 0.4 : -0.4);
      });
      foco(DUR, 0, -8, 1.02, -0.8, 1.5, 0.3);
    },

    checklist() {
      const itens = s.itens || [];
      const y = cabeca(76);
      pilhaPolaroids(itens);
      const passo = Math.min(116, Math.floor((800 - y) / Math.max(1, itens.length)));
      const hRow = Math.max(72, passo - 18);
      foco(0.0, 24, 20, 1.05, 1.5, -2.2, -0.5);
      itens.forEach((it, i) => {
        const row = cria(`<div class="v-card" style="left:150px;top:${y + i * passo}px;width:${LARG}px;height:${hRow}px;padding:0 26px;display:flex;align-items:center;gap:22px">`
          + `<span class="v-selo" style="background:#1F7A4D;color:#FAF5E8">${icone("certo", 38, "#FAF5E8")}</span>`
          + `<div class="v-tit" data-fit="${LARG - 160},${hRow - 16},26" style="font-size:42px;width:${LARG - 160}px">${rico(it.texto)}</div></div>`);
        entra(row, it.t, "fly_l", 0.38, i % 2 ? 0.5 : -0.5);
        foco(T(it.t, 0.4 + i * 0.7), 12 - i * 6, 14 - i * 14, 1.04, 0.6 - i * 0.4, -1.2 + i * 0.8, -0.3 + i * 0.2);
      });
      foco(DUR, 0, -6, 1.02, -0.6, 1.4, 0.3);
    },

    passos() {
      const itens = s.itens || [], n = Math.max(1, itens.length);
      if (s._modo === "panoramica") { renderMesaPanoramica(s.titulo, itens); return; }
      if (s._modo === "madeira" || (SUP.nome === "madeira" && itens.length && itens.every(it => it.foto))) {
        renderMesaMadeira(itens);
        return;
      }
      const y = cabeca(84);
      const w = Math.floor((1600 - (n - 1) * 38) / n), cy = y + 205;
      // câmera panorâmica acompanhando da esquerda para a direita cada cartão que cai no mural!
      foco(0.0, 48, 12, 1.06, 1.5, -3.2, -0.8);
      if (n > 1) {
        const s_ = svg(`<path d="M ${160 + w / 2} ${cy} L ${160 + (n - 1) * (w + 38) + w / 2} ${cy}" fill="none" stroke="${SUP.acc}" stroke-width="8" stroke-dasharray="18 12" stroke-linecap="round"/>`);
        desenha(s_.querySelector("path"), T((itens[0] || {}).t, 0.25) + 0.15, 0.9);
      }
      itens.forEach((it, i) => {
        const x = 160 + i * (w + 38), dest = s.destaque === i, temFoto = Boolean(it.foto);
        const card = cria(`<div class="v-card${dest ? "" : " v-card-alt"}" style="left:${x}px;top:${y + 20}px;width:${w}px;height:430px;padding:${temFoto ? "18px 20px" : "34px 26px"};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${temFoto ? "14px" : "20px"};text-align:center${dest ? `;border-width:5px;border-color:${SUP.acc}` : ""}">`
          + `${tachinha("left:50%;top:-14px;margin-left:-14px")}`
          + (temFoto ? `<div style="width:100%;height:200px;border:3px solid #161412;overflow:hidden"><img alt="" src="${esc(it.foto)}" style="width:100%;height:100%;object-fit:cover;filter:grayscale(.35) contrast(1.12)"></div>` : `<span class="v-selo" style="background:${dest ? SUP.acc : SUP.acc2};color:${dest ? TINTA_ACC : TINTA_ACC2}">${i + 1}</span>`)
          + `<div class="v-tit" data-fit="${w - 48},${temFoto ? 150 : 210},24" style="width:${w - 48}px;font-size:${temFoto ? 34 : 38}px">${rico(it.texto)}</div></div>`);
        entra(card, it.t, dest ? "slap" : "drop", 0.50, i % 2 ? 1.8 : -1.8);
        respira(card, 0.45, 0.006, i * 0.9);
        const cxCard = x + w / 2;
        const panX = lim((960 - cxCard) * 0.08, -48, 48);
        foco(T(it.t, 0.4 + i * 0.8) + 0.25, panX, -4, dest ? 1.06 : 1.04, 0.4, -panX * 0.06, (i - 1) * 0.45);
      });
      foco(DUR, 0, -6, 1.01, -0.8, 1.2, 0.2);
    },

    comparar() {
      const esq = s.esq || {}, dir = s.dir || {};
      const neutro = Boolean(s.neutro);
      foco(0.0, 36, 8, 1.05, 1.2, -3.0, -0.7);
      foco(T(dir.t, DUR * 0.45) + 0.15, -36, -6, 1.05, -0.8, 3.0, 0.7);
      foco(DUR, 0, -6, 1.01, -0.5, 0.8, 0.2);
      const lado = (d, x, corTab, rot) => {
        const tabInk = tintaPara(corTab);
        const card = cria(`<div class="v-card" style="left:${x}px;top:115px;width:750px;height:665px;padding:0;overflow:hidden">`
          + `${fita(x < 500 ? "tl" : "tr")}`
          + `<div style="background:${corTab};color:${tabInk};padding:24px 36px;border-bottom:4px solid #161412">`
          + `<div class="v-tit" data-fit="675,78,34" style="width:675px;font-size:56px;color:${tabInk}">${esc(d.titulo)}</div></div>`
          + `<div class="v-comp-body" style="padding:28px 36px;display:flex;flex-direction:column;gap:22px"></div></div>`);
        const body = card.querySelector(".v-comp-body");
        if (d.foto) {
          cria(`<div style="width:100%;height:190px;border:3px solid #161412;overflow:hidden;margin-bottom:6px"><img alt="" src="${esc(d.foto)}" style="width:100%;height:100%;object-fit:cover;filter:grayscale(.45) contrast(1.12)"></div>`, body);
        }
        (d.itens || []).forEach(it => {
          const row = cria(`<div style="display:flex;gap:16px;align-items:flex-start"><span style="flex:none;width:16px;height:16px;margin-top:12px;background:${corTab};border:2px solid #161412"></span>`
            + `<div class="v-sub" data-fit="620,108,24" style="width:620px;font-size:36px;color:${SUP.cardTxt}">${rico(it.texto)}</div></div>`, body);
          entra(row, it.t, x < 500 ? "fly_l" : "fly_r", 0.36, 0);
        });
        entra(card, d.t, "swing3d", 0.48, rot);
        respira(card, 0.3, 0.005, x < 500 ? 0 : 1.4);
      };
      lado(esq, 140, neutro ? SUP.rec3 : SUP.acc, -1.2);
      lado(dir, 1030, neutro ? SUP.acc2 : "#1F7A4D", 1.2);
      const vs = cria(`<div ${PERMITE} style="position:absolute;left:904px;top:392px;width:112px;height:112px;border-radius:50%;background:${SUP.acc};color:${TINTA_ACC};border:4px solid #161412;box-shadow:0 20px 44px rgba(0,0,0,.44);display:flex;align-items:center;justify-content:center;font:900 44px var(--f-txt)">VS</div>`);
      entra(vs, Math.max(T(esq.t, 0.2), T(dir.t, 0.8)) + 0.15, "slap", 0.30, -8);
    },

    barras() {
      const itens = s.itens || [];
      const y = cabeca(76);
      const maximo = Math.max(1, ...itens.map(it => Number(it.valor) || 0));
      const passo = Math.min(116, Math.floor((760 - y) / Math.max(1, itens.length)));
      const hRow = Math.max(70, passo - 18);
      const coresBarra = [SUP.acc, SUP.acc2, SUP.rec3, "#1F7A4D", SUP.cardTxt2];
      foco(0, 22, 14, 1.04, 1.4, -2.0, -0.5);
      foco(DUR, -20, -10, 1.06, -1.0, 2.0, 0.5);
      itens.forEach((it, i) => {
        const v = Number(it.valor) || 0, frac = lim(v / maximo, 0.08, 1);
        const corB = s.destaque === i ? SUP.acc : coresBarra[i % coresBarra.length];
        const card = cria(`<div class="v-card" style="left:150px;top:${y + i * passo}px;width:1620px;height:${hRow}px;padding:0 28px;display:flex;align-items:center;gap:24px">`
          + `<div class="v-tit" data-fit="330,${hRow - 16},24" style="width:330px;flex:none;font-size:36px">${esc(it.rotulo)}</div>`
          + `<div style="flex:1;height:42px;background:${SUP.painel2};border:2.5px solid #161412;position:relative;overflow:hidden">`
          + `<div class="v-bar" style="position:absolute;left:0;top:0;bottom:0;width:${(frac * 100).toFixed(1)}%;background:${corB};transform-origin:0 50%"></div></div>`
          + `<div class="v-num" data-fit="230,52,26" style="width:230px;flex:none;text-align:right;font-size:40px;color:${SUP.cardTxt}">${esc(it.texto || String(it.valor))}</div></div>`);
        entra(card, it.t, "fly_l", 0.38, i % 2 ? 0.35 : -0.35);
        entra(card.querySelector(".v-bar"), T(it.t, 0.25) + 0.14, "risca", 0.65, 0);
      });
      if (s.fonte) {
        entra(cria(`<div class="v-fonte" style="position:absolute;left:150px;top:772px">Fonte: ${esc(s.fonte)}</div>`), DUR * 0.65, "fly_b", 0.38, 0);
      }
    },

    linha_do_tempo() {
      const itens = s.itens || [], n = Math.max(1, itens.length);
      const y = cabeca(76);
      const yLinha = y + 250;
      const x0 = 210, x1 = 1710;
      foco(0.0, 44, 10, 1.05, 1.2, -2.8, -0.6);
      const linha = svg(`<line x1="${x0}" y1="${yLinha}" x2="${x1}" y2="${yLinha}" stroke="${SUP.acc}" stroke-width="8" stroke-dasharray="22 12" stroke-linecap="round"/>`);
      desenha(linha.querySelector("line"), 0.22, 0.95);
      const larg = Math.min(340, Math.floor(1560 / n) - 24);
      itens.forEach((it, i) => {
        const cx = n === 1 ? 960 : x0 + (i * (x1 - x0)) / (n - 1);
        const acima = i % 2 === 0;
        const pin = cria(`<div ${PERMITE} style="position:absolute;left:${cx - 18}px;top:${yLinha - 18}px;width:36px;height:36px;border-radius:50%;background:${SUP.acc};border:4px solid #161412;box-shadow:0 8px 18px rgba(0,0,0,.38)"></div>`);
        entra(pin, it.t, "slap", 0.28, 0);
        const topCard = acima ? y + 14 : yLinha + 38;
        const leftCard = lim(cx - larg / 2, 130, 1790 - larg);
        const card = cria(`<div class="v-card" style="left:${leftCard}px;top:${topCard}px;width:${larg}px;height:196px;padding:18px 22px;display:flex;flex-direction:column;justify-content:center;gap:10px">`
          + `${fita("top")}`
          + `<div class="v-num" style="font-size:40px;color:${SUP.acc}">${esc(it.data)}</div>`
          + `<div class="v-sub" data-fit="${larg - 46},98,22" style="width:${larg - 46}px;font-size:30px;color:${SUP.cardTxt};line-height:1.2">${rico(it.texto)}</div></div>`);
        entra(card, it.t, acima ? "drop" : "fly_b", 0.46, acima ? -1.5 : 1.5);
        respira(card, 0.35, 0.005, i * 0.8);
        const panX = lim((960 - cx) * 0.07, -42, 42);
        foco(T(it.t, 0.4 + i * 0.8) + 0.15, panX, acima ? 12 : -12, 1.04, acima ? 1 : -1, -panX * 0.06, acima ? -0.4 : 0.4);
      });
      foco(DUR, 0, -4, 1.01, 0, 0.8, 0);
    },

    citacao() {
      if ((FOTO || RECORTE) && SUP.nome !== "crt") {
        renderColagemDividida({
          badge: "CITAÇÃO", texto: `“${s.texto}”`, rodape: s.autor ? `— ${s.autor}` : "",
          legendaFoto: s.autor || s.assunto || "", t: s.t, fs: 58, italico: true,
        });
        return;
      }
      foco(0, -18, 12, 1.05, 1.8, -2.5, -0.7);
      foco(DUR, 18, -10, 1.08, -1.4, 2.4, 0.6);
      const aspas = cria(`<div ${PERMITE} style="position:absolute;left:148px;top:112px;width:130px;height:105px">`
        + `<svg viewBox="0 0 120 96" width="130" height="105"><path d="M12 88V44C12 20 26 8 50 4l6 14c-14 4-20 12-20 24h18v46H12zm58 0V44c0-24 14-36 38-40l6 14c-14 4-20 12-20 24h18v46H70z" fill="${SUP.acc}"/></svg></div>`);
      entra(aspas, 0.12, "slap", 0.34, -8);
      const card = cria(`<div class="v-card v-rasgado" style="left:210px;top:175px;width:1500px;padding:62px 72px">`
        + `${fita("tr")}${fita("tl")}`
        + `<div class="v-tit" data-fit="1350,340,42" style="width:1350px;font-size:74px;font-style:italic;line-height:1.2">${rico(s.texto)}</div></div>`);
      entra(card, T(s.t, 0.22), "swing3d", 0.48, -0.8);
      respira(card, 0.35, 0.005, 0.5);
      if (s.autor) {
        const aut = cria(`<div class="v-card v-card-escuro" style="left:960px;top:655px;width:720px;padding:18px 34px;text-align:right">`
          + `<div style="font:800 32px var(--f-txt);color:#FAF5E8">— ${esc(s.autor)}</div></div>`);
        entra(aut, T(s.t, 0.22) + 0.65, "fly_r", 0.42, 1.0);
      }
    },

    definicao() {
      foco(0, -16, 12, 1.05, 1.5, -2.2, -0.6);
      foco(DUR, 16, -12, 1.07, -1.2, 2.2, 0.5);
      const alerta = Boolean(s.alerta);
      const corTopo = alerta ? SUP.acc : SUP.rec3;
      const card = cria(`<div class="v-card" style="left:165px;top:125px;width:1590px;padding:44px 58px">`
        + `${fita("tl")}${fita("tr")}`
        + `<div style="display:flex;align-items:center;gap:20px;margin-bottom:22px">`
        + `<span class="v-kick" style="background:${corTopo};color:${tintaPara(corTopo)}">${alerta ? "ALERTA" : "DEFINIÇÃO"}</span>`
        + `<div class="v-tit" data-fit="1160,92,42" style="width:1160px;font-size:78px">${esc(s.termo)}</div></div>`
        + `<div style="width:100%;height:5px;background:#161412;margin-bottom:24px"></div>`
        + `<div class="v-sub" data-fit="1460,210,30" style="width:1460px;font-size:44px;color:${SUP.cardTxt};line-height:1.28">${rico(s.definicao)}</div></div>`);
      entra(card, T(s.t, 0.2), "swing3d", 0.46, -0.6);
      const pts = s.pontos || [];
      if (pts.length) {
        const w = Math.floor((1590 - (pts.length - 1) * 28) / pts.length);
        pts.forEach((pt, i) => {
          const tag = cria(`<div class="v-card v-card-alt" style="left:${165 + i * (w + 28)}px;top:640px;width:${w}px;padding:18px 26px;text-align:center">`
            + `${tachinha("left:50%;top:-14px;margin-left:-14px")}`
            + `<div class="v-tit" data-fit="${w - 52},72,24" style="width:${w - 52}px;font-size:34px">${rico(pt.texto)}</div></div>`);
          entra(tag, pt.t, "drop", 0.46, i % 2 ? 1.2 : -1.2);
        });
      }
    },

    cartoes() {
      const itens = s.itens || [], n = Math.max(1, itens.length);
      const y = cabeca(76);
      const w = Math.floor((1600 - (n - 1) * 38) / n);
      const coresTab = [SUP.acc, SUP.acc2, SUP.rec3];
      foco(0, 38, 10, 1.05, 1.4, -2.6, -0.6);
      itens.forEach((it, i) => {
        const cTab = coresTab[i % coresTab.length], inkTab = tintaPara(cTab);
        const temFoto = Boolean(it.foto);
        const card = cria(`<div class="v-card" style="left:${160 + i * (w + 38)}px;top:${y + 12}px;width:${w}px;height:${780 - y}px;overflow:hidden;display:flex;flex-direction:column">`
          + `${fita("top")}`
          + `<div style="background:${cTab};color:${inkTab};padding:18px 26px;border-bottom:3.5px solid #161412">`
          + `<div class="v-tit" data-fit="${w - 56},64,28" style="width:${w - 56}px;font-size:44px;color:${inkTab}">${esc(it.titulo || `#${i + 1}`)}</div></div>`
          + (temFoto ? `<div style="height:210px;border-bottom:3px solid #161412;overflow:hidden"><img alt="" src="${esc(it.foto)}" style="width:100%;height:100%;object-fit:cover;filter:grayscale(.45) contrast(1.12)"></div>` : "")
          + `<div style="padding:24px;flex:1;display:flex;align-items:center"><div class="v-sub" data-fit="${w - 56},${temFoto ? 185 : 340},24" style="width:${w - 56}px;font-size:36px;color:${SUP.cardTxt};line-height:1.28">${rico(it.texto)}</div></div></div>`);
        entra(card, it.t, "swing3d", 0.50, (i - (n - 1) / 2) * 1.4);
        respira(card, 0.36, 0.005, i * 1.1);
        const panX = lim((960 - (160 + i * (w + 38) + w / 2)) * 0.07, -42, 42);
        foco(T(it.t, 0.4 + i * 0.8) + 0.15, panX, -4, 1.04, 0.4, -panX * 0.06, (i - 1) * 0.4);
      });
      foco(DUR, 0, -4, 1.01, -0.6, 1.0, 0.2);
    },

    destaques() {
      const itens = s.itens || [];
      const y = cabeca(76);
      pilhaPolaroids(itens);
      const marca = s.marca || "estrela";
      const corM = marca === "errado" ? SUP.acc : marca === "certo" ? "#1F7A4D" : marca === "alerta" ? SUP.acc2 : SUP.acc;
      const passo = Math.min(126, Math.floor((800 - y) / Math.max(1, itens.length)));
      const hRow = Math.max(72, passo - 18);
      foco(0, 20, 14, 1.05, 1.5, -2.0, -0.5);
      itens.forEach((it, i) => {
        const row = cria(`<div class="v-card" style="left:150px;top:${y + i * passo}px;width:${LARG}px;height:${hRow}px;padding:0 26px;display:flex;align-items:center;gap:22px">`
          + `<span class="v-selo" style="background:${corM};color:${tintaPara(corM)}">${icone(marca, 40, tintaPara(corM))}</span>`
          + `<div class="v-tit" data-fit="${LARG - 160},${hRow - 16},26" style="font-size:42px;width:${LARG - 160}px">${rico(it.texto)}</div></div>`);
        entra(row, it.t, "slap", 0.34, i % 2 ? 0.6 : -0.7);
      });
      foco(DUR, -14, -10, 1.05, -1.0, 1.8, 0.5);
    },

    fato() {
      if ((FOTO || RECORTE) && SUP.nome !== "crt") {
        renderColagemDividida({
          badge: s.kicker || "FATO", carimbo: true, texto: s.texto,
          rodape: s.fonte ? `Fonte: ${s.fonte}` : "", t: s.t, fs: 60,
        });
        return;
      }
      foco(0, -18, 12, 1.06, 1.8, -2.4, -0.7);
      foco(DUR, 18, -10, 1.08, -1.2, 2.4, 0.6);
      const card = cria(`<div class="v-card v-rasgado" style="left:170px;top:155px;width:1580px;padding:48px 60px">`
        + `${fita("tl")}${fita("tr")}`
        + `<div style="display:flex;align-items:center;gap:20px;margin-bottom:26px">`
        + `<span class="v-selo" style="background:${SUP.acc2};color:${TINTA_ACC2}">${icone(s.icone || "lupa", 40, TINTA_ACC2)}</span>`
        + `<span class="v-stamp" ${PERMITE} style="font-size:32px;padding:6px 18px;border-width:4px">${esc(s.kicker || "FATO")}</span></div>`
        + `<div class="v-tit" data-fit="1450,330,40" style="width:1450px;font-size:70px;line-height:1.18">${rico(s.texto)}</div></div>`);
      entra(card, T(s.t, 0.2), "swing3d", 0.46, -0.8);
      respira(card, 0.35, 0.005, 0.3);
      if (s.fonte) {
        entra(cria(`<div class="v-fonte" style="position:absolute;left:180px;top:730px">Fonte: ${esc(s.fonte)}</div>`), T(s.t, 0.2) + 0.65, "fly_b", 0.4, 0.5);
      }
    },

    porcentagem() {
      const val = lim(Number(s.valor) || 0, 0, 100);
      foco(0, 26, 12, 1.06, 1.6, -2.5, -0.6);
      foco(DUR, -20, -10, 1.07, -1.2, 2.2, 0.5);
      const card = cria(`<div class="v-card" style="left:175px;top:135px;width:1570px;height:620px;padding:44px 60px;display:flex;align-items:center;gap:64px">`
        + `${fita("tl")}${fita("tr")}`
        + `<div style="position:relative;flex:none;width:430px;height:430px;display:flex;align-items:center;justify-content:center">`
        + `<svg viewBox="0 0 220 220" width="430" height="430" style="position:absolute;left:0;top:0;transform:rotate(-90deg)">`
        + `<circle cx="110" cy="110" r="90" fill="none" stroke="${SUP.painel2}" stroke-width="24"/>`
        + `<circle id="v-anel" cx="110" cy="110" r="90" fill="none" stroke="${SUP.acc}" stroke-width="24" stroke-linecap="butt"/>`
        + `</svg><div class="v-num" style="font-size:112px;color:${SUP.acc}"><span class="v-cnt">0</span>%</div></div>`
        + `<div style="flex:1"><div class="v-kick" style="margin-bottom:24px">DADO</div>`
        + `<div class="v-tit" data-fit="940,320,38" style="width:940px;font-size:66px;line-height:1.18">${rico(s.legenda)}</div></div></div>`);
      entra(card, T(s.t, 0.2), "swing3d", 0.46, -0.7);
      const anel = card.querySelector("#v-anel");
      const C = 2 * Math.PI * 90;
      anel.style.strokeDasharray = C.toFixed(2);
      const t0 = T(s.t, 0.2) + 0.15;
      passos.push(tt => { anel.style.strokeDashoffset = (C * (1 - (val / 100) * ease("out", (tt - t0) / 1.0))).toFixed(2); });
      conta(card.querySelector(".v-cnt"), val, 0, t0, 1.0);
    },

    antes_depois() {
      const ant = s.antes || {}, dep = s.depois || {};
      const tAnt = T(ant.t, 0.2), tDep = T(dep.t, Math.max(0.75, DUR * 0.42));
      foco(0, 34, 8, 1.05, 1.2, -2.6, -0.6);
      foco(tDep + 0.15, -34, -8, 1.07, -1.0, 2.6, 0.6);
      foco(DUR, 0, -4, 1.02, -0.4, 0.8, 0.2);

      // Tenta extrair magnitude numérica para barra proporcional animada (qualquer assunto: %, $, x, anos)
      const numVal = v => {
        const m = String(v || "").replace(/\./g, "").replace(",", ".").match(/-?\d+(?:\.\d+)?/);
        return m ? Math.abs(parseFloat(m[0])) : null;
      };
      const nA = numVal(ant.valor), nD = numVal(dep.valor);
      const maxN = (nA != null && nD != null && Math.max(nA, nD) > 0) ? Math.max(nA, nD) : null;
      const pctA = maxN ? lim((nA / maxN) * 100, 18, 100) : 72;
      const pctD = maxN ? lim((nD / maxN) * 100, 18, 100) : 100;

      const box = (d, x, cor, rot, rotuloPadrao, pct, dirSep) => {
        const ink = tintaPara(cor);
        const c = cria(`<div class="v-card" style="left:${x}px;top:170px;width:680px;height:460px;overflow:hidden;text-align:center">`
          + `${fita(x < 500 ? "tl" : "tr")}`
          + `<div style="background:${cor};color:${ink};padding:20px;border-bottom:4px solid #161412;font:900 38px var(--f-txt);text-transform:uppercase;letter-spacing:2px">${esc(d.rotulo || rotuloPadrao)}</div>`
          + `<div style="height:356px;display:flex;align-items:center;justify-content:center;padding:24px">`
          + `<div class="v-num" data-fit="620,210,56" style="width:620px;font-size:132px;color:${x > 500 ? SUP.acc : SUP.cardTxt}">${esc(d.valor)}</div></div>`
          + `<div class="v-duelo-barra" ${PERMITE}><div class="v-duelo-barra-fill" style="background:${cor}"></div></div></div>`);
        entra(c, d.t, x < 500 ? "fly_l" : "slap", 0.44, rot);
        respira(c, 0.35, 0.006, x < 500 ? 0 : 1.2);
        const fill = c.querySelector(".v-duelo-barra-fill");
        const tBar = T(d.t, x < 500 ? tAnt : tDep) + 0.2;
        passos.push(tt => {
          const pB = ease("expo", (tt - tBar) / 0.75);
          fill.style.width = `${(pct * pB).toFixed(1)}%`;
          // Afastamento físico sutil após ambos entrarem (reforça visualmente contraste/gap)
          const pSep = ease("smooth", (tt - (tDep + 0.45)) / 0.9);
          c.style.marginLeft = `${(dirSep * 22 * pSep).toFixed(1)}px`;
        });
      };
      box(ant, 150, SUP.rec3, -1.6, "Antes", pctA, -1);
      const seta = cria(`<div ${PERMITE} style="position:absolute;left:885px;top:350px;width:150px;height:110px;background:${SUP.acc2};border:4px solid #161412;box-shadow:0 16px 36px rgba(0,0,0,.36);display:flex;align-items:center;justify-content:center">${icone("seta", 72, TINTA_ACC2)}</div>`);
      entra(seta, Math.max(tAnt, tDep) - 0.1, "slap", 0.30, -3);
      box(dep, 1090, SUP.acc, 1.5, "Depois", pctD, 1);
      if (s.legenda) {
        const lg = cria(`<div class="v-card v-card-alt" style="left:260px;top:675px;width:1400px;padding:20px 36px;text-align:center">`
          + `<div class="v-sub" data-fit="1320,66,26" style="width:1320px;margin:0 auto;color:${SUP.cardTxt}">${rico(s.legenda)}</div></div>`);
        entra(lg, tDep + 0.4, "fly_b", 0.44, 0);
      }
    },

    ranking() {
      const itens = s.itens || [];
      const y = cabeca(76);
      const passo = Math.min(116, Math.floor((800 - y) / Math.max(1, itens.length)));
      const hRow = Math.max(72, passo - 18);
      foco(0, 22, 16, 1.05, 1.5, -2.2, -0.5);
      foco(DUR, -16, -12, 1.05, -1.0, 2.0, 0.4);
      itens.forEach((it, i) => {
        const dest = s.destaque === i || (s.destaque == null && i === 0);
        const row = cria(`<div class="v-card${dest ? "" : " v-card-alt"}" style="left:160px;top:${y + i * passo}px;width:1600px;height:${hRow}px;padding:0 28px;display:flex;align-items:center;gap:24px${dest ? `;border-width:5px;border-color:${SUP.acc}` : ""}">`
          + `<span class="v-selo" style="background:${dest ? SUP.acc : SUP.rec3};color:${tintaPara(dest ? SUP.acc : SUP.rec3)}">${i + 1}º</span>`
          + `<div class="v-tit" data-fit="1260,${hRow - 16},26" style="font-size:${dest ? 46 : 40}px;width:1260px">${rico(it.texto)}</div>`
          + (dest ? `<span class="v-kick" style="margin-left:auto;font-size:24px">DESTAQUE</span>` : "") + `</div>`);
        entra(row, it.t, dest ? "slap" : "fly_l", 0.38, dest ? -0.6 : 0.4);
      });
    },

    causa_efeito() {
      const itens = s.itens || [], n = Math.max(1, itens.length);
      const y = cabeca(84);
      const w = Math.floor((1620 - (n - 1) * 56) / n), cy = y + 205;
      foco(0, 46, 10, 1.05, 1.4, -3.0, -0.7);
      for (let i = 0; i < n - 1; i++) {
        const xA = 150 + i * (w + 56) + w, xB = xA + 56;
        const sv = svg(`<line x1="${xA}" y1="${cy}" x2="${xB}" y2="${cy}" stroke="${SUP.acc}" stroke-width="7" stroke-linecap="round"/>`
          + `<polygon points="${xB - 14},${cy - 12} ${xB + 2},${cy} ${xB - 14},${cy + 12}" fill="${SUP.acc}"/>`);
        desenha(sv.querySelector("line"), T((itens[i + 1] || {}).t, 0.5 + i * 0.6) - 0.15, 0.35);
      }
      itens.forEach((it, i) => {
        const ultimo = i === n - 1;
        const card = cria(`<div class="v-card${ultimo ? "" : " v-card-alt"}" style="left:${150 + i * (w + 56)}px;top:${y + 20}px;width:${w}px;height:380px;padding:30px 26px;display:flex;flex-direction:column;justify-content:center;gap:18px;text-align:center${ultimo ? `;border-width:5px;border-color:${SUP.acc}` : ""}">`
          + `${tachinha("left:50%;top:-14px;margin-left:-14px")}`
          + `<span class="v-kick" style="align-self:center;font-size:24px;background:${ultimo ? SUP.acc : SUP.acc2};color:${ultimo ? TINTA_ACC : TINTA_ACC2}">${ultimo ? "RESULTADO" : `CAUSA ${i + 1}`}</span>`
          + `<div class="v-tit" data-fit="${w - 54},220,24" style="width:${w - 54}px;font-size:38px">${rico(it.texto)}</div></div>`);
        entra(card, it.t, ultimo ? "slap" : "drop", 0.46, i % 2 ? 1.5 : -1.5);
        const panX = lim((960 - (150 + i * (w + 56) + w / 2)) * 0.08, -46, 46);
        foco(T(it.t, 0.4 + i * 0.8) + 0.15, panX, -4, ultimo ? 1.07 : 1.04, 0.3, -panX * 0.06, (i - 1) * 0.4);
      });
      foco(DUR, 0, -6, 1.02, -0.6, 1.0, 0.2);
    },

    proporcao() {
      const total = lim(Math.round(Number(s.total) || 10), 2, 100);
      const parte = lim(Math.round(Number(s.parte) || 1), 0, total);
      const cols = total <= 10 ? total : total <= 25 ? 5 : 10;
      const rows = Math.ceil(total / cols);
      const tam = Math.min(72, Math.floor(420 / Math.max(rows, 1)) - 10, Math.floor(820 / cols) - 10);
      foco(0, 24, 10, 1.06, 1.5, -2.4, -0.5);
      foco(DUR, -20, -10, 1.07, -1.2, 2.2, 0.5);
      const card = cria(`<div class="v-card" style="left:165px;top:125px;width:1590px;height:630px;padding:44px 56px;display:flex;align-items:center;gap:56px">`
        + `${fita("tl")}${fita("tr")}`
        + `<div class="v-grid" style="flex:none;display:grid;grid-template-columns:repeat(${cols},${tam}px);gap:12px"></div>`
        + `<div style="flex:1"><div class="v-num" data-fit="640,150,60" style="width:640px;font-size:126px;color:${SUP.acc}">${esc(s.rotulo || `${parte} em ${total}`)}</div>`
        + `<div style="width:220px;height:8px;background:${SUP.acc2};border:2px solid #161412;margin:18px 0 22px"></div>`
        + `<div class="v-tit" data-fit="640,260,34" style="width:640px;font-size:50px;line-height:1.2">${rico(s.legenda)}</div></div></div>`);
      const grid = card.querySelector(".v-grid");
      for (let i = 0; i < total; i++) {
        const ativo = i < parte;
        const bola = cria(`<div style="width:${tam}px;height:${tam}px;border-radius:50%;background:${ativo ? SUP.acc : SUP.painel2};border:3px solid #161412;box-shadow:2px 4px 8px rgba(0,0,0,.22)"></div>`, grid);
        entra(bola, T(s.t, 0.2) + (i / total) * 0.9, ativo ? "slap" : "pop", 0.24, 0);
      }
      entra(card, 0.12, "swing3d", 0.46, -0.6);
    },

    documento() {
      foco(0, -14, 18, 1.06, 1.8, -2.0, -0.6);
      foco(DUR * 0.65, 14, -18, 1.11, -1.4, 2.2, 0.5);
      foco(DUR, 0, -10, 1.05, -0.8, 1.4, 0.3);
      const card = cria(`<div class="v-card" style="left:240px;top:105px;width:1440px;min-height:660px;padding:46px 64px">`
        + `${fita("tl")}${fita("tr")}`
        + `<div class="v-jornal-topo"><span>ARQUIVO DOCUMENTAL</span><span>REGISTRO OFICIAL</span></div>`
        + `<div class="v-tit" data-fit="1300,98,38" style="width:1300px;font-size:66px;margin:26px 0 28px">${rico(s.titulo)}</div>`
        + `<div class="v-doc-linhas" style="display:flex;flex-direction:column;gap:20px"></div></div>`);
      const body = card.querySelector(".v-doc-linhas");
      (s.linhas || []).forEach((ln, i) => {
        const tLn = ln.t || (0.45 + i * 0.45);
        const temHl = /\*.+?\*/.test(String(ln.texto || ""));
        const htmlLn = temHl ? rico(ln.texto) : `<span class="v-hl">${esc(ln.texto)}</span>`;
        const p = cria(`<div style="padding:14px 22px;background:${SUP.painel2};border-left:7px solid ${SUP.acc};font:700 36px var(--f-txt);color:${SUP.cardTxt}" data-fit="1280,82,24">${htmlLn}</div>`, body);
        entra(p, tLn, "fly_l", 0.38, 0);
        // Pincelada de marca-texto amarelo correndo sobre o trecho-chave do documento (100% determinístico)
        p.querySelectorAll(".v-hl").forEach((hl, k) => {
          hl.classList.add("v-hl-sweep");
          const tRisco = tLn + 0.22 + k * 0.18;
          passos.push(tt => {
            const pR = ease("expo", (tt - tRisco) / 0.55);
            hl.style.backgroundSize = `${(pR * 100).toFixed(1)}% 88%`;
          });
        });
      });
      entra(card, T(s.t, 0.15), "swing3d", 0.48, -0.7);
      if (s.carimbo) {
        const st = cria(`<div class="v-stamp" ${PERMITE} style="position:absolute;right:255px;top:565px">${esc(s.carimbo)}</div>`);
        entra(st, Math.min(DUR - 1.2, Math.max(1.2, T(s.t_carimbo, DUR * 0.62))), "slap", 0.26, -9);
      }
    },

    manchete() {
      foco(0, -18, 14, 1.08, 2.2, -2.5, -0.8);
      foco(DUR, 16, -12, 1.05, -1.2, 2.2, 0.6);
      const tCard = T(s.t, 0.2);
      const card = cria(`<div class="v-card v-rasgado" style="left:165px;top:115px;width:1590px;padding:40px 58px 52px">`
        + `${fita("top")}`
        + `<div class="v-jornal-topo"><span>${esc(s.veiculo || "EDIÇÃO ESPECIAL")}</span><span>${esc(s.data || "EXTRA")}</span></div>`
        + `<div class="v-tit" data-fit="1460,290,48" style="width:1460px;font-size:102px;margin:34px 0 26px;line-height:1.06">${rico(s.titulo)}</div>`
        + (s.sub ? `<div style="border-top:3px solid #161412;padding-top:20px"><div class="v-sub" data-fit="1460,110,28" style="width:1460px;font-size:40px">${rico(s.sub)}</div></div>` : "")
        + `</div>`);
      entra(card, tCard, "swing3d", 0.46, -0.9);
      respira(card, 0.36, 0.005, 0.2);
      card.querySelectorAll(".v-hl").forEach((hl, k) => {
        hl.classList.add("v-hl-sweep");
        const tRisco = tCard + 0.35 + k * 0.20;
        passos.push(tt => {
          const pR = ease("expo", (tt - tRisco) / 0.55);
          hl.style.backgroundSize = `${(pR * 100).toFixed(1)}% 88%`;
        });
      });
    },

    encerramento() {
      if (SUP.nome === "crt") {
        const linhas = [s.texto, s.proximo].filter(Boolean);
        renderCrtStack(linhas, linhas.map((_, i) => T(s.t, 0.2) + i * 0.55));
        return;
      }
      foco(0, 0, 14, 1.06, 1.5, -2.0, -0.5);
      foco(DUR, 0, -12, 1.08, -1.2, 2.0, 0.5);
      const card = cria(`<div class="v-card v-rasgado" style="left:195px;top:175px;width:1530px;padding:54px 66px;text-align:center">`
        + `${fita("tl")}${fita("tr")}`
        + `<div class="v-tit" data-fit="1390,260,48" style="width:1390px;margin:0 auto;font-size:96px;line-height:1.12">${ricoAcc(s.texto)}</div></div>`);
      entra(card, T(s.t, 0.2), "swing3d", 0.46, -0.8);
      respira(card, 0.38, 0.006, 0);
      if (s.proximo) {
        const px = cria(`<div class="v-card v-card-alt" style="left:330px;top:580px;width:1260px;padding:24px 40px;display:flex;align-items:center;justify-content:center;gap:22px">`
          + `<span class="v-kick" style="font-size:26px">A SEGUIR</span>`
          + `<div class="v-tit" data-fit="960,84,28" style="width:960px;font-size:42px">${esc(s.proximo)}</div></div>`);
        entra(px, T(s.t_proximo, 1.0), "fly_b", 0.44, 0.8);
      }
    },

    palavra_chave() {
      if (SUP.nome === "crt") {
        const linhas = [];
        if (s.kicker) linhas.push(s.kicker);
        linhas.push(s.termo || "");
        (s.itens || []).forEach(it => { if (it.texto) linhas.push(it.texto); });
        const tempos = [
          ...(s.kicker ? [T(s.t_kicker, 0.25)] : []),
          T(s.t, 0.65),
          ...(s.itens || []).map((it, i) => T(it.t, 1.05 + i * 0.42)),
        ];
        renderCrtStack(linhas, tempos);
        return;
      }
      foco(0, 0, 14, 1.08, 2.0, -2.5, -0.8);
      foco(DUR, 0, -10, 1.04, -1.2, 2.2, 0.6);
      if (s.kicker) {
        entra(cria(`<div class="v-kick" style="position:absolute;left:640px;top:115px;width:640px;text-align:center">${esc(s.kicker)}</div>`), T(s.t_kicker, 0.12), "drop", 0.44, -1.2);
      }
      const hero = cria(`<div class="v-card v-rasgado" style="left:210px;top:215px;width:1500px;padding:42px 54px;text-align:center;background:${SUP.acc};color:${TINTA_ACC}">`
        + `${fita("tl")}${fita("tr")}`
        + `<div class="v-num" data-fit="1380,220,76" style="width:1380px;margin:0 auto;font-size:190px;text-transform:uppercase;color:${TINTA_ACC}">${esc(s.termo)}</div></div>`);
      entra(hero, T(s.t, 0.22), "slap", 0.34, -1.2);
      respira(hero, 0.42, 0.006, 0);
      const itens = s.itens || [];
      if (itens.length) {
        const w = Math.floor((1500 - (itens.length - 1) * 28) / itens.length);
        itens.forEach((it, i) => {
          const tag = cria(`<div class="v-card" style="left:${210 + i * (w + 28)}px;top:585px;width:${w}px;padding:22px 24px;text-align:center">`
            + `${tachinha("left:50%;top:-14px;margin-left:-14px")}`
            + `<div class="v-tit" data-fit="${w - 48},84,26" style="width:${w - 48}px;font-size:38px">${esc(it.texto)}</div></div>`);
          entra(tag, it.t, "drop", 0.46, i % 2 ? 1.5 : -1.5);
        });
      }
    },

    medidor() {
      const frac = lim(Number(s.fracao != null ? s.fracao : 0.72), 0.05, 1);
      foco(0, 26, 10, 1.06, 1.6, -2.4, -0.6);
      foco(DUR, -20, -8, 1.07, -1.2, 2.2, 0.5);
      const card = cria(`<div class="v-card" style="left:175px;top:125px;width:1570px;height:635px;padding:40px 56px;display:flex;align-items:center;gap:56px">`
        + `${fita("tl")}${fita("tr")}`
        + `<div style="flex:none;width:540px;height:420px;display:flex;flex-direction:column;align-items:center;justify-content:center">`
        + `<svg viewBox="0 0 360 220" width="520" height="318">`
        + `<path d="M 40 190 A 140 140 0 0 1 320 190" fill="none" stroke="${SUP.painel2}" stroke-width="28" stroke-linecap="butt"/>`
        + `<path id="v-arco" d="M 40 190 A 140 140 0 0 1 320 190" fill="none" stroke="${SUP.acc}" stroke-width="28" stroke-linecap="butt"/>`
        + `<g id="v-agulha" transform="translate(180 190)"><polygon points="0,-8 -124,0 0,8" fill="#161412"/><circle cx="0" cy="0" r="14" fill="${SUP.acc}" stroke="#161412" stroke-width="4"/></g></svg>`
        + `<div class="v-num" data-fit="520,104,48" style="width:520px;text-align:center;font-size:88px;color:${SUP.acc};margin-top:8px">${esc(s.valor)}</div></div>`
        + `<div style="flex:1"><div class="v-kick" style="margin-bottom:22px">MEDIÇÃO</div>`
        + `<div class="v-tit" data-fit="860,340,36" style="width:860px;font-size:64px;line-height:1.18">${rico(s.legenda)}</div></div></div>`);
      entra(card, T(s.t, 0.2), "swing3d", 0.46, -0.7);
      const arco = card.querySelector("#v-arco"), agulha = card.querySelector("#v-agulha");
      const L = Math.PI * 140;
      arco.style.strokeDasharray = L.toFixed(2);
      const t0 = T(s.t, 0.2) + 0.16;
      passos.push(tt => {
        const k = ease("back", (tt - t0) / 0.95);
        arco.style.strokeDashoffset = (L * (1 - frac * lim(k, 0, 1.05))).toFixed(2);
        agulha.setAttribute("transform", `translate(180 190) rotate(${(180 * frac * k).toFixed(2)})`);
      });
    },

    grafico_linha() {
      const itens = s.itens || [], n = Math.max(2, itens.length);
      const y = cabeca(76);
      foco(0, 32, 8, 1.05, 1.2, -2.4, -0.5);
      foco(DUR, -28, -8, 1.06, -1.0, 2.4, 0.5);
      const card = cria(`<div class="v-card" style="left:155px;top:${y + 12}px;width:1610px;height:${775 - y}px;padding:24px 36px">`
        + `${fita("tr")}<svg class="v-gl" viewBox="0 0 1530 500" width="1530" height="${720 - y}"></svg></div>`);
      const sv = card.querySelector(".v-gl");
      const vals = itens.map(it => Number(it.valor) || 0);
      const mn = Math.min(...vals), mx = Math.max(...vals, mn + 1);
      const xA = 110, xB = 1420, yA = 70, yB = 415;
      let inner = "";
      for (let g = 0; g <= 4; g++) {
        const gy = yA + ((yB - yA) * g) / 4;
        inner += `<line x1="${xA}" y1="${gy}" x2="${xB}" y2="${gy}" stroke="${hexa(SUP.cardTxt, 0.16)}" stroke-width="2" stroke-dasharray="8 8"/>`;
      }
      const pts = itens.map((it, i) => {
        const x = xA + ((xB - xA) * i) / (n - 1);
        const py = yB - ((vals[i] - mn) / (mx - mn)) * (yB - yA);
        return [x, py, it];
      });
      const d = pts.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
      inner += `<path d="${d}" fill="none" stroke="${SUP.acc}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
      pts.forEach(([x, py, it]) => {
        inner += `<circle cx="${x.toFixed(1)}" cy="${py.toFixed(1)}" r="13" fill="${SUP.acc2}" stroke="#161412" stroke-width="4"/>`;
        inner += `<text x="${x.toFixed(1)}" y="${(py - 24).toFixed(1)}" text-anchor="middle" font-size="28" font-weight="900" fill="${SUP.cardTxt}">${esc(it.texto || String(it.valor))}</text>`;
        inner += `<text x="${x.toFixed(1)}" y="${(yB + 46).toFixed(1)}" text-anchor="middle" font-size="28" font-weight="800" fill="${SUP.cardTxt2}">${esc(it.rotulo)}</text>`;
      });
      sv.innerHTML = inner;
      entra(card, 0.18, "swing3d", 0.46, -0.4);
      desenha(sv.querySelector("path"), 0.4, 1.2);
      if (s.fonte) {
        entra(cria(`<div class="v-fonte" style="position:absolute;right:165px;top:772px">Fonte: ${esc(s.fonte)}</div>`), DUR * 0.7, "fly_r", 0.38, 0);
      }
    },

    deslizar() {
      const ant = s.antes || {}, dep = s.depois || {};
      foco(0, 26, 8, 1.05, 1.2, -2.5, -0.6);
      foco(DUR, -26, -8, 1.07, -1.2, 2.5, 0.6);
      const box = cria(`<div class="v-card" style="left:175px;top:135px;width:1570px;height:520px;overflow:hidden;position:absolute">`
        + `${fita("tl")}${fita("tr")}`
        + `<div style="position:absolute;inset:0;background:${SUP.painel2};display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px">`
        + `<div class="v-kick" style="margin-bottom:20px;background:${SUP.rec3};color:${tintaPara(SUP.rec3)}">${esc(ant.rotulo || "Antes")}</div>`
        + `<div class="v-num" data-fit="1360,210,64" style="width:1360px;text-align:center;font-size:160px;color:${SUP.cardTxt}">${esc(ant.valor)}</div></div>`
        + `<div class="v-dir-cam" ${PERMITE} style="position:absolute;inset:0;background:${SUP.painel};display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px">`
        + `<div class="v-kick" style="margin-bottom:20px;background:${SUP.acc};color:${TINTA_ACC}">${esc(dep.rotulo || "Depois")}</div>`
        + `<div class="v-num" data-fit="1360,210,64" style="width:1360px;text-align:center;font-size:160px;color:${SUP.acc}">${esc(dep.valor)}</div></div>`
        + `<div class="v-regua" ${PERMITE} style="position:absolute;top:0;bottom:0;left:0;width:10px;background:#161412"></div></div>`);
      entra(box, T(ant.t, 0.2), "swing3d", 0.46, -0.5);
      const dirCam = box.querySelector(".v-dir-cam"), regua = box.querySelector(".v-regua");
      const tDiv = Math.max(T(dep.t, DUR * 0.42), 0.7);
      passos.push(tt => {
        const k = ease("smooth", (tt - tDiv) / 0.85);
        dirCam.style.clipPath = `inset(0 ${((1 - k) * 100).toFixed(2)}% 0 0)`;
        regua.style.left = `${(k * 1560).toFixed(1)}px`;
        regua.style.opacity = k > 0.01 && k < 0.99 ? 1 : 0;
      });
      if (s.legenda) {
        const lg = cria(`<div class="v-card v-card-alt" style="left:260px;top:690px;width:1400px;padding:18px 34px;text-align:center">`
          + `<div class="v-sub" data-fit="1320,68,26" style="width:1320px;margin:0 auto;color:${SUP.cardTxt}">${rico(s.legenda)}</div></div>`);
        entra(lg, tDiv + 0.45, "fly_b", 0.44, 0.5);
      }
    },

    revelacao() {
      if (MODO_CENA) { renderAmbientacaoTexto(s.titulo, s.sub, s.kicker, true); return; }
      if (SUP.nome === "crt") {
        const linhas = [s.kicker, s.titulo, s.sub].filter(Boolean);
        renderCrtStack(linhas, [0.2, T(s.t_titulo, 0.55), T(s.t_sub, 1.15)]);
        return;
      }
      foco(0, 0, 14, 1.07, 1.8, -2.2, -0.6);
      foco(DUR, 0, -10, 1.04, -1.0, 2.0, 0.5);
      const y = s.sub ? 210 : 265;
      if (s.kicker) {
        entra(cria(`<div class="v-kick" style="position:absolute;left:640px;top:${y - 78}px;width:640px;text-align:center">${esc(s.kicker)}</div>`), T(s.t_kicker, 0.12), "drop", 0.44, -1.2);
      }
      const card = cria(`<div class="v-card v-rasgado" style="left:170px;top:${y}px;width:1580px;padding:52px 64px;text-align:center">`
        + `${fita("tl")}${fita("tr")}`
        + `<div class="v-tit" data-fit="1440,250,52" style="width:1440px;margin:0 auto;font-size:120px">${rico(s.titulo)}</div></div>`);
      entra(card, T(s.t_titulo, 0.25), "swing3d", 0.46, -0.8);
      respira(card, 0.36, 0.005, 0.4);
      if (s.sub) {
        const sb = cria(`<div class="v-card v-card-alt" style="left:280px;top:${y + 345}px;width:1360px;padding:22px 42px;text-align:center">`
          + `<div class="v-sub" data-fit="1270,94,26" style="width:1270px;margin:0 auto;color:${SUP.cardTxt}">${rico(s.sub)}</div></div>`);
        entra(sb, T(s.t_sub, 0.9), "fly_b", 0.46, 0.7);
      }
    },

    pilha_cartoes() {
      const itens = s.itens || [];
      const y = cabeca(76);
      foco(0, -16, 12, 1.04, 1.5, -2.0, -0.6);
      itens.forEach((it, i) => {
        const giros = [-2.4, 2.0, -1.4, 2.2, -0.9];
        const card = cria(`<div class="v-card" ${PERMITE} style="left:${240 + i * 24}px;top:${y + 18 + i * 20}px;width:1400px;height:430px;padding:40px 54px;display:flex;flex-direction:column;justify-content:center;gap:20px">`
          + `${fita(i % 2 ? "tr" : "tl")}`
          + `<div style="display:flex;align-items:center;gap:22px"><span class="v-selo" ${PERMITE}>${i + 1}</span>`
          + `<div class="v-tit" ${PERMITE} data-fit="1160,86,34" style="width:1160px;font-size:58px">${esc(it.titulo || `Parte ${i + 1}`)}</div></div>`
          + `<div class="v-sub" ${PERMITE} data-fit="1280,200,28" style="width:1280px;font-size:42px;color:${SUP.cardTxt};line-height:1.28">${rico(it.texto)}</div></div>`);
        entra(card, it.t, "swing3d", 0.44, giros[i % giros.length]);
        foco(T(it.t, 0.4 + i * 0.8), (i % 2 ? 14 : -14), 8 - i * 8, 1.04 + i * 0.01, 0.6 - i * 0.4, (i % 2 ? -1.8 : 1.8), giros[i % giros.length] * 0.25);
      });
    },
  };

  (CENAS[A.tipo] || CENAS.frase)();

  const vin = Object.assign(document.createElement("div"), { className: "v-vinheta" });
  vin.setAttribute("data-layout-allow-overlap", ""); vin.setAttribute("data-layout-allow-occlusion", "");
  root.appendChild(vin);
  const vaz = Object.assign(document.createElement("div"), { className: "v-vazamento" });
  vaz.setAttribute("data-layout-allow-overlap", ""); vaz.setAttribute("data-layout-allow-occlusion", "");
  root.appendChild(vaz);
  const fx = Object.assign(document.createElement("div"), { className: "v-faixa-legenda" });
  fx.setAttribute("data-layout-allow-overlap", ""); fx.setAttribute("data-layout-allow-occlusion", "");
  root.appendChild(fx);

  function encaixar() {
    document.querySelectorAll("[data-fit]").forEach(e => {
      const [w, h, minimo] = e.dataset.fit.split(",").map(Number);
      if (!e.dataset.fs0) e.dataset.fs0 = parseFloat(getComputedStyle(e).fontSize);
      let fs = +e.dataset.fs0;
      e.style.fontSize = fs + "px";
      while ((e.scrollHeight > h + 2 || e.scrollWidth > w + 2) && fs > minimo) { fs -= 2; e.style.fontSize = fs + "px"; }
    });
    posEncaixe.forEach(f => f());
  }

  // interpola waypoints da câmera 3D suavemente
  waypoints.sort((a, b) => a.t - b.t);
  function lerCamera(t) {
    if (!waypoints.length) {
      const k = lim(t / DUR);
      return { x: lerp(-22, 22, ease("smooth", k)), y: -12 * Math.sin(Math.PI * k), z: 1.02 + 0.05 * k,
               rx: lerp(1.5, -1.2, k), ry: lerp(-2.4, 2.4, k), rz: (VAR % 2 ? 1 : -1) * lerp(-0.6, 0.6, k) };
    }
    if (t <= waypoints[0].t) return waypoints[0];
    const ult = waypoints[waypoints.length - 1];
    if (t >= ult.t) return ult;
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i], b = waypoints[i + 1];
      if (t >= a.t && t <= b.t) {
        const k = ease("smooth", (t - a.t) / Math.max(0.001, b.t - a.t));
        return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k),
                 rx: lerp(a.rx, b.rx, k), ry: lerp(a.ry, b.ry, k), rz: lerp(a.rz, b.rz, k) };
      }
    }
    return ult;
  }

  // direção do whip-pan por cena (alterna horizontal e vertical para energia de corte)
  const WHIP_VERT = VAR % 2 === 0;

  let ultimo = 0;
  function quadro(t) {
    ultimo = t;
    const cam = lerCamera(t);
    let cx = cam.x, cy = cam.y, cz = cam.z, rx = cam.rx, ry = cam.ry, rz = cam.rz;

    // whip-pan cinematográfico na entrada (0..0.24s) e saída (DUR-0.24..DUR) com motion blur direcional SVG!
    const pEnt = lim(t / 0.24);
    const pSai = lim((t - (DUR - 0.24)) / 0.24);
    let blurX = 0, blurY = 0, flashVaz = 0;
    if (pEnt < 1) {
      const u = 1 - ease("out", pEnt);
      const desloc = u * (WHIP_VERT ? 105 : 155);
      if (WHIP_VERT) { cy += desloc; blurY = u * 18; } else { cx += desloc; blurX = u * 22; }
      cz += u * 0.08;
      flashVaz = Math.max(flashVaz, u * 0.65);
    }
    if (pSai > 0) {
      const u = ease("in", pSai);
      const desloc = u * (WHIP_VERT ? 115 : 175);
      if (WHIP_VERT) { cy -= desloc; blurY = Math.max(blurY, u * 20); } else { cx -= desloc; blurX = Math.max(blurX, u * 24); }
      cz += u * 0.09;
      flashVaz = Math.max(flashVaz, u * 0.72);
    }

    // tremor exponencial curto nos impactos (slap / drop)
    for (const ti of impactos) {
      const dt = t - ti;
      if (dt > 0 && dt < 0.28) {
        const amp = 8.5 * Math.exp(-dt * 13);
        cx += Math.sin(dt * 92) * amp;
        cy += Math.cos(dt * 76) * amp * 0.7;
        rz += Math.sin(dt * 68) * (amp * 0.08);
      }
    }

    camAtualX = cx; camAtualY = cy;
    palco.style.transform = `perspective(1600px) translate3d(${cx.toFixed(2)}px,${cy.toFixed(2)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${rz.toFixed(3)}deg) scale(${cz.toFixed(4)})`;
    if (blurX > 0.5 || blurY > 0.5) {
      blurNode.setAttribute("stdDeviation", `${blurX.toFixed(1)} ${blurY.toFixed(1)}`);
      palco.style.filter = "url(#v-mblur)";
    } else {
      palco.style.filter = "none";
    }
    vaz.style.opacity = flashVaz.toFixed(3);

    // entradas físicas de papel + balanço 3D + desfoque de foco
    for (const x of entradas) {
      const p = lim((t - x.t) / x.d);
      if (p <= 0) {
        x.e.style.opacity = 0;
        x.e.style.visibility = "hidden";
        continue;
      }
      x.e.style.visibility = "visible";
      let o = lim(p * 3.4), tr = `rotate(${x.g.toFixed(2)}deg)`, fl = "none";
      const blurPx = p < 0.80 ? (1 - p / 0.80) * 8.5 : 0;
      if (x.jeito === "slap") {
        const q = ease("back", p);
        o = lim(p * 5.2);
        tr = `scale(${lerp(1.28, 1.0, q).toFixed(4)}) rotate(${lerp(x.g + (x.g >= 0 ? 6 : -6), x.g, q).toFixed(2)}deg)`;
        if (blurPx > 0.4) fl = `blur(${blurPx.toFixed(1)}px)`;
      } else if (x.jeito === "swing3d") {
        const q = ease("back", p);
        o = lim(p * 4.5);
        tr = `perspective(1300px) translateY(${lerp(110, 0, q).toFixed(1)}px) rotateY(${lerp(-22, 0, q).toFixed(2)}deg) rotateX(${lerp(10, 0, q).toFixed(2)}deg) rotate(${lerp(x.g - 6, x.g, q).toFixed(2)}deg) scale(${lerp(0.86, 1.0, q).toFixed(4)})`;
        if (blurPx > 0.4) fl = `blur(${(blurPx * 0.85).toFixed(1)}px)`;
      } else if (x.jeito === "drop") {
        const q = ease("bounce", p);
        o = lim(p * 4.2);
        tr = `translateY(${lerp(-92, 0, q).toFixed(2)}px) rotate(${lerp(x.g * 2.4, x.g, lim(p * 1.4)).toFixed(2)}deg)`;
        if (blurPx > 0.4) fl = `blur(${(blurPx * 0.7).toFixed(1)}px)`;
      } else if (x.jeito === "fly_l") {
        const q = ease("back", p);
        tr = `translateX(${lerp(-105, 0, q).toFixed(2)}px) rotate(${lerp(x.g - 4, x.g, q).toFixed(2)}deg)`;
        if (blurPx > 0.4) fl = `blur(${(blurPx * 0.85).toFixed(1)}px)`;
      } else if (x.jeito === "fly_r") {
        const q = ease("back", p);
        tr = `translateX(${lerp(105, 0, q).toFixed(2)}px) rotate(${lerp(x.g + 4, x.g, q).toFixed(2)}deg)`;
        if (blurPx > 0.4) fl = `blur(${(blurPx * 0.85).toFixed(1)}px)`;
      } else if (x.jeito === "fly_b") {
        const q = ease("back", p);
        tr = `translateY(${lerp(82, 0, q).toFixed(2)}px) rotate(${lerp(x.g + 2.8, x.g, q).toFixed(2)}deg)`;
        if (blurPx > 0.4) fl = `blur(${(blurPx * 0.75).toFixed(1)}px)`;
      } else if (x.jeito === "pop") {
        const q = ease("out", p);
        tr = `scale(${lerp(1.18, 1.0, q).toFixed(4)}) rotate(${x.g.toFixed(2)}deg)`;
        if (blurPx > 0.4) fl = `blur(${(blurPx * 0.6).toFixed(1)}px)`;
      } else if (x.jeito === "risca") {
        o = 1;
        tr = `scaleX(${ease("out", p).toFixed(4)})`;
      }
      x.e.style.opacity = o.toFixed(3);
      x.e.style.transform = tr;
      x.e.style.filter = fl;
    }

    for (const r of respiracoes) {
      r.e.style.rotate = `${(r.sway * Math.sin(t * 1.5 + r.fase)).toFixed(3)}deg`;
      r.e.style.scale = `${(1 + r.pulse * Math.sin(t * 2.1 + r.fase)).toFixed(4)}`;
    }

    for (const f of passos) f(t);

    // opacidade nas extremidades do whip-pan (corte limpo)
    const opFim = pSai > 0.65 ? 1 - (pSai - 0.65) / 0.35 : 1;
    const opIni = pEnt < 0.30 ? pEnt / 0.30 : 1;
    root.style.opacity = lim(Math.min(opIni, opFim), 0.08, 1).toFixed(3);
  }

  encaixar();
  quadro(0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { encaixar(); quadro(ultimo); });

  const relogio = { t: 0 };
  const tl = gsap.timeline({ paused: true });
  tl.to(relogio, { t: DUR, duration: DUR, ease: "none", onUpdate: () => quadro(relogio.t) }, 0);
  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = tl;
  window.quadro = quadro;
})();
