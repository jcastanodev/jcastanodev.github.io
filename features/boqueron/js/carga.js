// Pantalla de carga: tapa el juego hasta que el primer cuadro esté dibujado. Las animaciones son solo de
// transform para que sigan fluidas mientras se arma el mundo, que ocupa el hilo principal.
const $ = id => document.getElementById(id), carga = $('carga'), portada = document.querySelector('.portada'), horas = $('horas'), garaje = $('garaje');
const fuera = si => { for (const e of [portada, horas, garaje]) e.inert = si; };
// dos cuadros para que el texto alcance a pintarse; el tiempo límite cubre pestañas en segundo plano
const pinta = () => new Promise(k => { const t = setTimeout(k, 400); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); k(); })); });
// la huella naranja recorre el circuito real según lo que lleva la carga
const di = (t, parte) => { $('cEst').textContent = t; $('cHuella').style.strokeDashoffset = 1 - parte; return pinta(); };
$('cRe').addEventListener('click', () => location.reload());
fuera(true);
const lento = setTimeout(() => { $('cEst').textContent = 'La conexión está lenta, ya casi'; }, 9000);
try {
  await di('Trayendo la vía y el relieve', .14);
  await Promise.all([import('./mundo.js'), import('./vehiculos.js'), import('./luces.js')]);
  clearTimeout(lento);
  await di('Calentando llantas y sembrando guaduales', .55);
  await import('./juego.js');
  await di('Listo para arrancar', 1);
  fuera(false); carga.classList.add('lista'); setTimeout(() => carga.hidden = true, 700);
} catch (e) {
  clearTimeout(lento); console.error(e);
  // sin gráficos 3D, juego.js deja su propio mensaje en la portada
  const grafico = /WebGL/i.test(e?.message || '');
  $('cEst').textContent = grafico ? 'Este navegador no pudo abrir los gráficos 3D. Prueba con Chrome, Edge o Safari actualizado.' : 'No se pudo cargar el juego. Revisa tu conexión.';
  $('cRe').hidden = false;
}
