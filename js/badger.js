// Badger mascot: looks at the pointer or finger, blinks, and every few
// seconds does something on its own (mostly pulls a card from its chest).
// Plain SVG + requestAnimationFrame, paused while off screen.
(() => {
  const slot = document.querySelector('.mascot-slot');
  if (!slot) return;
  slot.innerHTML = `<svg id="bd-svg" viewBox="0 60 420 380" class="badger" role="img">
<defs>
 <linearGradient id="bd-gBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9b6c0"/><stop offset="1" stop-color="#8d8a96"/></linearGradient>
 <linearGradient id="bd-gHead" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ece6dc"/></linearGradient>
 <linearGradient id="bd-gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8864a"/><stop offset="1" stop-color="#9a6131"/></linearGradient>
 <radialGradient id="bd-gGlow"><stop offset="0" stop-color="#ffe9a3" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a3" stop-opacity="0"/></radialGradient>
 <radialGradient id="bd-gCheek"><stop offset="0" stop-color="#ff9fb8"/><stop offset="1" stop-color="#ff9fb8" stop-opacity="0"/></radialGradient>
</defs>
<ellipse id="bd-shadow" cx="170" cy="414" rx="82" ry="11" fill="#000" opacity=".1"/>
<ellipse cx="318" cy="414" rx="66" ry="9" fill="#000" opacity=".1"/>

<g id="bd-badger">
 <g id="bd-lean">
  <g id="bd-tail" transform="translate(50 -46)"><path d="M0 0 Q30 -8 44 12 Q50 26 36 28 Q24 28 18 16 Q10 8 -4 12Z" fill="#a19eaa" stroke="#26232c" stroke-width="3.5" stroke-linejoin="round"/><path d="M28 14q6 4 10 2" stroke="#d6d2da" stroke-width="2" fill="none" stroke-linecap="round"/></g>
  <g fill="#2f2d36" stroke="#26232c" stroke-width="3.5">
   <ellipse cx="-32" cy="-8" rx="27" ry="14"/><ellipse cx="32" cy="-8" rx="27" ry="14"/>
  </g>
  <path d="M-44 -12l-3 6M-34 -14l-1 7M-24 -12l1 6M24 -12l-1 6M34 -14l1 7M44 -12l3 6" stroke="#6e6a77" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M-62 -20Q-74 -92 -46 -132Q0 -160 46 -132Q74 -92 62 -20Q0 8 -62 -20Z" fill="url(#bd-gBody)" stroke="#26232c" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M-30 -118Q0 -128 30 -118Q40 -62 24 -18Q0 -8 -24 -18Q-40 -62 -30 -118Z" fill="#3a3842"/>
  <path d="M-52 -96q6 -6 10 0M-56 -66q6 -6 10 0M44 -96q6 -6 10 0M48 -66q6 -6 10 0" stroke="#d4d0da" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <g id="bd-armL" transform="translate(-48 -112)"><path d="M-12 0Q-15 30 -11 48Q0 62 11 48Q15 30 12 0Z" fill="#2f2d36" stroke="#26232c" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="0" cy="49" rx="6" ry="4" fill="#5a5763"/></g>
  <g id="bd-armR" transform="translate(48 -112)"><path d="M-12 0Q-15 30 -11 48Q0 62 11 48Q15 30 12 0Z" fill="#2f2d36" stroke="#26232c" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="0" cy="49" rx="6" ry="4" fill="#5a5763"/></g>
  <g id="bd-head">
   <g id="bd-earL" transform="translate(-70 -112)"><circle r="17" fill="#2f2d36" stroke="#26232c" stroke-width="3.5"/><path d="M-11 -6a12 12 0 0 1 14 -8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>
   <g id="bd-earR" transform="translate(70 -112)"><circle r="17" fill="#2f2d36" stroke="#26232c" stroke-width="3.5"/><path d="M11 -6a12 12 0 0 0 -14 -8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>
   <path d="M-82 -74Q-84 -126 -30 -130Q0 -134 30 -130Q84 -126 82 -74Q78 -30 30 -8Q0 4 -30 -8Q-78 -30 -82 -74Z" fill="url(#bd-gHead)" stroke="#26232c" stroke-width="3.5" stroke-linejoin="round"/>
   <path d="M-60 -127Q-36 -134 -27 -121Q-22 -72 -15 -22Q-22 -12 -31 -16Q-56 -50 -66 -100Q-68 -121 -60 -127Z" fill="#2b2930"/>
   <path d="M60 -127Q36 -134 27 -121Q22 -72 15 -22Q22 -12 31 -16Q56 -50 66 -100Q68 -121 60 -127Z" fill="#2b2930"/>
   <path d="M-4 -126q4 -8 8 0M-12 -124q3 -7 7 -1M5 -125q4 -6 7 1" stroke="#d6d1c7" stroke-width="2" fill="none" stroke-linecap="round"/>
   <ellipse cx="-62" cy="-44" rx="16" ry="10" fill="url(#bd-gCheek)" id="bd-chL"/><ellipse cx="62" cy="-44" rx="16" ry="10" fill="url(#bd-gCheek)" id="bd-chR"/>
   <g id="bd-eyes">
    <g id="bd-eyeL" transform="translate(-42 -76)"><g class="bd-lid"><ellipse rx="13" ry="15" fill="#fff"/><g class="bd-pup"><circle r="8.5" fill="#1b1a20"/><circle cx="3" cy="-3.5" r="3.2" fill="#fff"/><circle cx="-2.5" cy="3" r="1.4" fill="#fff"/></g></g></g>
    <g id="bd-eyeR" transform="translate(42 -76)"><g class="bd-lid"><ellipse rx="13" ry="15" fill="#fff"/><g class="bd-pup"><circle r="8.5" fill="#1b1a20"/><circle cx="3" cy="-3.5" r="3.2" fill="#fff"/><circle cx="-2.5" cy="3" r="1.4" fill="#fff"/></g></g></g>
   </g>
   <g id="bd-happyEyes" opacity="0" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"><path d="M-53 -74q11 -14 22 0"/><path d="M31 -74q11 -14 22 0"/></g>
   <g id="bd-sleepEyes" opacity="0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"><path d="M-52 -76q10 8 20 0"/><path d="M32 -76q10 8 20 0"/></g>
   <g id="bd-nose" transform="translate(0 -26)"><ellipse rx="16" ry="11" fill="#1b1a20"/><ellipse cx="-5" cy="-4" rx="5" ry="2.6" fill="#fff" opacity=".7"/></g>
   <path d="M-11 -11Q-5 -3 0 -11Q5 -3 11 -11" stroke="#26232c" stroke-width="3" fill="none" stroke-linecap="round"/>
   <ellipse id="bd-mouth" cx="0" cy="-2" rx="7" ry="0" fill="#7a2b3a"/>
  </g>
 </g>
</g>

<g id="bd-trunk">
 <rect x="263" y="346" width="110" height="12" rx="3" fill="#3a2414"/>
 <ellipse id="bd-glow" cx="318" cy="346" rx="70" ry="44" fill="url(#bd-gGlow)" opacity="0"/>
 <g id="bd-card" opacity="0">
  <rect x="-32" y="-42" width="64" height="84" rx="10" fill="#fff" stroke="#26232c" stroke-width="3"/>
  <rect id="bd-cardBand" x="-26" y="-36" width="52" height="46" rx="7" fill="#ff5fa2"/>
  <text id="bd-cardIcon" x="0" y="-6" text-anchor="middle" font-family="Fredoka, 'Archivo Black', sans-serif" font-weight="700" font-size="22" fill="#fff">✎</text>
  <text id="bd-cardText" x="0" y="30" text-anchor="middle" font-family="Fredoka, 'Archivo Black', sans-serif" font-weight="700" font-size="13" fill="#26232c">Diseño</text>
  <g id="bd-spark" opacity="0" fill="#ffc83d"><path d="M-44 -48l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M46 -30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M40 44l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>
 </g>
 <rect x="263" y="352" width="110" height="58" rx="7" fill="url(#bd-gWood)" stroke="#26232c" stroke-width="3.5"/>
 <path d="M263 372h110M263 392h110" stroke="#7a4b24" stroke-width="2.5"/>
 <rect x="282" y="352" width="10" height="58" fill="#6b6672"/><rect x="344" y="352" width="10" height="58" fill="#6b6672"/>
 <rect x="308" y="360" width="20" height="18" rx="4" fill="#ffc83d" stroke="#26232c" stroke-width="2.5"/><circle cx="318" cy="368" r="2.5" fill="#26232c"/>
 <g id="bd-lid"><path d="M263 352V340Q263 328 276 328H360Q373 328 373 340V352Z" fill="url(#bd-gWood)" stroke="#26232c" stroke-width="3.5" stroke-linejoin="round"/><rect x="282" y="329" width="10" height="23" fill="#6b6672"/><rect x="344" y="329" width="10" height="23" fill="#6b6672"/></g>
</g>

<g id="bd-fx" font-family="Fredoka, 'Archivo Black', sans-serif" font-weight="700">
 <g id="bd-zz" opacity="0" fill="#8b85a0"><text x="232" y="150" font-size="26">z</text><text x="252" y="122" font-size="20">z</text><text x="268" y="98" font-size="15">z</text></g>
 <g id="bd-notes" opacity="0" fill="#ff5fa2"><text x="64" y="150" font-size="28">♪</text><text x="252" y="130" font-size="24">♫</text></g>
 <g id="bd-hearts" opacity="0" fill="#ff5f7e"><path d="M110 110c-8-10-22 2-10 14l10 9 10-9c12-12-2-24-10-14z"/><path d="M236 96c-6-8-17 2-8 11l8 7 8-7c9-9-2-19-8-11z"/></g>
 <text id="bd-ex" x="250" y="110" font-size="44" fill="#ffb020" opacity="0">!</text>
</g>
</svg>`;
  const svg = document.getElementById('bd-svg');
  svg.setAttribute('aria-label', slot.dataset.label || '');
  svg.dataset.cards = slot.dataset.cards || '';
  const $ = (id) => document.getElementById('bd-' + id);
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const D = { bx: 0, by: 0, sx: 0, sy: 0, lean: 0, hr: 0, hy: 0, aL: 10, aR: -10, eo: 1, es: 1, happy: 0, sleep: 0, m: 0, lid: 0, cx: 318, cy: 395, cs: 0.8, crot: 0, cv: 0, spark: 0, glow: 0, zz: 0, notes: 0, hearts: 0, ex: 0, nose: 0, cheek: 0, ear: 0, track: 1, tail: 0 };
  const S = { ...D };
  const names = (svg.dataset.cards || 'Diseño|Código|IA|3D').split('|');
  const CARDS = [[names[0], '✎', '#ff5fa2'], [names[1], '</>', '#3b82f6'], [names[2], '✦', '#8b5cf6'], [names[3], '◆', '#10b981']];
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
    E.shadow.setAttribute('opacity', 0.1 * (1 - Math.min(0.6, -S.by / 150)));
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
    E.chL.setAttribute('opacity', 0.6 + S.cheek * 0.3); E.chR.setAttribute('opacity', 0.6 + S.cheek * 0.3);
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
    const TINTS = ['#ff3d8b', '#ffc83d', '#22c3f2', '#8b5cf6', '#10b981', '#ff7a1a', '#ff5f7e', '#6b7cff'];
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
