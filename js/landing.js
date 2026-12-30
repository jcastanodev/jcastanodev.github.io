// jcastanodev landing: "multiverse" break triggered by a scroll push, pointer parallax,
// tilt, reveal on scroll and a lazy Three.js scene. No dependencies.
(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) root.classList.add('still');

  /* ---------- 0. One top bar per section, each clipped to its section ---------- */
  // Styles live in landing.css ("Top bar per section"); no scroll listener needed.
  const bar = document.querySelector('.bar');
  if (bar && CSS.supports('clip-path', 'inset(0)')) {
    document.querySelectorAll('main > section').forEach((section) => {
      const layer = document.createElement('div');
      layer.className = 'bar-clip';
      layer.setAttribute('aria-hidden', 'true');
      const copy = document.createElement('div');
      copy.className = 'bar';
      copy.innerHTML = bar.innerHTML;
      copy.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; });
      layer.appendChild(copy);
      section.appendChild(layer);
    });
    bar.classList.add('bar-main');
    root.classList.add('bars');
  }

  // The social strip shows only at the top; the bars move up when it hides.
  const strip = () => root.classList.toggle('scrolled', window.scrollY > 4);
  window.addEventListener('scroll', strip, { passive: true });
  strip();

  /* ---------- 1. Generic page that breaks with the scroll ---------- */
  const intro = document.querySelector('[data-intro]');
  if (intro && !reduce) {
    const stage = intro.querySelector('.stage');
    const gen = stage.querySelector('.gen');
    const box = stage.querySelector('.shards');
    const cracks = stage.querySelector('.cracks');
    const N = window.innerWidth < 600 ? 6 : 8;
    const P = 7;

    // Jagged edges shared by neighbour strips so the pieces fit together.
    const edges = [null];
    for (let i = 1; i < N; i++) {
      const base = (i / N) * 100;
      const slope = (Math.random() * 12) - 6;
      const pts = [];
      for (let p = 0; p <= P; p++) {
        const x = (p / P) * 100;
        const j = p === 0 || p === P ? 0 : (Math.random() * 5) - 2.5;
        pts.push([x, base + slope * (x / 100 - 0.5) + j]);
      }
      edges.push(pts);
    }
    edges.push(null);
    const top = (i) => edges[i] || [[0, -10], [100, -10]];
    const bottom = (i) => edges[i] || [[0, 110], [100, 110]];
    const fmt = ([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`;

    for (let i = 0; i < N; i++) {
      const s = document.createElement('div');
      s.className = 'shard';
      const poly = [...top(i).map(fmt), ...bottom(i + 1).slice().reverse().map(fmt)];
      s.style.clipPath = `polygon(${poly.join(', ')})`;
      const dir = i % 2 ? 1 : -1;
      s.style.setProperty('--jx', `${dir * (4 + Math.random() * 10)}px`);
      s.style.setProperty('--dx', `${dir * (45 + Math.random() * 45)}vw`);
      s.style.setProperty('--dy', `${(Math.random() * 40) - 15}vh`);
      s.style.setProperty('--r', `${dir * (3 + Math.random() * 10)}deg`);
      const copy = gen.cloneNode(true);
      copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      s.appendChild(copy);
      box.appendChild(s);
    }

    // Crack lines drawn along the same edges.
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 1; i < N; i++) {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', 'M' + edges[i].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L'));
      path.setAttribute('pathLength', '1');
      cracks.appendChild(path);
    }

    root.classList.add('rift');
    const sur = intro.querySelector('.sur');
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
    const now = () => performance.now();

    // The break needs a push to start (pressure), then plays on its own.
    // state: 'whole' (generic page), 'play' (animating), 'broken' (surprise).
    const NEED = 320;          // how much scroll it takes to start
    const PEEK = 0.4;          // how far the glitch grows while pushing
    const DUR = 1200;          // length of the break, in ms
    const INTRO = 3000;        // from opening the page to the finished break, in ms
    let state = 'whole';
    let push = 0; let lastPush = 0; let dir = 1;
    let g = 0; let b = 0; let loop = 0;
    const hint = stage.querySelector('.hint');
    const AUTO = INTRO - DUR;  // breaks by itself, with the hint shaking until then (see .hint.calling)
    let autoTimer = 0;
    let lastWheel = 0; let movingWheel = 0; let swallow = false;

    const paint = () => {
      stage.style.setProperty('--g', g.toFixed(4));
      stage.style.setProperty('--b', b.toFixed(4));
      stage.classList.toggle('cracking', g > 0.002 || b > 0);
    };
    const settle = (s) => {
      state = s;
      const broken = s === 'broken';
      root.classList.toggle('in-intro', !broken);
      root.classList.toggle('locked', !broken);
      sur.toggleAttribute('inert', !broken);
      swallow = broken;
      hint.classList.remove('calling');
    };

    const play = (forward) => {
      state = 'play'; push = 0;
      clearTimeout(autoTimer);
      const g0 = g; const b0 = b; const t0 = now();
      const frame = () => {
        const t = clamp((now() - t0) / DUR);
        if (forward) {
          g = g0 + (1 - g0) * ease(clamp(t / 0.45));
          b = b0 + (1 - b0) * ease(clamp((t - 0.35) / 0.65));
        } else {
          b = b0 * (1 - ease(clamp(t / 0.6)));
          g = g0 * (1 - ease(clamp((t - 0.45) / 0.55)));
        }
        paint();
        if (t < 1) { loop = requestAnimationFrame(frame); return; }
        loop = 0;
        settle(forward ? 'broken' : 'whole');
      };
      cancelAnimationFrame(loop);
      loop = requestAnimationFrame(frame);
    };

    // While pushing, the glitch grows a little; let go and it fades back.
    const relax = () => {
      loop = 0;
      if (state === 'play') return;
      if (now() - lastPush > grace) push *= 0.9;
      if (push < 1) push = 0;
      const k = ease(clamp(push / NEED)) * PEEK;
      if (state === 'whole') g = k;
      else b = 1 - k;
      paint();
      if (push > 0) loop = requestAnimationFrame(relax);
    };
    // Keys come one press at a time, so they keep their push a little longer.
    let grace = 220;
    const add = (amount, d, held = 220) => {
      grace = held;
      if (state === 'play') return;
      if (d !== dir) { push = 0; dir = d; }
      push += amount; lastPush = now();
      if (push >= NEED) { play(state === 'whole'); return; }
      if (!loop) loop = requestAnimationFrame(relax);
    };
    const atTop = () => window.scrollY <= 1;

    const modal = () => root.classList.contains('fp-open');

    window.addEventListener('wheel', (e) => {
      if (modal()) return;
      const t = now();
      const unit = [1, 16, window.innerHeight][e.deltaMode] || 1;
      const dy = e.deltaY * unit;
      const gap = t - lastWheel; lastWheel = t;
      if (state === 'whole' || state === 'play') {
        e.preventDefault();
        if (state === 'whole' && dy > 0) add(dy, 1);
        return;
      }
      // Broken: let the momentum of the gesture that broke it die out first.
      if (swallow && gap < 220) { e.preventDefault(); return; }
      swallow = false;
      if (!atTop()) { movingWheel = t; return; }
      if (dy < 0 && t - movingWheel > 250) add(-dy, -1);
    }, { passive: false });

    let ty = null;
    window.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (ty === null || modal()) return;
      const y = e.touches[0].clientY; const dy = ty - y; ty = y;
      if (state === 'whole' || state === 'play') {
        e.preventDefault();
        if (state === 'whole' && dy > 0) add(dy * 2.4, 1);
        return;
      }
      if (atTop() && dy < 0) add(-dy * 2.4, -1);
    }, { passive: false });
    window.addEventListener('touchend', () => { ty = null; }, { passive: true });

    window.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || modal()) return;
      const down = { ArrowDown: 110, PageDown: 170, ' ': 170, End: NEED }[e.key];
      const up = { ArrowUp: 110, PageUp: 170, Home: NEED }[e.key];
      if (state === 'whole' || state === 'play') {
        if (down || up) e.preventDefault();
        if (state === 'whole' && down) add(down, 1, 700);
        return;
      }
      if (up && atTop()) add(up, -1, 700);
    });

    // Opened further down the page (or straight at #sorpresa): start broken.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (window.scrollY > 1 || location.hash === '#sorpresa') { g = 1; b = 1; paint(); settle('broken'); }
    else { paint(); settle('whole'); }

    // Left alone, the hint grows and shakes in place and the page breaks.
    // Only on the first visit to the intro, and only while the tab is visible.
    const whenVisible = (fn) => {
      if (!document.hidden) { fn(); return; }
      document.addEventListener('visibilitychange', () => whenVisible(fn), { once: true });
    };
    const fitHint = () => {
      const fit = (window.innerWidth * 0.88) / hint.offsetWidth;
      hint.style.setProperty('--big', Math.min(3, fit).toFixed(3));
    };
    whenVisible(() => {
      if (state !== 'whole') return;
      fitHint();
      window.addEventListener('resize', fitHint);
      // Web fonts load without blocking the first paint, so refit when they arrive.
      if (document.fonts) { document.fonts.ready.then(fitHint); document.fonts.addEventListener('loadingdone', fitHint); }
      hint.classList.add('calling');
      autoTimer = setTimeout(() => whenVisible(() => { if (state === 'whole') play(true); }), AUTO);
    });

    // Jump links to the surprise break it right away.
    document.querySelectorAll('a[href="#sorpresa"]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      if (state === 'whole') play(true);
    }));

    // Links inside the generic page that point to a section: break it first,
    // since the page is locked until then, and jump once it is broken.
    gen.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      if (state !== 'whole') return;
      play(true);
      const target = document.querySelector(a.hash);
      setTimeout(() => { swallow = false; if (target) target.scrollIntoView(); }, DUR + 60);
    }));
  }

  /* ---------- 2. Reveal on scroll ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('on'));
  }

  if (reduce) return;

  /* ---------- 3. Pointer parallax (desktop) ---------- */
  const fine = window.matchMedia('(pointer: fine)').matches;
  if (fine) {
    let raf = 0;
    window.addEventListener('pointermove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty('--mx', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        root.style.setProperty('--my', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    }, { passive: true });

    /* ---------- 4. Tilt on hover ---------- */
    document.querySelectorAll('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--tx', `${(((e.clientX - r.left) / r.width) - 0.5) * 10}deg`);
        el.style.setProperty('--ty', `${(((e.clientY - r.top) / r.height) - 0.5) * -10}deg`);
      });
      el.addEventListener('pointerleave', () => {
        el.style.removeProperty('--tx');
        el.style.removeProperty('--ty');
      });
    });
  }

  /* ---------- 5. Three.js scene, loaded only when it gets close ---------- */
  const build = document.querySelector('[data-3d]');
  const saveData = navigator.connection && navigator.connection.saveData;
  const canWebGL = (() => {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) { return false; }
  })();
  if (build && canWebGL && !saveData && 'IntersectionObserver' in window) {
    const near = new IntersectionObserver((entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      near.disconnect();
      import(new URL(build.dataset.src, document.baseURI).href).then((m) => m.start(build)).catch(() => {});
    }, { rootMargin: '600px 0px' });
    near.observe(build);
  }
})();
