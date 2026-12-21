// Photo stamp -> profile card. The card grows out of a white line drawn
// under the stamp, then widens into the panel; closing plays it backwards.
(() => {
  const trigger = document.querySelector('[data-ficha]');
  const source = document.querySelector('.ficha .card');
  if (!trigger || !source) return;
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.65, 0, .35, 1)';

  const dlg = document.createElement('dialog');
  dlg.className = 'fp';
  dlg.setAttribute('aria-labelledby', 'fp-title');
  dlg.innerHTML = '<div class="fp-shade"></div><div class="fp-panel"><div class="fp-body">'
    + '<h2 id="fp-title" class="sr"></h2><button type="button" class="fp-close">×</button></div></div>';
  const shade = dlg.querySelector('.fp-shade');
  const panel = dlg.querySelector('.fp-panel');
  const body = dlg.querySelector('.fp-body');
  const close = dlg.querySelector('.fp-close');
  dlg.querySelector('#fp-title').textContent = trigger.dataset.fichaTitle || '';
  close.setAttribute('aria-label', trigger.dataset.fichaClose || 'Close');

  const card = source.cloneNode(true);
  delete card.dataset.depth;
  card.removeAttribute('style');
  card.querySelectorAll('.tape').forEach((t) => t.remove());
  card.querySelectorAll('img').forEach((img) => img.removeAttribute('loading'));
  body.appendChild(card);
  document.body.appendChild(dlg);

  let busy = false;
  const px = (r) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });

  // Geometry: the line under the stamp, and the final centred panel.
  const geometry = () => {
    const s = trigger.getBoundingClientRect();
    const vw = window.innerWidth; const vh = window.innerHeight;
    const w = Math.min(1060, vw - 24);
    // Measure with the final 3px border (see .fp-panel.done), or it scrolls by 6px.
    panel.style.cssText = `left:0;top:0;width:${w}px;height:auto;border-width:3px;visibility:hidden`;
    const h = Math.min(panel.scrollHeight + panel.offsetHeight - panel.clientHeight, vh - 24);
    panel.style.cssText = '';
    const lx = s.left + s.width / 2 - 1;
    const ly = Math.min(s.bottom + 10, vh - 80);
    const lh = Math.max(60, Math.min(h, vh - ly - 16));
    return {
      dot: { x: lx, y: ly, w: 2, h: 0 },
      line: { x: lx, y: ly, w: 2, h: lh },
      full: { x: (vw - w) / 2, y: (vh - h) / 2, w, h },
    };
  };

  const frames = (g) => [
    { ...px(g.dot), backgroundColor: '#fff', borderWidth: '0px', boxShadow: '0 0 0 0 rgba(20,20,20,0)', offset: 0 },
    { ...px(g.line), backgroundColor: '#fff', borderWidth: '0px', boxShadow: '0 0 0 0 rgba(20,20,20,0)', offset: 0.38 },
    { ...px(g.full), backgroundColor: '#fbf8f1', borderWidth: '3px', boxShadow: '12px 12px 0 0 rgba(20,20,20,1)', offset: 1 },
  ];

  const settle = (g) => { Object.assign(panel.style, px(g)); };

  const open = async () => {
    if (busy || dlg.open) return;
    busy = true;
    root.classList.add('fp-open');
    dlg.showModal();
    const g = geometry();
    if (reduce) {
      settle(g.full); panel.classList.add('done');
      await dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }).finished;
    } else {
      body.style.opacity = '0';
      shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out', fill: 'forwards' });
      const a = panel.animate(frames(g), { duration: 1100, easing: EASE, fill: 'forwards' });
      await a.finished;
      settle(g.full); panel.classList.add('done'); a.cancel();
      panel.style.overflow = 'hidden'; // the slide-in would flash a scrollbar
      await body.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out', fill: 'forwards' }).finished;
      panel.style.overflow = '';
      body.style.opacity = '';
    }
    close.focus();
    busy = false;
  };

  const shut = async () => {
    if (busy || !dlg.open) return;
    busy = true;
    if (reduce) {
      await dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished;
    } else {
      panel.style.overflow = 'hidden';
      await body.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(14px)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished;
      const g = geometry();
      panel.classList.remove('done');
      shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-in', fill: 'forwards' });
      await panel.animate(frames(g).reverse().map((f, i) => ({ ...f, offset: [0, 0.62, 1][i] })), { duration: 1000, easing: EASE, fill: 'forwards' }).finished;
    }
    panel.getAnimations().forEach((a) => a.cancel());
    shade.getAnimations().forEach((a) => a.cancel());
    body.getAnimations().forEach((a) => a.cancel());
    panel.classList.remove('done'); panel.style.cssText = '';
    dlg.close();
    root.classList.remove('fp-open');
    trigger.focus();
    busy = false;
  };

  trigger.addEventListener('click', () => { void open(); });
  close.addEventListener('click', () => { void shut(); });
  shade.addEventListener('click', () => { void shut(); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); void shut(); });
})();
