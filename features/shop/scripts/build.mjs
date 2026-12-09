// Genera data/catalog.json desde data/listado-raw.txt y una página estática
// por cada producto destacado (data/products.json) en /features/shop/<slug>/.
// Uso: node features/shop/scripts/build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://jcastanodev.github.io';
const BASE = '/features/shop';

const slugify = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/["'”]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 1) Listado → catálogo
const raw = readFileSync(join(ROOT, 'data/listado-raw.txt'), 'utf8');
const catalog = [];
const used = new Set();
let cat = '';
for (const line of raw.split('\n')) {
  const t = line.trim();
  if (!t || t.startsWith('# ')) continue;
  if (t.startsWith('## ')) { cat = t.slice(3).trim(); continue; }
  const [name, price = ''] = t.split('|').map((s) => s.trim());
  let id = slugify(name), n = 2;
  while (used.has(id)) id = `${slugify(name)}-${n++}`;
  used.add(id);
  const costo = price ? Number(price.replace(/\D/g, '')) : null;
  catalog.push({ id, categoria: cat, nombre: name, costo: costo || null });
}

// 2) Destacados: enlazar con el catálogo
const products = JSON.parse(readFileSync(join(ROOT, 'data/products.json'), 'utf8'));
for (const p of products) {
  const item = catalog.find((c) => c.nombre === p.fuente);
  if (!item) throw new Error(`Destacado sin match en el listado: ${p.slug} → "${p.fuente}"`);
  item.destacado = p.slug;
  p.id = item.id;
}
writeFileSync(join(ROOT, 'data/catalog.json'), JSON.stringify(catalog, null, 1) + '\n');

// 3) Páginas estáticas por destacado (con Open Graph para la vista previa de WhatsApp)
const settings = JSON.parse(readFileSync(join(ROOT, 'settings.json'), 'utf8'));
const envio = settings.envio.gratisEn.join(', ');
const reserved = new Set(['data', 'scripts', 'item', 'assets']);
for (const d of readdirSync(ROOT, { withFileTypes: true })) {
  if (d.isDirectory() && !reserved.has(d.name) && existsSync(join(ROOT, d.name, '.generated'))) {
    rmSync(join(ROOT, d.name), { recursive: true });
  }
}
for (const p of products) {
  const dir = join(ROOT, p.slug);
  mkdirSync(dir, { recursive: true });
  const url = `${SITE}${BASE}/${p.slug}/`;
  const desc = `${p.resumen} Envío gratis en ${envio}.`;
  writeFileSync(join(dir, '.generated'), 'Generado por scripts/build.mjs. No editar a mano.\n');
  writeFileSync(join(dir, 'index.html'), `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.titulo)} | jcastanodev shop</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(p.titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(p.imagen)}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${BASE}/shop.css">
</head>
<body>
<div id="app" data-view="producto" data-slug="${esc(p.slug)}"><p class="loading">Cargando producto…</p></div>
<script src="${BASE}/shop.js"></script>
</body>
</html>
`);
}

// 4) Mapa completo del listado dentro del README (entre marcadores)
const roundUp = (n) => Math.ceil(n / settings.redondeo) * settings.redondeo;
const venta = (c) => {
  const p = products.find((x) => x.id === c.id);
  const pct = typeof p?.margen === 'number' ? p.margen
    : settings.ganancia.tramos.find((t) => t.hasta == null || c.costo <= t.hasta).porcentaje;
  return roundUp(c.costo + Math.max(c.costo * pct / 100, settings.ganancia.minimoPorUnidad));
};
const cop = (n) => '$' + n.toLocaleString('es-CO');
let map = `_Generado por \`scripts/build.mjs\` · ${catalog.length} ítems · ${catalog.filter((c) => c.costo).length} con precio · ★ = destacado con página propia._\n`;
let lastCat = '';
for (const c of catalog) {
  if (c.categoria !== lastCat) { lastCat = c.categoria; map += `\n### ${c.categoria}\n\n| Producto | Costo | Venta | Ganancia |\n|---|--:|--:|--:|\n`; }
  const name = c.destacado ? `★ [${c.nombre.replace(/\|/g, '/')}](./${c.destacado}/)` : c.nombre.replace(/\|/g, '/');
  if (c.costo) { const v = venta(c); map += `| ${name} | ${cop(c.costo)} | ${cop(v)} | ${cop(v - c.costo)} |\n`; }
  else map += `| ${name} | — | Cotizar | — |\n`;
}
const readmePath = join(ROOT, 'README.md');
const readme = readFileSync(readmePath, 'utf8');
writeFileSync(readmePath, readme.replace(/<!-- MAPA:INICIO -->[\s\S]*<!-- MAPA:FIN -->/, () => `<!-- MAPA:INICIO -->\n${map}\n<!-- MAPA:FIN -->`));

console.log(`catálogo: ${catalog.length} ítems (${catalog.filter((c) => c.costo).length} con precio) · destacados: ${products.length}`);
