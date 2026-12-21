// jcastanodev landing: scroll-driven "multiverse" break, pointer parallax,
// tilt, reveal on scroll and a lazy Three.js scene. No dependencies.
(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) root.classList.add('still');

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
    const ease = (t) => t * t * (3 - 2 * t);
    // Targets come from the scroll; the shown values glide toward them,
    // so the break moves smoothly even with a jumpy wheel or trackpad.
    let tg = 0; let tb = 0; let g = 0; let b = 0; let raf = 0;

    const paint = () => {
      stage.style.setProperty('--g', g.toFixed(4));
      stage.style.setProperty('--b', b.toFixed(4));
      // At the very top the page is a plain, clean template.
      stage.classList.toggle('cracking', g > 0.002 || b > 0);
      root.classList.toggle('in-intro', b < 0.999);
      sur.toggleAttribute('inert', b < 0.999);
    };
    const step = () => {
      raf = 0;
      g += (tg - g) * 0.16;
      b += (tb - b) * 0.16;
      if (Math.abs(tg - g) < 0.001) g = tg;
      if (Math.abs(tb - b) < 0.001) b = tb;
      paint();
      if (g !== tg || b !== tb) raf = requestAnimationFrame(step);
    };
    const measure = () => {
      const r = intro.getBoundingClientRect();
      const total = intro.offsetHeight - window.innerHeight;
      const p = clamp(-r.top / total);
      tg = ease(clamp(p / 0.6));
      tb = ease(clamp((p - 0.6) / 0.32));
      if (!raf) raf = requestAnimationFrame(step);
    };
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    g = tg; b = tb; paint();

    // Jump links to the surprise: skip straight past the intro.
    document.querySelectorAll('a[href="#sorpresa"]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: intro.offsetTop + intro.offsetHeight - window.innerHeight, behavior: 'auto' });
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

  /* ---------- 5. Kinetic type tied to the scroll ---------- */
  const kin = document.querySelector('.kin');
  if (kin) {
    let t = false;
    const k = () => {
      t = false;
      const r = kin.getBoundingClientRect();
      kin.style.setProperty('--k', ((window.innerHeight - r.top) * 0.6).toFixed(1));
    };
    window.addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(k); } }, { passive: true });
    k();
  }

  /* ---------- 6. Three.js scene, loaded only when it gets close ---------- */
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
