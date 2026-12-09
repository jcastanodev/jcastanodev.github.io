/* jcastanodev shop — buscador, precios con margen, pedidos y WhatsApp.
   Ajustes en settings.json. Catálogo en data/catalog.json (generado). Destacados en data/products.json. */
(() => {
  const BASE = '/features/shop';
  const app = document.getElementById('app');
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin storage */ } },
  };

  let S, CAT, PROD, BY_ID, BY_SLUG;

  // ---------- Precios ----------
  const fmt = (n) => '$' + Math.round(n).toLocaleString('es-CO');
  const roundUp = (n) => Math.ceil(n / S.redondeo) * S.redondeo;
  function pctFor(costo, item) {
    const p = item && PROD_BY_ID(item.id);
    if (p && typeof p.margen === 'number') return p.margen;
    const t = S.ganancia.tramos.find((t) => t.hasta == null || costo <= t.hasta);
    return t ? t.porcentaje : 15;
  }
  // rebaja: 0–100 (% de la ganancia que se descuenta)
  function precio(item, rebaja = 0) {
    if (!item || !item.costo) return null;
    const costo = item.costo;
    const pct = pctFor(costo, item);
    const base = Math.max(costo * pct / 100, S.ganancia.minimoPorUnidad);
    const precioBase = roundUp(costo + base);
    let ganancia = precioBase - costo;
    if (rebaja > 0) ganancia = Math.max(ganancia * (1 - rebaja / 100), S.ganancia.pisoTrasRebaja);
    const venta = rebaja > 0 ? roundUp(costo + ganancia) : precioBase;
    return { costo, pct, venta, ganancia: venta - costo, precioBase };
  }
  const PROD_BY_ID = (id) => { const it = BY_ID && BY_ID[id]; return it && it.destacado ? BY_SLUG[it.destacado] : null; };

  // ---------- Links y WhatsApp ----------
  const linkFor = (item) => location.origin + (item.destacado ? `${BASE}/${item.destacado}/` : `${BASE}/item/?id=${encodeURIComponent(item.id)}`);
  const titleFor = (item) => (item.destacado && BY_SLUG[item.destacado]?.titulo) || item.nombre;
  const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  const wa = (text, to = S.whatsapp) => `https://wa.me/${to || ''}?text=${encodeURIComponent(text)}`;
  const waAny = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;
  function toast(msg) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Copiado ✓'); }
    catch { prompt('Copia el texto:', text); }
  }
  const imgOf = (item) => (item.destacado && BY_SLUG[item.destacado]?.imagen) || null;

  // ---------- Carga ----------
  async function load() {
    const get = (p) => fetch(`${BASE}/${p}`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(p); return r.json(); });
    [S, CAT, PROD] = await Promise.all([get('settings.json'), get('data/catalog.json'), get('data/products.json')]);
    BY_ID = Object.fromEntries(CAT.map((c) => [c.id, c]));
    BY_SLUG = Object.fromEntries(PROD.map((p) => [p.slug, p]));
  }

  // =====================================================================
  //  VISTA DUEÑO: buscador + pedido con rebaja
  // =====================================================================
  function viewDueno() {
    const KEY = 'shop-pedido-dueno';
    // Por defecto: modo cliente (sin costos/ganancia). El gesto secreto activa el modo dueño y dura la sesión de la pestaña.
    const MODO = 'shop-modo-dueno';
    let cli = (() => { try { return sessionStorage.getItem(MODO) !== '1'; } catch { return true; } })();
    let pedido = store.get(KEY, { items: [], rebaja: 0, ciudad: S.envio.gratisEn[0] });
    let q = '', cat = 'Todas', soloPrecio = false, soloDest = false;
    const cats = ['Todas', ...new Set(CAT.map((c) => c.categoria))];
    const tramos = S.ganancia.tramos.map((t) => `${t.porcentaje}%${t.hasta ? ' ≤' + fmt(t.hasta) : ' resto'}`).join(' · ');

    app.innerHTML = `<div class="wrap">
      <div class="top" id="top"></div>
      <div class="layout">
        <main>
          <div class="search"><input id="q" type="search" placeholder="Buscar: monitor 24, epson, router, cámara…" autocomplete="off" autofocus>
            <select id="f-cat">${cats.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
          <div class="filters" id="f-extra">
            <button data-k="dest">★ Destacados</button><button data-k="precio">Solo con precio</button>
          </div>
          <div class="count" id="count"></div>
          <div class="res" id="res"></div>
        </main>
        <aside class="order" id="order"></aside>
      </div>
    </div>`;

    const save = () => store.set(KEY, pedido);

    function renderTop() {
      document.title = cli ? 'Shop · catálogo | jcastanodev' : 'Shop · panel de ventas | jcastanodev';
      $('#top').innerHTML = `<div><h1 id="ttl">Shop <span>·</span> ${cli ? 'catálogo' : 'panel de ventas'}</h1>
          <p>${cli ? `${CAT.length} productos · 🚚 entrega gratis en ${esc(S.envio.gratisEn.join(', '))}` : `${CAT.length} productos del listado · ${PROD.length} destacados con página propia`}</p></div>
        ${cli ? '' : `<div class="cfg">ganancia: <b>${tramos}</b><br>mínimo/unidad <b>${fmt(S.ganancia.minimoPorUnidad)}</b> · piso tras rebaja <b>${fmt(S.ganancia.pisoTrasRebaja)}</b> · redondeo <b>${fmt(S.redondeo)}</b></div>`}`;
    }
    function toggleModo() {
      cli = !cli;
      try { cli ? sessionStorage.removeItem(MODO) : sessionStorage.setItem(MODO, '1'); } catch { /* sin storage */ }
      renderTop(); renderList(); renderOrder();
    }
    // Gesto: 5 toques seguidos en el título, o Ctrl + Alt + C
    let taps = 0, tapT = 0;
    $('#top').addEventListener('click', (e) => {
      if (!e.target.closest('#ttl')) return;
      const now = Date.now(); taps = now - tapT < 700 ? taps + 1 : 1; tapT = now;
      if (taps >= 5) { taps = 0; toggleModo(); }
    });
    if (!window._shopKey) {
      window._shopKey = true;
      document.addEventListener('keydown', (e) => { if (e.ctrlKey && e.altKey && e.code === 'KeyC') { e.preventDefault(); toggleModo(); } });
    }
    const add = (id) => { const it = pedido.items.find((i) => i.id === id); it ? it.qty++ : pedido.items.push({ id, qty: 1 }); save(); renderOrder(); toast('Agregado al pedido'); };

    function renderList() {
      const tokens = norm(q).split(/\s+/).filter(Boolean);
      const list = CAT.filter((c) => {
        if (cat !== 'Todas' && c.categoria !== cat) return false;
        if (soloPrecio && !c.costo) return false;
        if (soloDest && !c.destacado) return false;
        if (!tokens.length) return true;
        const p = c.destacado ? BY_SLUG[c.destacado] : null;
        const hay = norm([c.nombre, c.categoria, p?.titulo, p?.marca, ...(p?.tags || [])].join(' '));
        return tokens.every((t) => hay.includes(t));
      }).sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0));
      $('#count').textContent = `${list.length} resultado${list.length === 1 ? '' : 's'}`;
      $('#res').innerHTML = list.slice(0, 200).map((c) => {
        const pr = precio(c), im = imgOf(c);
        return `<div class="row ${c.destacado ? 'dest' : ''}">
          <div class="th ${im ? '' : 'no'}">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : '📦'}</div>
          <div class="nm"><b>${c.destacado ? '★ ' : ''}${esc(titleFor(c))}</b>
            <small>${esc(c.categoria)}${c.destacado ? ` · <a href="${BASE}/${c.destacado}/" target="_blank">/${esc(c.destacado)}</a>` : ''}</small>
            <div class="money">${pr && cli ? `<span class="p">${fmt(pr.venta)}</span>` : pr
              ? `<span class="c">costo ${fmt(pr.costo)}</span><span class="g">+${fmt(pr.ganancia)} (${Math.round(pr.ganancia / pr.costo * 100)}%)</span><span class="p">venta ${fmt(pr.venta)}</span>`
              : '<span class="chip warn">sin precio · cotizar</span>'}</div>
          </div>
          <div class="act">
            <button class="btn sm" data-add="${esc(c.id)}">+ Pedido</button>
            <button class="btn sm" data-link="${esc(c.id)}">🔗 Link</button>
            <a class="btn sm wa" target="_blank" rel="noopener" href="${waAny(fill(S.mensajes.cotizacionDueno, {
              items: `• ${titleFor(c)} — ${pr ? fmt(pr.venta) : 'a cotizar'}`, total: pr ? fmt(pr.venta) : 'a cotizar',
            }) + '\n' + linkFor(c))}">WA</a>
          </div>
        </div>`;
      }).join('') + (list.length > 200 ? `<p class="mut">Mostrando 200 de ${list.length}. Afina la búsqueda.</p>` : '');
    }

    function renderOrder() {
      const r = pedido.rebaja || 0;
      const lines = pedido.items.map((i) => ({ ...i, it: BY_ID[i.id] })).filter((l) => l.it);
      let costo = 0, venta = 0, ganancia = 0, base = 0, pendientes = 0;
      const rows = lines.map((l) => {
        const p = precio(l.it, r), p0 = precio(l.it, 0);
        if (p) { costo += p.costo * l.qty; venta += p.venta * l.qty; ganancia += p.ganancia * l.qty; base += p0.venta * l.qty; } else pendientes++;
        return `<div class="oi"><div>${esc(titleFor(l.it))}
            <div class="q"><button data-dec="${esc(l.id)}">−</button><span class="mono">${l.qty}</span><button data-inc="${esc(l.id)}">+</button></div></div>
          <div class="pr">${!p ? 'a cotizar' : cli ? `${fmt(p.venta)} c/u${l.qty > 1 ? `<br><span class="mut">${fmt(p.venta * l.qty)}</span>` : ''}` : `${r ? `<s>${fmt(p0.venta)}</s><br>` : ''}${fmt(p.venta)} c/u<br><span class="mut">+${fmt(p.ganancia)}</span>`}</div></div>`;
      }).join('');
      const msgItems = lines.map((l) => { const p = precio(l.it, r); return `• ${l.qty} x ${titleFor(l.it)} — ${p ? fmt(p.venta * l.qty) : 'a cotizar'}`; }).join('\n');
      const msg = fill(S.mensajes.cotizacionDueno, { items: msgItems, total: fmt(venta) + (pendientes ? ' + ítems a cotizar' : '') });
      $('#order').innerHTML = `<h2>Pedido <button class="btn sm" id="clr" ${lines.length ? '' : 'disabled'}>Vaciar</button></h2>
        ${lines.length ? rows : '<div class="empty">Busca productos y toca “+ Pedido”.</div>'}
        ${cli ? '' : `<div class="reb"><label>Rebaja sobre tu ganancia <b>${r}%</b></label><input type="range" id="reb" min="0" max="100" step="5" value="${r}"></div>`}
        <div class="tot">
          ${cli ? '' : `<span>Costo proveedor</span><span>${fmt(costo)}</span>
          <span>Tu ganancia</span><span class="g">${fmt(ganancia)}</span>
          ${r ? `<span>Ahorro del cliente</span><span>${fmt(base - venta)}</span>` : ''}`}
          <span>${cli ? 'Total' : 'Total cliente'}</span><span class="big">${fmt(venta)}</span>
        </div>
        ${pendientes ? `<p class="note">${cli ? `${pendientes} producto(s) con precio por confirmar.` : `${pendientes} ítem(s) sin precio: confirma con el proveedor antes de enviar.`}</p>` : ''}
        <div class="btns">
          <a class="btn wa big ${lines.length ? '' : 'dis'}" target="_blank" rel="noopener" href="${waAny(msg)}">Enviar cotización por WhatsApp</a>
          <button class="btn" id="cp" ${lines.length ? '' : 'disabled'}>Copiar cotización</button>
        </div>`;
      if ($('#reb')) $('#reb').oninput = (e) => { pedido.rebaja = +e.target.value; save(); renderOrder(); };
      $('#clr').onclick = () => { pedido.items = []; pedido.rebaja = 0; save(); renderOrder(); };
      $('#cp').onclick = () => copy(msg);
    }

    $('#q').addEventListener('input', (e) => { q = e.target.value; renderList(); });
    $('#f-cat').onchange = (e) => { cat = e.target.value; renderList(); };
    $('#f-extra').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === 'dest') soloDest = !soloDest; else soloPrecio = !soloPrecio; b.classList.toggle('on'); renderList(); };
    $('#res').onclick = (e) => {
      const a = e.target.closest('[data-add]'); if (a) return add(a.dataset.add);
      const l = e.target.closest('[data-link]'); if (l) return copy(linkFor(BY_ID[l.dataset.link]));
    };
    $('#order').addEventListener('click', (e) => {
      const i = e.target.closest('[data-inc]'), d = e.target.closest('[data-dec]');
      if (!i && !d) return;
      const id = (i || d).dataset.inc || (i || d).dataset.dec;
      const it = pedido.items.find((x) => x.id === id); if (!it) return;
      it.qty += i ? 1 : -1; if (it.qty <= 0) pedido.items = pedido.items.filter((x) => x !== it);
      save(); renderOrder();
    });
    renderTop(); renderList(); renderOrder();
  }

  // =====================================================================
  //  VISTA CLIENTE: página de un producto (destacado o cualquier ítem)
  // =====================================================================
  function viewProducto() {
    const slug = app.dataset.slug;
    const id = new URLSearchParams(location.search).get('id');
    const item = slug ? CAT.find((c) => c.destacado === slug) : BY_ID[id];
    if (!item) { app.innerHTML = `<div class="wrap"><p class="loading">Producto no encontrado. <a href="https://wa.me/${S.whatsapp}">Escríbeme por WhatsApp</a></p></div>`; return; }
    const p = item.destacado ? BY_SLUG[item.destacado] : null;
    const pr = precio(item);
    const KEY = 'shop-pedido-cliente';
    let cart = store.get(KEY, []);
    let qty = 1;
    let ciudad = store.get('shop-ciudad', S.envio.gratisEn[0]);
    const titulo = titleFor(item);
    if (!slug) document.title = `${titulo} | jcastanodev shop`;
    const ciudades = [...S.envio.gratisEn, 'Otra ciudad'];
    const others = PROD.filter((x) => x.slug !== item.destacado).slice(0, 8);

    app.innerHTML = `<div class="wrap">
      <div class="brand"><a href="https://jcastanodev.github.io/">jcastano<span>dev</span> · shop</a><span class="chip acc">🚚 Envío gratis</span></div>
      <div class="pd">
        <div class="ph ${p?.imagen ? '' : 'no'}">${p?.imagen ? `<img src="${esc(p.imagen)}" alt="${esc(titulo)}">` : '📦'}</div>
        <div>
          <span class="chip">${esc(p?.marca || item.categoria)}</span>
          <h1>${esc(titulo)}</h1>
          ${p?.modelo ? `<div class="meta">Modelo ${esc(p.modelo)}</div>` : ''}
          ${p?.resumen ? `<p class="lead">${esc(p.resumen)}</p>` : '<p class="lead"></p>'}
          <div class="price">${pr
            ? `<div class="val">${fmt(pr.venta)}</div>
               ${S.publico.mostrarDesglose ? `<div class="bd"><span>${esc(S.publico.etiquetaCosto)}</span><span>${fmt(pr.costo)}</span><span>${esc(S.publico.etiquetaGanancia)}</span><span>${fmt(pr.ganancia)}</span></div>` : ''}`
            : `<div class="val q">Precio a cotizar</div><div class="note">Escríbeme y te confirmo precio y disponibilidad hoy mismo.</div>`}</div>
          <div class="ship">🚚<div><b>Entrega gratis en ${esc(S.envio.gratisEn.join(', '))}</b><small>${esc(S.envio.otrasCiudades)}</small></div></div>
          <div class="buy">
            <div class="qty"><button id="m">−</button><span id="qv">1</span><button id="p">+</button></div>
            <select id="city">${ciudades.map((c) => `<option ${c === ciudad ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          </div>
          <div class="cta">
            <a class="btn wa big" id="buy" target="_blank" rel="noopener">${pr ? 'Pedir por WhatsApp' : 'Cotizar por WhatsApp'}</a>
            ${pr ? '<button class="btn" id="add">+ Agregar a un pedido con varios productos</button>' : ''}
          </div>
          <p class="note">${esc(S.publico.garantia)}</p>
        </div>
      </div>
      ${p?.specs?.length ? `<div class="specs"><h2>Características</h2><ul>${p.specs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
      ${others.length ? `<div class="more"><h2>También te puede interesar</h2><div class="grid">${others.map((o) => {
        const it = CAT.find((c) => c.destacado === o.slug); const op = precio(it);
        return `<a class="card" href="${BASE}/${o.slug}/"><div class="im"><img src="${esc(o.imagen)}" alt="" loading="lazy"></div><b>${esc(o.titulo)}</b><span class="pp ${op ? '' : 'q'}">${op ? fmt(op.venta) : 'A cotizar'}</span></a>`;
      }).join('')}</div></div>` : ''}
      <div class="foot">Precios en pesos colombianos, sujetos a disponibilidad. · <a href="https://wa.me/${S.whatsapp}">WhatsApp ${S.whatsapp.replace(/^57/, '')}</a></div>
    </div>
    <div class="cartbar" id="cartbar"><div class="cartlist" id="cartlist"></div><div class="in"><button class="carttgl" id="carttgl" aria-expanded="false"><span id="cartinfo"></span><span class="arr">▴</span></button><div class="cartbtns"><button class="btn sm" id="cartclr">Vaciar</button><a class="btn wa" id="cartsend" target="_blank" rel="noopener">Enviar pedido</a></div></div></div>`;

    const updBuy = () => {
      const tpl = pr ? S.mensajes.pedirProducto : S.mensajes.cotizarProducto;
      $('#buy').href = wa(fill(tpl, { producto: titulo, cantidad: qty, precio: pr ? fmt(pr.venta * qty) : '', ciudad, link: location.href.split('#')[0] }));
      $('#qv').textContent = qty;
    };
    const updCart = () => {
      store.set(KEY, cart);
      const lines = cart.map((c) => ({ ...c, it: BY_ID[c.id] })).filter((l) => l.it && precio(l.it));
      const bar = $('#cartbar'); bar.classList.toggle('on', lines.length > 0);
      if (!lines.length) { bar.classList.remove('open'); return; }
      const total = lines.reduce((s, l) => s + precio(l.it).venta * l.qty, 0);
      const n = lines.reduce((s, l) => s + l.qty, 0);
      $('#cartinfo').innerHTML = `Tu pedido: ${n} producto${n === 1 ? '' : 's'} · <b>${fmt(total)}</b> <u>${bar.classList.contains('open') ? 'Ocultar' : 'Ver'} detalle</u>`;
      $('#cartlist').innerHTML = lines.map((l) => {
        const v = precio(l.it).venta, im = imgOf(l.it);
        return `<div class="ci">
          <div class="th ${im ? '' : 'no'}">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : '📦'}</div>
          <div class="nm"><a href="${esc(linkFor(l.it))}">${esc(titleFor(l.it))}</a><small>${fmt(v)} c/u</small></div>
          <div class="qty sm"><button data-dec="${esc(l.id)}" aria-label="Quitar uno">−</button><span>${l.qty}</span><button data-inc="${esc(l.id)}" aria-label="Agregar uno">+</button></div>
          <b>${fmt(v * l.qty)}</b>
          <button class="rm" data-rm="${esc(l.id)}" aria-label="Eliminar">✕</button>
        </div>`;
      }).join('');
      const items = lines.map((l) => `• ${l.qty} x ${titleFor(l.it)} — ${fmt(precio(l.it).venta * l.qty)}`).join('\n');
      $('#cartsend').href = wa(fill(S.mensajes.pedidoVarios, { items, total: fmt(total), ciudad }));
    };
    $('#m').onclick = () => { qty = Math.max(1, qty - 1); updBuy(); };
    $('#p').onclick = () => { qty++; updBuy(); };
    $('#city').onchange = (e) => { ciudad = e.target.value; store.set('shop-ciudad', ciudad); updBuy(); updCart(); };
    if ($('#add')) $('#add').onclick = () => { const c = cart.find((x) => x.id === item.id); c ? (c.qty += qty) : cart.push({ id: item.id, qty }); updCart(); toast('Agregado a tu pedido'); };
    $('#cartclr').onclick = () => { cart = []; updCart(); };
    $('#carttgl').onclick = () => { const o = $('#cartbar').classList.toggle('open'); $('#carttgl').setAttribute('aria-expanded', o); updCart(); };
    $('#cartlist').onclick = (e) => {
      const b = e.target.closest('[data-inc],[data-dec],[data-rm]'); if (!b) return;
      const id = b.dataset.inc || b.dataset.dec || b.dataset.rm;
      const c = cart.find((x) => x.id === id); if (!c) return;
      c.qty += b.dataset.inc ? 1 : b.dataset.dec ? -1 : -c.qty;
      if (c.qty <= 0) cart = cart.filter((x) => x !== c);
      updCart();
    };
    updBuy(); updCart();
  }

  load().then(() => (app.dataset.view === 'dueno' ? viewDueno() : viewProducto()))
    .catch((e) => { app.innerHTML = `<div class="wrap"><p class="loading">No se pudo cargar la tienda (${esc(e.message)}).</p></div>`; });
})();
