// Badger mascot: looks at the pointer or finger, blinks, and every few
// seconds does something on its own (mostly pulls a card from its chest).
// Plain SVG + requestAnimationFrame, paused while off screen.
(() => {
  const svg = document.getElementById('bd-svg');
  if (!svg) return;
  const $ = (id) => document.getElementById('bd-' + id);
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const D = { bx: 0, by: 0, sx: 0, sy: 0, lean: 0, hr: 0, hy: 0, aL: 10, aR: -10, eo: 1, es: 1, happy: 0, sleep: 0, m: 0, lid: 0, cx: 318, cy: 395, cs: 0.8, crot: 0, cv: 0, spark: 0, glow: 0, zz: 0, notes: 0, hearts: 0, ex: 0, nose: 0, cheek: 0, ear: 0, track: 1, tail: 0 };
  const S = { ...D };
  const names = (svg.dataset.cards || 'Diseño|Código|IA|3D').split('|');
  const CARDS = [[names[0], '✎', '#ff5fa2'], [names[1], '</>', '#3b82f6'], [names[2], '✦', '#8b5cf6'], [names[3], '◆', '#10b981']];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
  let act = null; let lastCard = -1;

  const rep = (n, f) => { const k = []; for (let i = 0; i < n; i++) k.push(...f(i)); return k; };
  const A = {
    saludar: { k: () => [[300, { aL: 150, hr: -7, m: 0.5, cheek: 0.6, ear: 1 }], ...rep(4, (i) => [[500 + i * 260, { aL: i % 2 ? 150 : 122 }]]), [1600, { aL: 150 }], [1900, { m: 0 }]], end: 2200 },
    tarjeta: {
      k: () => {
        let i; do { i = Math.floor(Math.random() * 4); } while (i === lastCard);
        lastCard = i; const c = CARDS[i];
        $('cardText').textContent = c[0]; $('cardIcon').textContent = c[1];
        $('cardBand').setAttribute('fill', c[2]); $('cardIcon').setAttribute('font-size', c[1].length > 1 ? 18 : 24);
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

  const play = (name) => {
    const a = A[name]; const kfs = a.k(); const T = {};
    for (const p in D) T[p] = [[0, S[p]]];
    for (const [t, o] of kfs) for (const p in o) T[p].push([t, o[p]]);
    for (const p in D) T[p].push([a.end, D[p]]);
    act = { T, start: performance.now(), end: a.end };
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
  const E = {};
  ['badger', 'lean', 'head', 'armL', 'armR', 'lid', 'card', 'tail', 'earL', 'earR', 'nose', 'mouth', 'shadow', 'eyes', 'happyEyes', 'sleepEyes', 'glow', 'spark', 'zz', 'notes', 'hearts', 'ex', 'chL', 'chR'].forEach((n) => { E[n] = $(n); });
  const lids = [...svg.querySelectorAll('.bd-lid')]; const pups = [...svg.querySelectorAll('.bd-pup')];
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  const draw = (now) => {
    if (act) {
      const t = now - act.start;
      for (const p in act.T) S[p] = sample(act.T[p], Math.min(t, act.end));
      if (t >= act.end) act = null;
    }
    // Act on its own only once the surprise page is showing.
    if (!act && !reduce && now > nextRandom && !root.classList.contains('in-intro')) play(POOL[Math.floor(Math.random() * POOL.length)]);
    let tx = P.x; let ty = P.y;
    if (now - P.t > 5000) { tx = 170 + Math.sin(now / 1700) * 90; ty = 200 + Math.sin(now / 2300) * 40; }
    P.lx += (tx - P.lx) * 0.12; P.ly += (ty - P.ly) * 0.12;
    const tr = S.track; const dx = (P.lx - 170) * tr; const dy = (P.ly - 200) * tr;
    if (now > blinkAt) { blink = 1; blinkAt = now + 2200 + Math.random() * 3200; if (Math.random() < 0.2) blinkAt = now + 260; }
    const bv = blink > 0 ? Math.abs(Math.cos((1 - blink) * Math.PI)) : 1; blink = Math.max(0, blink - 0.09);
    const idle = reduce ? 0 : 1; const br = Math.sin(now / 650) * 0.012 * idle;
    const sy = 1 + S.sy + br; const sx = 1 + S.sx - br * 0.5; const lean = S.lean + cl(dx / 90, -4, 4);
    E.badger.setAttribute('transform', `translate(${170 + S.bx} ${410 + S.by}) scale(${sx} ${sy})`);
    E.lean.setAttribute('transform', `rotate(${lean})`);
    E.shadow.setAttribute('rx', 82 * (1 - Math.min(0.5, -S.by / 180)));
    E.shadow.setAttribute('opacity', 0.1 * (1 - Math.min(0.6, -S.by / 150)));
    const hr = S.hr + cl(dx / 22, -12, 12) + Math.sin(now / 1900) * 1.2 * idle; const hx = cl(dx / 30, -7, 7); const hy = S.hy + cl(dy / 40, -5, 5);
    E.head.setAttribute('transform', `translate(${hx} ${-130 + hy}) rotate(${hr} 0 -10)`);
    E.armL.setAttribute('transform', `translate(-48 -112) rotate(${S.aL + Math.sin(now / 700) * 2 * idle})`);
    E.armR.setAttribute('transform', `translate(48 -112) rotate(${S.aR - Math.sin(now / 700) * 2 * idle})`);
    E.tail.setAttribute('transform', `translate(50 -46) rotate(${Math.sin(now / (S.happy > 0.5 ? 120 : 420)) * (S.happy > 0.5 ? 16 : 8) * idle})`);
    const tw = (now % 4200 < 220 ? Math.sin((now % 4200) / 220 * Math.PI) * 10 : 0) * idle;
    E.earL.setAttribute('transform', `translate(-70 -112) rotate(${-tw - S.ear * 10}) scale(${1 + S.ear * 0.12})`);
    E.earR.setAttribute('transform', `translate(70 -112) rotate(${S.ear * 10}) scale(${1 + S.ear * 0.12})`);
    const open = Math.max(0, S.eo * bv * (1 - S.happy) * (1 - S.sleep));
    for (const l of lids) l.setAttribute('transform', `scale(${S.es} ${S.es * Math.max(0.06, open)})`);
    const px = cl(dx / 14, -5, 5); const py = cl(dy / 16, -5, 5);
    for (const p of pups) p.setAttribute('transform', `translate(${px} ${py})`);
    E.eyes.setAttribute('opacity', open > 0.05 ? 1 : 0);
    E.happyEyes.setAttribute('opacity', S.happy > 0.5 && S.sleep < 0.5 ? 1 : 0);
    E.sleepEyes.setAttribute('opacity', S.sleep > 0.5 ? 1 : 0);
    E.nose.setAttribute('transform', `translate(0 -26) scale(${1 + S.nose + Math.sin(now / 90) * S.nose * 0.3} ${1 - S.nose * 0.3})`);
    E.mouth.setAttribute('ry', S.m * 9); E.mouth.setAttribute('rx', 6 + S.m * 3);
    const ch = 1 + S.cheek * 0.4;
    E.chL.setAttribute('transform', `translate(-62 -44) scale(${ch}) translate(62 44)`);
    E.chR.setAttribute('transform', `translate(62 -44) scale(${ch}) translate(-62 44)`);
    E.chL.setAttribute('opacity', 0.6 + S.cheek * 0.3); E.chR.setAttribute('opacity', 0.6 + S.cheek * 0.3);
    E.lid.setAttribute('transform', `rotate(${-75 * S.lid} 373 352)`);
    E.glow.setAttribute('opacity', S.glow);
    E.card.setAttribute('transform', `translate(${S.cx} ${S.cy}) rotate(${S.crot + Math.sin(now / 300) * S.spark * 3}) scale(${S.cs})`);
    E.card.setAttribute('opacity', S.cv);
    E.spark.setAttribute('opacity', S.spark * (0.6 + 0.4 * Math.sin(now / 120)));
    const fx = (n, v, amp, sp) => { E[n].setAttribute('opacity', v); E[n].setAttribute('transform', `translate(${S.bx} ${S.by * 0.5 + Math.sin(now / sp) * amp})`); };
    fx('zz', S.zz, 6, 500); fx('notes', S.notes, 8, 200); fx('hearts', S.hearts, 7, 260); fx('ex', S.ex, 4, 90);
  };

  if (reduce) { draw(performance.now()); return; }

  addEventListener('pointermove', (e) => point(e.clientX, e.clientY), { passive: true });
  addEventListener('pointerdown', (e) => point(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) point(t.clientX, t.clientY); }, { passive: true });
  E.badger.addEventListener('click', () => play(Math.random() < 0.7 ? 'carino' : 'sorpresa'));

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
