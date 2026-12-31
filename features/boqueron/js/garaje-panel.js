// Panel del garaje en la portada: nombre, barras, color y flechas. Mueve el <select id="vehiculo"> oculto, que es quien manda.
const $ = id => document.getElementById(id);
export const COLORES = [[0xff4a1c, 'naranja'], [0xf1efe8, 'blanco'], [0x15181c, 'negro'], [0x1f6bff, 'azul'], [0x7a2be0, 'morado'], [0xb6e021, 'lima'], [0xc4101f, 'rojo']];
/** Pinta un vehículo que tenga la malla `carroceria`. Devuelve false si no se puede (la XPulse trae el color en los vértices). */
export function pinta(veh, hex) { let m = null; veh.raiz.traverse(o => { if (o.isMesh && o.name === 'carroceria') m = o.material; }); if (!m) return false; if (hex !== null) m.color.setHex(hex); return true; }

export function crearGarajePanel({ vehiculos, actual, almacen }) {
  const sel = $('vehiculo'), clave = id => 'boqueron-color-' + id, guardado = id => { const v = almacen.lee(clave(id)); return v !== null && COLORES.some(c => c[0] === +v) ? +v : null; };
  $('gPuntos').innerHTML = vehiculos.map(() => '<span></span>').join('');
  $('gColores').innerHTML = COLORES.map(([c, n]) => `<button data-c="${c}" style="--c:#${c.toString(16).padStart(6, '0')}" aria-label="Color ${n}"></button>`).join('');
  const marca = () => { const c = guardado(sel.value); for (const b of $('gColores').children) b.setAttribute('aria-pressed', +b.dataset.c === c); };
  const mueve = n => { sel.selectedIndex = (sel.selectedIndex + n + vehiculos.length) % vehiculos.length; sel.dispatchEvent(new Event('change', { bubbles: true })); };
  $('gAnt').addEventListener('click', () => mueve(-1)); $('gSig').addEventListener('click', () => mueve(1));
  $('gColores').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; almacen.pon(clave(sel.value), b.dataset.c); pinta(actual(), +b.dataset.c); marca(); });
  return function muestra() { // al cargar y al cambiar de vehículo
    const v = actual(), i = vehiculos.findIndex(q => q.id === v.id), f = v.fis; $('gNombre').textContent = vehiculos[i].nombre; $('gClase').textContent = vehiculos[i].clase;
    for (const [id, n] of [['gAcel', f.acel / 12], ['gVel', f.vmax / 68], ['gAga', (f.agarre - 6) / 6], ['gFre', (f.freno - 6) / 7]]) $(id).style.setProperty('--n', Math.min(1, n).toFixed(2));
    [...$('gPuntos').children].forEach((s, k) => s.classList.toggle('si', k === i)); $('gColores').style.visibility = pinta(v, guardado(v.id)) ? '' : 'hidden'; marca();
  };
}
