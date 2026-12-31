// Subdivisión: node features/boqueron/pruebas/suave.mjs (descarga three del CDN la primera vez a la carpeta temporal)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const dir = path.join(os.tmpdir(), 'boqueron-three'); fs.mkdirSync(dir, { recursive: true });
for (const f of ['three.module.min.js', 'three.core.min.js']) { const p = path.join(dir, f.replace('.js', '.mjs')); if (!fs.existsSync(p)) fs.writeFileSync(p, (await (await fetch('https://cdn.jsdelivr.net/npm/three@0.180.0/build/' + f)).text()).replaceAll('./three.core.min.js', './three.core.min.mjs')); }
const src = fs.readFileSync(path.join(import.meta.dirname, '../js/suave.js'), 'utf8').replace(`'three'`, `'${pathToFileURL(path.join(dir, 'three.module.min.mjs')).href}'`), tmp = path.join(dir, `suave-${process.pid}.mjs`); fs.writeFileSync(tmp, src);
const { suaviza, jaula, jaulaAnillos } = await import(pathToFileURL(tmp).href); fs.rmSync(tmp);
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) { mal++; console.log('FALLA', t); } };
const caja = f => jaula([-1, 1].map(z => ({ z, p: [[0, -1], [1, -1], [1, 1], [0, 1]] })), { tapas: 'pintura', filos: f || [] });
const afuera = g => { const p = g.attributes.position, m = g.attributes.normal; let b = 0; for (let i = 0; i < p.count; i++) if (p.getX(i) * m.getX(i) + p.getY(i) * m.getY(i) + p.getZ(i) * m.getZ(i) < 0) b++; return b; };
const g = suaviza(caja(), 3).pintura; ok(g.attributes.position.count > 1000, 'densidad'); ok(afuera(g) === 0, 'normales hacia afuera');
g.computeBoundingBox(); ok(g.boundingBox.max.x < .95, 'sin filo se redondea');
const h = suaviza(caja([['largo', 1, 3], ['largo', 2, 3], ['aro', 0, 3], ['aro', 1, 3]]), 3).pintura; h.computeBoundingBox(); ok(h.boundingBox.max.x > .99, 'con filo conserva el borde');
// caras de tapas y lados con el mismo sentido: el producto cruz de cada triángulo apunta afuera
const cruz = q => { const p = q.attributes.position.array; let b = 0; for (let i = 0; i < p.length; i += 9) { const a = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], d = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]], k = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]]; if (k[0] * p[i] + k[1] * p[i + 1] + k[2] * p[i + 2] < -1e-9) b++; } return b; };
ok(cruz(g) === 0, 'sentido de las caras en jaula'); for (const e of ['x', 'y', 'z']) { const a = suaviza(jaulaAnillos([-1, 0, 1].map(k => ({ c: e === 'x' ? [k, 0, 0] : e === 'y' ? [0, k, 0] : [0, 0, k], rx: 1 })), 8, e), 2).pintura; ok(cruz(a) === 0, 'sentido de las caras en anillos ' + e); }
console.log(mal ? `${mal} de ${n} fallaron` : `${n} pruebas pasan`); process.exit(mal ? 1 : 0);
