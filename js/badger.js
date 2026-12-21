// Badger mascot, drawn as a jointed paper cut-out: looks at the pointer or
// finger, blinks, and every few seconds does something on its own (mostly
// pulls a card from its chest).
// Plain SVG + requestAnimationFrame, paused while off screen.
(() => {
  const slot = document.querySelector('.mascot-slot');
  if (!slot) return;
  // Fanzine inks: the same ones the rest of the page uses.
  const INK = '#141414'; const PAPER = '#efe8d8'; const PINK = '#ff3d8b'; const YELLOW = '#ffe14d'; const CYAN = '#22c3f2';
  // One paper cut-out: ink edge, white margin, pink plate printed off
  // register, then the ink plate (and its halftone, if any) on top.
  const cut = (d, tone, { base = INK, margin = 8, dx = 4, dy = -3 } = {}) => [
    `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${margin + 4}"/>`,
    `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${margin}"/>`,
    `<path d="${d}" fill="${PINK}" transform="translate(${dx} ${dy})"/>`,
    `<path d="${d}" fill="${base}"/>`,
    tone ? `<path d="${d}" fill="${tone}"/>` : '',
  ].join('');
  const ARM = 'M-11 -4L10 -6L13 24L10 50L-2 57L-13 47L-14 20Z';
  const EAR = 'M-17 6L-14 -13L2 -19L16 -10L18 8L4 18L-10 16Z';
  const eye = (id, x) => `<g id="bd-${id}" transform="translate(${x} -76)"><g class="bd-lid"><path d="M-13 -8L-3 -16L10 -12L14 2L6 15L-8 14L-14 4Z" fill="#fff"/><g class="bd-pup"><circle r="8" fill="${INK}"/><path d="M0 -6L6 -5L4 1Z" fill="#fff"/></g></g></g>`;
  slot.innerHTML = `<svg id="bd-svg" viewBox="0 60 420 380" class="badger" role="img">
<defs>
<pattern id="bd-dots" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="3" cy="3" r="1.75" fill="${INK}"/></pattern>
<pattern id="bd-dotsB" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="3" cy="3" r="2.5" fill="${INK}"/></pattern>
</defs>
<path d="M66 405L92 401L121 404L158 400L196 404L240 400L281 403L322 400L360 403L398 399L394 409L401 417L396 429L352 427L318 431L270 427L226 431L180 427L136 431L98 427L64 430L69 419L62 412Z" fill="${CYAN}"/>
<ellipse id="bd-shadow" cx="170" cy="414" rx="82" ry="9" fill="url(#bd-dotsB)"/>
<path d="M44 398L88 408L84 424L40 414Z" fill="${YELLOW}" opacity=".88"/><path d="M380 420L412 402L419 415L387 433Z" fill="${YELLOW}" opacity=".88"/>
<g id="bd-badger"><g id="bd-lean">
 <g id="bd-tail" transform="translate(50 -46)">${cut('M0 0L22 -5L42 6L49 22L36 31L22 24L14 13L-4 12Z', 'url(#bd-dots)', {base: '#fff'})}</g>
 ${cut('M-60 -4L-55 -20L-32 -24L-8 -16L-5 2L-30 7Z')}${cut('M60 -4L56 -20L32 -24L8 -16L5 2L30 7Z')}
 <path class="bd-fine" d="M-46 -8l-2 8M-34 -9v8M-22 -8l2 8M22 -8l-2 8M34 -9v8M46 -8l2 8" stroke="#fff" stroke-width="2.5"/>
 ${cut('M-60 -18L-70 -62L-62 -108L-42 -136L0 -146L44 -135L63 -106L69 -60L61 -19L24 -8L-26 -9Z', 'url(#bd-dots)', {base: '#fff'})}
 <path d="M-66 -46L-60 -18L-26 -9L24 -8L61 -19L66 -44Z" fill="url(#bd-dotsB)"/>
 <path d="M-31 -120L2 -126L30 -119L36 -66L25 -20L-2 -13L-26 -19L-37 -64Z" fill="${INK}"/>
 <g id="bd-armL">${cut(ARM)}<circle class="bd-fine" cy="6" r="4" fill="${YELLOW}"/></g>
 <g id="bd-armR">${cut(ARM)}<circle class="bd-fine" cy="6" r="4" fill="${YELLOW}"/></g>
 <g id="bd-head">
  <g id="bd-earL">${cut(EAR)}<path d="M-8 4L-5 -8L6 -9L4 4Z" fill="${PINK}"/></g>
  <g id="bd-earR">${cut(EAR)}<path d="M8 4L5 -8L-6 -9L-4 4Z" fill="${PINK}"/></g>
  ${cut('M-84 -72L-76 -108L-52 -127L-4 -133L48 -128L77 -109L83 -74L70 -42L34 -10L2 0L-32 -9L-69 -40Z', '', {base: PAPER, margin: 10, dx: 5, dy: -4})}
  <path d="M-66 -113L-52 -127L-27 -130L-23 -78L-13 -22L-24 -10L-34 -14L-58 -52Z" fill="${INK}"/>
  <path d="M66 -114L48 -128L27 -130L22 -78L13 -22L24 -10L35 -14L58 -52Z" fill="${INK}"/>
  <circle cx="-64" cy="-46" r="9" fill="${PINK}" id="bd-chL"/><circle cx="64" cy="-46" r="9" fill="${PINK}" id="bd-chR"/>
  <g id="bd-eyes">${eye('eyeL', -42)}${eye('eyeR', 42)}</g>
  <g id="bd-happyEyes" opacity="0" stroke="#fff" stroke-width="5" fill="none"><path d="M-54 -70L-42 -82L-30 -70"/><path d="M30 -70L42 -82L54 -70"/></g>
  <g id="bd-sleepEyes" opacity="0" stroke="#fff" stroke-width="5" fill="none"><path d="M-53 -76L-42 -71L-31 -76"/><path d="M31 -76L42 -71L53 -76"/></g>
  <g id="bd-nose"><path d="M-17 -7L-3 -12L15 -9L17 1L3 12L-10 8Z" fill="${INK}"/><path d="M-10 -5L-1 -7L-3 -2Z" fill="#fff"/></g>
  <path d="M-13 -13Q-7 -2 0 -10Q7 -2 13 -13" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <ellipse id="bd-mouth" cx="0" cy="-2" rx="7" ry="0" fill="${PINK}" stroke="${INK}" stroke-width="2"/>
 </g></g></g>
<g id="bd-trunk">
 <path d="M268 352H380V417H270Z" fill="${INK}"/>
 <path id="bd-glow" d="M318 262L329 310L362 276L350 320L396 312L356 340L372 352H264L282 340L240 312L286 320L274 276L307 310Z" fill="${PINK}" opacity="0"/>
 <g id="bd-card" opacity="0"><path d="M-27 -37H38V48H-27Z" fill="${INK}"/><rect x="-32" y="-42" width="64" height="84" fill="#fff" stroke="${INK}" stroke-width="3"/><rect id="bd-cardBand" x="-26" y="-36" width="52" height="46" fill="${PINK}"/>
 <text id="bd-cardIcon" x="0" y="-6" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="22" fill="${INK}">✎</text><text id="bd-cardText" x="0" y="30" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="13" fill="${INK}">Diseño</text>
 <g id="bd-spark" opacity="0" fill="${YELLOW}" stroke="${INK}" stroke-width="1.5"><path d="M-44 -48l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M46 -30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M40 44l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></g>
 <path d="M262 352L374 351L372 410L265 411Z" fill="${YELLOW}" stroke="${INK}" stroke-width="3.5"/>
 <path d="M264 382L373 380" stroke="${INK}" stroke-width="2.5"/><path d="M280 352h12l-1 58h-10zM344 352h12l-1 58h-10z" fill="${INK}"/>
 <path d="M307 360L329 359L328 379L308 380Z" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="318" cy="369" r="3" fill="${INK}"/>
 <g id="bd-lid"><path d="M261 352L263 334L274 326L363 325L374 335L375 351Z" fill="${YELLOW}" stroke="${INK}" stroke-width="3.5"/><path d="M280 326h12v26h-12zM344 326h12v26h-12z" fill="${INK}"/></g>
</g>
<g id="bd-fx" font-family="'Archivo Black', sans-serif">
 <g id="bd-zz" opacity="0" fill="${INK}"><text x="252" y="150" font-size="28">Z</text><text x="274" y="122" font-size="21">Z</text><text x="291" y="98" font-size="15">Z</text></g>
 <g id="bd-notes" opacity="0" fill="#c3125b"><text x="44" y="150" font-size="32">♪</text><text x="272" y="130" font-size="28">♫</text></g>
 <g id="bd-hearts" opacity="0" fill="${PINK}" stroke="${INK}" stroke-width="2.5"><path d="M66 130L54 116L58 105L66 110L74 104L80 115Z"/><path d="M276 116L262 100L267 88L276 94L286 87L292 100Z"/></g>
 <text id="bd-ex" x="262" y="120" font-size="54" fill="${PINK}" stroke="${INK}" stroke-width="2.5" opacity="0">!</text>
</g></svg>`;
  const svg = document.getElementById('bd-svg');
  svg.setAttribute('aria-label', slot.dataset.label || '');
  svg.dataset.cards = slot.dataset.cards || '';
  const $ = (id) => document.getElementById('bd-' + id);
  const root = document.documentElement;
  // The drawing is tiny on phones: print it with a coarser halftone.
  const small = window.matchMedia('(max-width: 960px)');
  const setDots = () => ['dots', 'dotsB'].forEach((n) => $(n).setAttribute('patternTransform', `rotate(20) scale(${small.matches ? 1.8 : 1})`));
  setDots(); small.addEventListener('change', setDots);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const D = { bx: 0, by: 0, sx: 0, sy: 0, lean: 0, hr: 0, hy: 0, aL: 10, aR: -10, eo: 1, es: 1, happy: 0, sleep: 0, m: 0, lid: 0, cx: 318, cy: 395, cs: 0.8, crot: 0, cv: 0, spark: 0, glow: 0, zz: 0, notes: 0, hearts: 0, ex: 0, nose: 0, cheek: 0, ear: 0, track: 1, tail: 0 };
  const S = { ...D };
  const names = (svg.dataset.cards || 'Diseño|Código|IA|3D').split('|');
  const CARDS = [[names[0], '✎', PAPER], [names[1], '</>', YELLOW], [names[2], '✦', CYAN], [names[3], '◆', PINK]];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
  let act = null; let lastCard = -1; let pendingCard = null;
  // A new card's face is swapped only while the card is hidden.
  const showCard = () => {
    if (!pendingCard || S.cv > 0.03) return;
    const c = pendingCard; pendingCard = null;
    $('cardText').textContent = c[0]; $('cardIcon').textContent = c[1];
    $('cardBand').setAttribute('fill', c[2]); $('cardIcon').setAttribute('font-size', c[1].length > 1 ? 18 : 24);
  };

  const rep = (n, f) => {
    const k = [];
    for (let i = 0; i < n; i++) k.push(...f(i));
    return k;
  };
  const A = {
    saludar: { k: () => [[300, { aL: 150, hr: -7, m: 0.5, cheek: 0.6, ear: 1 }], ...rep(4, (i) => [[500 + i * 260, { aL: i % 2 ? 150 : 122 }]]), [1600, { aL: 150 }], [1900, { m: 0 }]], end: 2200 },
    tarjeta: {
      k: () => {
        let i; do { i = Math.floor(Math.random() * 4); } while (i === lastCard);
        lastCard = i; const c = CARDS[i];
        pendingCard = c;
        return [[350, { sy: -0.09, lean: 10, hr: 16, hy: 6, track: 0.2 }], [650, { lid: 1, glow: 1, aR: -72, cv: 0, cx: 318, cy: 395 }], [750, { cv: 1 }], [1150, { cy: 322, cs: 0.9, aR: -62 }], [1550, { sy: 0.03, lean: -1, hr: -5, hy: 0, aR: -150, cx: 240, cy: 248, cs: 1.15, crot: -8, happy: 1, m: 0.5, cheek: 1, track: 0.7, spark: 1 }], [1680, { cs: 1.28 }], [1820, { cs: 1.15 }], [2900, { spark: 1, crot: -4 }], [3200, { spark: 0 }], [3500, { sy: -0.09, lean: 10, hr: 16, hy: 6, aR: -70, cx: 318, cy: 322, cs: 0.9, crot: 0, happy: 0, m: 0, track: 0.2 }], [3900, { cy: 396, cs: 0.8 }], [4000, { cv: 0 }], [4350, { lid: 0, glow: 0 }]];
      },
      end: 4700,
    },
    saltar: { k: () => [[220, { sy: -0.16, sx: 0.08, aL: 30, aR: -30 }], [520, { by: -80, sy: 0.1, sx: -0.05, aL: 150, aR: -150, happy: 1, m: 0.7, ear: 1 }], [700, { by: -86 }], [980, { by: 0, sy: 0.02 }], [1080, { sy: -0.13, sx: 0.07 }], [1300, { sy: 0, sx: 0, happy: 0, m: 0 }]], end: 1500 },
    bailar: { k: () => [[200, { notes: 1, happy: 1, cheek: 0.7 }], ...rep(6, (i) => [[350 + i * 380, { lean: i % 2 ? -11 : 11, bx: i % 2 ? -12 : 12, hr: i % 2 ? 9 : -9, aL: i % 2 ? 150 : 30, aR: i % 2 ? -30 : -150, by: -10, m: 0.4 }], [540 + i * 380, { by: 0 }]]), [2700, { notes: 0, happy: 0 }]], end: 3000 },
    olfatear: { k: () => [[400, { hy: 8, hr: 10, track: 0, lean: 4 }], ...rep(8, (i) => [[500 + i * 170, { nose: i % 2 ? 0.25 : 0 }]]), [1100, { hr: -12 }], [1900, { hr: 8 }], [2200, { nose: 0 }], [2400, { hy: 0, hr: 0, track: 1, lean: 0 }]], end: 2600 },
    sorpresa: { k: () => [[120, { by: -26, sy: 0.09, es: 1.35, m: 1, ex: 1, ear: 1, aL: 60, aR: -60, track: 0.4 }], [360, { by: 0, sy: -0.05 }], [520, { sy: 0 }], [1300, { ex: 1 }], [1500, { ex: 0, es: 1, m: 0, track: 1 }]], end: 1700 },
    carino: { k: () => [[250, { happy: 1, cheek: 1.4, hearts: 1, hr: -10, aL: 70, aR: -70, sy: -0.04 }], ...rep(4, (i) => [[450 + i * 260, { bx: i % 2 ? -4 : 4, hr: i % 2 ? -6 : -12 }]]), [1600, { bx: 0 }], [1800, { hearts: 0, happy: 0 }]], end: 2100 },
    dormir: { k: () => [[600, { eo: 0.3, track: 0, hr: 9, hy: 6 }], [1000, { sleep: 1, eo: 0, zz: 1, aL: 0, aR: 0 }], ...rep(4, (i) => [[1500 + i * 900, { sy: -0.035 }], [1950 + i * 900, { sy: 0 }]]), [5200, { sleep: 1, zz: 1 }], [5500, { sleep: 0, zz: 0, eo: 1, es: 1.15, track: 1 }], [5900, { es: 1 }]], end: 6100 },
  };
  const POOL = ['tarjeta', 'tarjeta', 'tarjeta', 'saludar', 'saltar', 'bailar', 'olfatear', 'sorpresa', 'carino', 'dormir'];
  let nextRandom = performance.now() + 2500;
  const buttons = {};
  // Medium tint when the badger picks an action itself, strong when pressed.
  const mark = (name, byUser) => {
    for (const k in buttons) {
      const on = k === name;
      buttons[k].classList.toggle('auto', on && !byUser);
      buttons[k].classList.toggle('user', on && byUser);
      buttons[k].setAttribute('aria-pressed', String(on && byUser));
    }
  };

  // Every action starts from the pose it is in right now. When it cuts
  // into another one, it gets a short lead-in, and whatever the new action
  // doesn't use eases back to rest, so nothing jumps.
  const BLEND = 220; const SETTLE = 700;
  const play = (name, byUser) => {
    const a = A[name]; const lead = act ? BLEND : 0; const kfs = a.k(); const T = {};
    const end = a.end + lead;
    for (const p in D) T[p] = [[0, S[p]]];
    for (const [t, o] of kfs) for (const p in o) T[p].push([t + lead, o[p]]);
    for (const p in D) {
      if (T[p].length === 1) T[p].push([Math.min(SETTLE + lead, end), D[p]]);
      T[p].push([end, D[p]]);
    }
    act = { T, start: performance.now(), end };
    mark(name, byUser);
    nextRandom = performance.now() + a.end + 2500 + Math.random() * 3500;
  };
  const sample = (tr, t) => {
    for (let i = 1; i < tr.length; i++) {
      if (t <= tr[i][0]) {
        const [a, va] = tr[i - 1]; const [b, vb] = tr[i];
        const u = b > a ? ease((t - a) / (b - a)) : 1;
        return va + (vb - va) * u;
      }
    }
    return tr[tr.length - 1][1];
  };

  // Pointer or finger, in the drawing's own coordinates.
  const P = { x: 170, y: 210, lx: 170, ly: 200, t: 0 };
  const toSvg = (x, y) => {
    const pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
    const m = svg.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : pt;
  };
  const point = (x, y) => { const p = toSvg(x, y); P.x = p.x; P.y = p.y; P.t = performance.now(); };

  let blinkAt = performance.now() + 2000; let blink = 0;
  let tailPhase = 0; let lastFrame = performance.now();
  const E = {};
  ['badger', 'lean', 'head', 'armL', 'armR', 'lid', 'card', 'tail', 'earL', 'earR', 'nose', 'mouth', 'shadow', 'eyes', 'happyEyes', 'sleepEyes', 'glow', 'spark', 'zz', 'notes', 'hearts', 'ex', 'chL', 'chR'].forEach((n) => { E[n] = $(n); });
  const lids = [...svg.querySelectorAll('.bd-lid')]; const pups = [...svg.querySelectorAll('.bd-pup')];
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  const step = (now) => {
    if (act) {
      const t = now - act.start;
      for (const p in act.T) S[p] = sample(act.T[p], Math.min(t, act.end));
      if (t >= act.end) { act = null; mark(null); }
    }
    showCard();
    // Act on its own only once the surprise page is showing.
    if (!act && !reduce && now > nextRandom && !root.classList.contains('in-intro')) play(POOL[Math.floor(Math.random() * POOL.length)], false);
  };

  // Where it looks: the pointer, or a slow wander when nobody moves.
  const gaze = (now) => {
    let tx = P.x; let ty = P.y;
    if (now - P.t > 5000) { tx = 170 + Math.sin(now / 1700) * 90; ty = 200 + Math.sin(now / 2300) * 40; }
    P.lx += (tx - P.lx) * 0.12; P.ly += (ty - P.ly) * 0.12;
    return { dx: (P.lx - 170) * S.track, dy: (P.ly - 200) * S.track };
  };

  const blinkValue = (now) => {
    if (now > blinkAt) {
      blink = 1;
      blinkAt = now + (Math.random() < 0.2 ? 260 : 2200 + Math.random() * 3200);
    }
    const bv = blink > 0 ? Math.abs(Math.cos((1 - blink) * Math.PI)) : 1;
    blink = Math.max(0, blink - 0.09);
    return bv;
  };

  const drawBody = (now, dx, dy, idle) => {
    const br = Math.sin(now / 650) * 0.012 * idle;
    const sy = 1 + S.sy + br; const sx = 1 + S.sx - br * 0.5; const lean = S.lean + cl(dx / 90, -4, 4);
    E.badger.setAttribute('transform', `translate(${170 + S.bx} ${410 + S.by}) scale(${sx} ${sy})`);
    E.lean.setAttribute('transform', `rotate(${lean})`);
    E.shadow.setAttribute('rx', 82 * (1 - Math.min(0.5, -S.by / 180)));
    E.shadow.setAttribute('opacity', 1 - Math.min(0.6, -S.by / 150));
    const hr = S.hr + cl(dx / 22, -12, 12) + Math.sin(now / 1900) * 1.2 * idle; const hx = cl(dx / 30, -7, 7); const hy = S.hy + cl(dy / 40, -5, 5);
    E.head.setAttribute('transform', `translate(${hx} ${-130 + hy}) rotate(${hr} 0 -10)`);
    E.armL.setAttribute('transform', `translate(-48 -112) rotate(${S.aL + Math.sin(now / 700) * 2 * idle})`);
    E.armR.setAttribute('transform', `translate(48 -112) rotate(${S.aR - Math.sin(now / 700) * 2 * idle})`);
    const h = cl(S.happy, 0, 1);
    tailPhase += Math.min(50, now - lastFrame) * (1 / 420 + h * (1 / 120 - 1 / 420));
    lastFrame = now;
    E.tail.setAttribute('transform', `translate(50 -46) rotate(${Math.sin(tailPhase) * (8 + 8 * h) * idle})`);
    const tw = (now % 4200 < 220 ? Math.sin((now % 4200) / 220 * Math.PI) * 10 : 0) * idle;
    E.earL.setAttribute('transform', `translate(-70 -112) rotate(${-tw - S.ear * 10}) scale(${1 + S.ear * 0.12})`);
    E.earR.setAttribute('transform', `translate(70 -112) rotate(${S.ear * 10}) scale(${1 + S.ear * 0.12})`);
  };

  const drawFace = (now, dx, dy, bv) => {
    const open = Math.max(0, S.eo * bv * (1 - S.happy) * (1 - S.sleep));
    for (const l of lids) l.setAttribute('transform', `scale(${S.es} ${S.es * Math.max(0.06, open)})`);
    const px = cl(dx / 14, -5, 5); const py = cl(dy / 16, -5, 5);
    for (const p of pups) p.setAttribute('transform', `translate(${px} ${py})`);
    // Cross-fade between open, happy and sleepy eyes.
    const sl = cl((S.sleep - 0.2) / 0.6, 0, 1);
    const hp = cl((S.happy - 0.2) / 0.6, 0, 1) * (1 - sl);
    E.eyes.setAttribute('opacity', cl(open * 6, 0, 1) * (1 - Math.max(hp, sl)));
    E.happyEyes.setAttribute('opacity', hp);
    E.sleepEyes.setAttribute('opacity', sl);
    E.nose.setAttribute('transform', `translate(0 -26) scale(${1 + S.nose + Math.sin(now / 90) * S.nose * 0.3} ${1 - S.nose * 0.3})`);
    E.mouth.setAttribute('ry', S.m * 9); E.mouth.setAttribute('rx', 6 + S.m * 3);
    const ch = 1 + S.cheek * 0.4;
    E.chL.setAttribute('transform', `translate(-62 -44) scale(${ch}) translate(62 44)`);
    E.chR.setAttribute('transform', `translate(62 -44) scale(${ch}) translate(-62 44)`);
  };

  const drawProps = (now) => {
    E.lid.setAttribute('transform', `rotate(${-75 * S.lid} 373 352)`);
    E.glow.setAttribute('opacity', S.glow);
    E.card.setAttribute('transform', `translate(${S.cx} ${S.cy}) rotate(${S.crot + Math.sin(now / 300) * S.spark * 3}) scale(${S.cs})`);
    E.card.setAttribute('opacity', S.cv);
    E.spark.setAttribute('opacity', S.spark * (0.6 + 0.4 * Math.sin(now / 120)));
    const fx = (n, v, amp, sp) => { E[n].setAttribute('opacity', v); E[n].setAttribute('transform', `translate(${S.bx} ${S.by * 0.5 + Math.sin(now / sp) * amp})`); };
    fx('zz', S.zz, 6, 500); fx('notes', S.notes, 8, 200); fx('hearts', S.hearts, 7, 260); fx('ex', S.ex, 4, 90);
  };

  const draw = (now) => {
    step(now);
    const { dx, dy } = gaze(now);
    const idle = reduce ? 0 : 1;
    drawBody(now, dx, dy, idle);
    drawFace(now, dx, dy, blinkValue(now));
    drawProps(now);
  };

  // Draw the first pose right away, before the loop starts.
  draw(performance.now());
  if (reduce) return;

  // A row of buttons to trigger each action by hand.
  const KEYS = ['saludar', 'tarjeta', 'saltar', 'bailar', 'olfatear', 'sorpresa', 'carino', 'dormir'];
  const labels = (slot.dataset.actions || '').split('|');
  if (labels.length === KEYS.length) {
    const box = document.createElement('div');
    box.className = 'bd-actions';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', slot.dataset.actionsLabel || '');
    const TINTS = [PINK, YELLOW, CYAN, YELLOW, CYAN, PINK, PINK, YELLOW];
    KEYS.forEach((k, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = labels[i];
      b.style.setProperty('--c', TINTS[i]);
      b.setAttribute('aria-pressed', 'false');
      buttons[k] = b;
      b.addEventListener('click', () => play(k, true));
      box.appendChild(b);
    });
    slot.appendChild(box);
  }

  addEventListener('pointermove', (e) => point(e.clientX, e.clientY), { passive: true });
  addEventListener('pointerdown', (e) => point(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) point(t.clientX, t.clientY); }, { passive: true });
  E.badger.addEventListener('click', () => play(Math.random() < 0.7 ? 'carino' : 'sorpresa', true));

  // Run only while the drawing is on screen and the tab is visible.
  let raf = 0; let seen = true;
  const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
  const sync = () => {
    const run = seen && !document.hidden && svg.getClientRects().length > 0;
    if (run && !raf) raf = requestAnimationFrame(loop);
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => { seen = en[0].isIntersecting; sync(); });
    io.observe(svg);
  }
  document.addEventListener('visibilitychange', sync);
  addEventListener('resize', sync);
  sync();
})();
