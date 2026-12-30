// Boquerón floating card: slides in from the right and climbs to the top corner,
// hides itself into a side tab when its timer ends, and remembers the choice for the session.
//   sessionStorage 'boqueron-pop': 'off' = closed by the visitor, 'min' = only the tab.
(() => {
  const KEY = 'boqueron-pop';
  const SECONDS = 12;
  const DELAY = 700;
  const read = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
  const save = (v) => { try { sessionStorage.setItem(KEY, v); } catch { /* private mode: works without memory */ } };
  const state = read();
  if (state === 'off') return;

  const en = document.documentElement.lang === 'en';
  const T = en ? {
    label: 'Boquerón game', title: 'Here for Boquerón?', text: 'Ride up the helical bridge. Free, in your browser.',
    play: 'Play now', close: 'Close and don’t show again', min: 'Minimize', open: 'Open the Boquerón game card',
    left: (n) => `Hides in ${n} s`, paused: 'Paused',
  } : {
    label: 'Juego de Boquerón', title: '¿Vienes por Boquerón?', text: 'Sube el helicoidal en moto. Gratis, en tu navegador.',
    play: 'Jugar ahora', more: 'Conocer el proyecto', close: 'Cerrar y no volver a mostrar', min: 'Minimizar', open: 'Abrir la tarjeta del juego de Boquerón',
    left: (n) => `Se oculta en ${n} s`, paused: 'En pausa',
  };

  const pop = document.createElement('aside');
  pop.className = 'bq';
  pop.setAttribute('aria-label', T.label);
  pop.innerHTML = `
    <div class="bq-card" id="bq-card" hidden>
      <div class="bq-top">
        <span class="bq-time" aria-hidden="true"></span>
        <button class="bq-min" type="button" aria-label="${T.min}" title="${T.min}" hidden><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 15h12" /></svg></button>
        <button class="bq-close" type="button" aria-label="${T.close}" title="${T.close}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button>
      </div>
      <div class="bq-bar" aria-hidden="true"><i></i></div>
      <div class="bq-body">
        <img src="/assets/collage/boqueron.webp" alt="" />
        <div>
          <p class="bq-title">${T.title}</p>
          <p class="bq-text">${T.text}</p>
        </div>
      </div>
      <div class="bq-links">
        <a class="bq-play" href="/features/boqueron/">${T.play}</a>
        ${T.more ? `<a class="bq-more" href="/blog/juego-de-motos-boqueron.html">${T.more}</a>` : ''}
      </div>
    </div>
    <button class="bq-tab" type="button" aria-expanded="false" aria-controls="bq-card" aria-label="${T.open}" hidden><span aria-hidden="true">Boquerón</span></button>`;
  const $ = (s) => pop.querySelector(s);
  const card = $('.bq-card');
  const tab = $('.bq-tab');
  const min = $('.bq-min');
  const time = $('.bq-time');
  const fill = $('.bq-bar i');

  /* ---------- Timer (first showing only) ---------- */
  let left = SECONDS * 1000;
  let last = 0;
  let raf = 0;
  let hover = false;
  let focus = false;
  const tick = (now) => {
    const paused = hover || focus;
    // Capped, so coming back from another browser tab does not eat the whole countdown.
    if (last && !paused) left -= Math.min(now - last, 100);
    last = now;
    const label = paused ? T.paused : T.left(Math.max(1, Math.ceil(left / 1000)));
    if (time.textContent !== label) time.textContent = label;
    fill.style.transform = `scaleX(${Math.max(0, left / (SECONDS * 1000))})`;
    if (left <= 0) { minimize(); return; }
    raf = requestAnimationFrame(tick);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  /* ---------- States ---------- */
  // Runs once the exit animation ends, or right away when there is none.
  const leave = (then) => {
    card.className = 'bq-card bq-out';
    Promise.allSettled(card.getAnimations().map((a) => a.finished)).then(then);
  };
  function minimize(byHand) {
    stop();
    save('min');
    leave(() => {
      card.hidden = true;
      tab.hidden = false;
      tab.setAttribute('aria-expanded', 'false');
      if (byHand) tab.focus({ preventScroll: true });
    });
  }
  const expand = () => {
    // Opened on purpose: no countdown, and it can be minimized again.
    pop.classList.add('bq-kept');
    min.hidden = false;
    tab.hidden = true;
    tab.setAttribute('aria-expanded', 'true');
    card.className = 'bq-card bq-back';
    card.hidden = false;
    min.focus({ preventScroll: true });
  };
  const dismiss = () => {
    stop();
    save('off');
    leave(() => pop.remove());
  };

  $('.bq-close').addEventListener('click', dismiss);
  min.addEventListener('click', () => minimize(true));
  tab.addEventListener('click', expand);
  // Whoever goes to the game or the article has seen it: only the tab when they return.
  $('.bq-links').addEventListener('click', () => save('min'));
  card.addEventListener('pointerenter', (e) => { hover = e.pointerType === 'mouse'; });
  card.addEventListener('pointerleave', () => { hover = false; });
  card.addEventListener('focusin', (e) => { focus = e.target.matches(':focus-visible'); });
  card.addEventListener('focusout', () => { focus = false; });
  // The intro listens to the keyboard on window: keep Space and Enter for these buttons.
  pop.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape' && !card.hidden) { if (min.hidden) dismiss(); else minimize(true); }
  });

  document.body.appendChild(pop);
  if (state === 'min') { tab.hidden = false; return; }
  setTimeout(() => {
    time.textContent = T.left(SECONDS);
    card.classList.add('bq-in');
    card.hidden = false;
    Promise.allSettled(card.getAnimations().map((a) => a.finished)).then(() => { if (!card.hidden && !raf && read() !== 'off') raf = requestAnimationFrame(tick); });
  }, DELAY);
})();
