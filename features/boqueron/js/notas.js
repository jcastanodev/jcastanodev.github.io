// Notas de la versión en la portada. El contenido está en notas/versiones.js
import { VERSIONES } from '../notas/versiones.js';

const crea = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; if (texto) n.textContent = texto; return n; };
const dia = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const hora = d => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'a. m.' : 'p. m.'}`;
function cuando(iso) { // "hoy, 5:24 p. m.", "ayer, ..." o "el 28 de diciembre, ..."
  const d = new Date(iso), hoy = new Date(), dias = Math.round((dia(hoy) - dia(d)) / 864e5);
  if (dias === 0 || dias === 1) return `${dias ? 'ayer' : 'hoy'}, ${hora(d)}`;
  const fecha = d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', ...(d.getFullYear() !== hoy.getFullYear() && { year: 'numeric' }) });
  return `el ${fecha}, ${hora(d)}`;
}

function cambio(v, c) {
  const li = crea('li'); li.append(crea('p', '', c.texto));
  for (const { archivo, alt } of c.capturas ?? []) {
    const a = crea('a'), img = crea('img');
    a.href = img.src = new URL(`../notas/capturas/${v.version}/${archivo}`, import.meta.url).href; a.target = '_blank'; a.rel = 'noopener';
    img.alt = alt; img.loading = 'lazy'; a.append(img); li.append(a);
  }
  return li;
}
function tarjeta(v) {
  const t = crea('details', 'version'), s = crea('summary'), txt = crea('span'), ul = crea('ul'), f = cuando(v.fecha);
  txt.append(crea('b', '', `${v.version} · ${v.titulo}`), crea('small', '', f[0].toUpperCase() + f.slice(1)), crea('span', 'resumen', v.resumen));
  s.append(txt); ul.append(...v.cambios.map(c => cambio(v, c))); t.append(s, ul); return t;
}

const notas = document.getElementById('notas');
document.getElementById('nVer').textContent = `Notas de la versión ${VERSIONES[0].version}`;
const pinFecha = () => document.getElementById('nFecha').textContent = `Últimos cambios ${cuando(VERSIONES[0].fecha)}`;
pinFecha();
document.getElementById('nLista').append(...VERSIONES.map(tarjeta));
notas.addEventListener('toggle', pinFecha); // "hoy" puede haber pasado a "ayer"
notas.hidden = false;
