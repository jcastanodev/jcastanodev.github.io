// Hero "rift": the engineer layer cracks into jagged strips that fly away
// and reveal the design layer underneath. Few frames on purpose (steps()).
(() => {
  const rift = document.querySelector('[data-rift]');
  if (!rift) return;

  const eng = rift.querySelector('.eng');
  const box = rift.querySelector('.shards');
  const btn = rift.querySelector('.rift-btn');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = window.innerWidth < 600 ? 6 : 8;
  const POINTS = 7;

  // Shared jagged edges between strips, so the pieces fit together.
  const edges = [];
  for (let i = 0; i <= N; i++) {
    if (i === 0) { edges.push(null); continue; }
    if (i === N) { edges.push(null); continue; }
    const base = (i / N) * 100;
    const slope = (Math.random() * 10) - 5;
    const pts = [];
    for (let p = 0; p <= POINTS; p++) {
      const x = (p / POINTS) * 100;
      const jitter = p === 0 || p === POINTS ? 0 : (Math.random() * 5) - 2.5;
      pts.push([x, base + slope * (x / 100 - 0.5) + jitter]);
    }
    edges.push(pts);
  }

  const top = (i) => edges[i] ? edges[i] : [[0, -10], [100, -10]];
  const bottom = (i) => edges[i] ? edges[i] : [[0, 110], [100, 110]];
  const fmt = ([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`;

  for (let i = 0; i < N; i++) {
    const shard = document.createElement('div');
    shard.className = 'shard';
    shard.setAttribute('aria-hidden', 'true');
    const poly = [...top(i).map(fmt), ...bottom(i + 1).slice().reverse().map(fmt)];
    shard.style.clipPath = `polygon(${poly.join(', ')})`;
    const dir = i % 2 ? 1 : -1;
    shard.style.setProperty('--dx', `${dir * (40 + Math.random() * 50)}vw`);
    shard.style.setProperty('--dy', `${(Math.random() * 30) - 10}vh`);
    shard.style.setProperty('--r', `${dir * (2 + Math.random() * 8)}deg`);
    shard.style.setProperty('--d', `${Math.round(Math.random() * 240)}ms`);

    const copy = eng.cloneNode(true);
    copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    const h = copy.querySelector('h1');
    if (h) {
      const d = document.createElement('div');
      d.className = 'h1';
      d.innerHTML = h.innerHTML;
      h.replaceWith(d);
    }
    copy.inert = true;
    shard.appendChild(copy);
    box.appendChild(shard);
  }

  const label = () => {
    const broken = rift.classList.contains('broken') || rift.classList.contains('split');
    btn.textContent = broken ? btn.dataset.fix : btn.dataset.break;
    btn.setAttribute('aria-pressed', String(broken));
  };

  let timer;
  const breakIt = () => {
    clearTimeout(timer);
    if (reduce) {
      rift.classList.add('split');
      label();
      return;
    }
    rift.classList.add('cracking');
    timer = setTimeout(() => {
      rift.classList.remove('cracking');
      rift.classList.add('broken');
      label();
    }, 520);
  };

  const fix = () => {
    clearTimeout(timer);
    rift.classList.remove('cracking', 'broken', 'split');
    label();
  };

  document.documentElement.classList.add('js');
  btn.hidden = false;
  btn.addEventListener('click', () => {
    const broken = rift.classList.contains('broken') || rift.classList.contains('split');
    broken ? fix() : breakIt();
  });
  label();

  // Keyboard users reaching the design layer get it revealed.
  rift.querySelector('.design').addEventListener('focusin', () => {
    if (!rift.classList.contains('broken') && !rift.classList.contains('split')) breakIt();
  });

  // Auto-play once, after people have read the engineer profile.
  if (!reduce) {
    timer = setTimeout(breakIt, 1900);
  }
})();
