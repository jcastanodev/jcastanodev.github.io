// Masonry collage built from data/collage.json, with a zoomable detail view.
// How to add a piece: assets/collage/README.md
(() => {
  const list = document.querySelector('[data-collage]');
  if (!list) return;
  const root = document.documentElement;
  const text = list.dataset;
  const lang = root.lang.startsWith('en') ? 'en' : 'es';
  const pick = (v) => (typeof v === 'string' ? v : (v && (v[lang] || v.es)) || '');
  const el = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  };
  const button = (className, label, content) => {
    const b = el('button', className, content);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.title = label;
    return b;
  };

  /* ---------- Detail view ---------- */
  const MIN = 1; const MAX = 5; const STEP = 0.5;
  const dlg = el('dialog', 'lb');
  const close = button('lb-close', text.close, '×');
  const stage = el('div', 'lb-stage');
  const img = el('img', 'lb-img');
  img.draggable = false;
  const tools = el('div', 'lb-tools');
  const out = button('', text.zoomOut, '−');
  const level = button('lb-level', text.zoomReset);
  const inn = button('', text.zoomIn, '+');
  const info = el('div', 'lb-info');
  const tag = el('span', 'lb-tag');
  const title = el('h3');
  title.id = 'lb-title';
  const note = el('p');
  const credit = el('p', 'lb-credit');
  const links = el('div', 'lb-links');
  stage.appendChild(img);
  tools.append(out, level, inn);
  info.append(tag, title, note, credit, links);
  dlg.append(close, tools, stage, info);
  dlg.setAttribute('aria-labelledby', title.id);
  document.body.appendChild(dlg);

  let scale = 1; let x = 0; let y = 0; let opener = null;

  const paint = () => {
    // Pan only as far as the image overflows the stage.
    const limit = (size, room) => Math.max(0, (size * scale - room) / 2);
    const mx = limit(img.offsetWidth, stage.clientWidth);
    const my = limit(img.offsetHeight, stage.clientHeight);
    x = Math.min(mx, Math.max(-mx, x));
    y = Math.min(my, Math.max(-my, y));
    img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    img.classList.toggle('zoomed', scale > MIN);
    level.textContent = `${Math.round(scale * 100)}%`;
    out.disabled = scale <= MIN;
    inn.disabled = scale >= MAX;
  };
  // Zoom keeping the point under (cx, cy) still; defaults to the centre.
  const zoom = (next, cx, cy) => {
    const to = Math.min(MAX, Math.max(MIN, next));
    const r = stage.getBoundingClientRect();
    const px = cx === undefined ? 0 : cx - (r.left + r.width / 2);
    const py = cy === undefined ? 0 : cy - (r.top + r.height / 2);
    x = px - (px - x) * (to / scale);
    y = py - (py - y) * (to / scale);
    scale = to;
    paint();
  };
  // Small pictures (most GIFs) are enlarged so they are not lost on screen.
  const fit = () => {
    const nw = img.naturalWidth; const nh = img.naturalHeight;
    if (!nw) return;
    img.style.width = '0';
    const k = Math.min(stage.clientWidth / nw, stage.clientHeight / nh, Math.max(1, 560 / Math.max(nw, nh)));
    img.style.width = `${Math.floor(nw * k)}px`;
  };
  const reset = () => { scale = 1; x = 0; y = 0; paint(); };
  const pan = (dx, dy) => { x += dx; y += dy; paint(); };

  const open = (item, trigger) => {
    opener = trigger;
    img.src = item.imagen;
    img.alt = pick(item.titulo);
    tag.textContent = item.de === 'nuestro' ? text.mine : text.seen;
    title.textContent = pick(item.titulo);
    note.textContent = pick(item.nota);
    note.hidden = !item.nota;
    credit.textContent = item.credito ? `${text.credit}: ${item.credito}` : '';
    credit.hidden = !item.credito;
    links.replaceChildren(...(item.enlaces || []).map((l) => {
      const a = el('a', 'lb-link', pick(l.texto) || l.url);
      a.href = l.url;
      if (/^https?:/.test(l.url)) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    }));
    root.classList.add('fp-open'); // locks the page and the intro gestures
    dlg.showModal();
    fit();
    reset();
    close.focus();
  };

  dlg.addEventListener('close', () => {
    root.classList.remove('fp-open');
    pointers.clear();
    if (opener) opener.focus();
  });
  // Anything that is not the image, a control or the caption closes it.
  dlg.addEventListener('click', (e) => {
    if (e.target === close || !e.target.closest('.lb-img, .lb-tools, .lb-info > :not(.lb-links), .lb-link')) dlg.close();
  });
  img.addEventListener('load', () => { fit(); reset(); });
  out.addEventListener('click', () => zoom(scale - STEP));
  inn.addEventListener('click', () => zoom(scale + STEP));
  level.addEventListener('click', reset);
  img.addEventListener('dblclick', (e) => zoom(scale > MIN ? MIN : 2.5, e.clientX, e.clientY));
  dlg.addEventListener('wheel', (e) => {
    if (e.target.closest('.lb-info')) return;
    e.preventDefault();
    zoom(scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY);
  }, { passive: false });
  dlg.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser zoom alone
    const keys = {
      '+': () => zoom(scale + STEP),
      '=': () => zoom(scale + STEP),
      '-': () => zoom(scale - STEP),
      0: reset,
      ArrowLeft: () => pan(60, 0),
      ArrowRight: () => pan(-60, 0),
      ArrowUp: () => pan(0, 60),
      ArrowDown: () => pan(0, -60),
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
  });

  // Drag to pan, two fingers to pinch.
  const pointers = new Map();
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
  };
  img.addEventListener('pointerdown', (e) => {
    img.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  img.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const before = pointers.size === 2 ? spread() : null;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) {
      const after = spread();
      zoom(scale * (after.d / before.d), after.cx, after.cy);
    } else {
      pan(e.clientX - last.x, e.clientY - last.y);
    }
  });
  const lift = (e) => pointers.delete(e.pointerId);
  img.addEventListener('pointerup', lift);
  img.addEventListener('pointercancel', lift);
  window.addEventListener('resize', () => { if (dlg.open) { fit(); paint(); } });

  /* ---------- The collage ---------- */
  const FIRST = 10; const MORE = 8;
  let items = []; let shown = 0; let columns = []; let heights = [];
  const more = el('button', 'col-more', text.more);
  more.type = 'button';
  more.hidden = true;
  list.after(more);

  const card = (item) => {
    const b = el('button', 'col-item');
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    const pic = el('img');
    if (item.ancho && item.alto) { pic.width = item.ancho; pic.height = item.alto; }
    pic.loading = 'lazy';
    pic.alt = '';
    pic.src = item.imagen;
    b.append(pic, el('span', 'col-name', pick(item.titulo)));
    b.addEventListener('click', () => open(item, b));
    return b;
  };

  // Each piece goes to the shortest column, so "see more" never moves the others.
  const place = (item) => {
    const i = heights.indexOf(Math.min(...heights));
    item.node = item.node || card(item);
    columns[i].appendChild(item.node);
    heights[i] += (item.alto && item.ancho ? item.alto / item.ancho : 1) + 0.06;
  };
  const count = () => (list.clientWidth < 600 ? 2 : Math.min(4, Math.floor(list.clientWidth / 230)));
  const layout = () => {
    columns = Array.from({ length: count() }, () => el('div', 'col-column'));
    heights = columns.map(() => 0);
    list.replaceChildren(...columns);
    items.slice(0, shown).forEach(place);
  };
  const reveal = (n) => {
    const fresh = items.slice(shown, shown + n);
    shown += fresh.length;
    fresh.forEach(place);
    more.hidden = shown >= items.length;
    return fresh;
  };
  more.addEventListener('click', () => {
    const [first] = reveal(MORE);
    if (first) first.node.focus({ preventScroll: true });
  });
  window.addEventListener('resize', () => { if (items.length && count() !== columns.length) layout(); });

  fetch(list.dataset.collage, { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(`collage: ${r.status}`); return r.json(); })
    .then((data) => { items = data; layout(); reveal(FIRST); })
    .catch((err) => {
      console.error(err);
      list.appendChild(el('p', 'col-error', text.error));
    });
})();
