// Pruebas del director de cámara del modo stream (sin dependencias).
import assert from 'node:assert/strict';
import { crearDirector } from '../js/stream/director.js';

let pasos = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pasos++; };
const igual = (a, b, msg) => { assert.equal(a, b, msg); pasos++; };

const TOMAS = ['frente', 'persecucion', 'lateral', 'borde', 'dron'];
const PISTA3 = [
  { id: 'a', puesto: 1 }, { id: 'b', puesto: 2 }, { id: 'c', puesto: 3 },
];
const PISTA4 = [...PISTA3, { id: 'd', puesto: 4 }];
const PISTA5 = [
  { id: 'l', puesto: 1 }, { id: 'm1', puesto: 2 }, { id: 'm2', puesto: 3 },
  { id: 'm3', puesto: 4 }, { id: 'u', puesto: 5 },
];

// 1. Pista vacía: null. Al aparecer alguien, hay corte.
{
  const d = crearDirector({ azar: () => 0 });
  igual(d.paso(0, []), null, 'pista vacía devuelve null');
  d.interaccion('a', 'comentario', 0);
  const r = d.paso(0, PISTA3);
  ok(r && r.id === 'a' && r.toma === 'frente' && r.motivo === 'interaccion' && r.corte === true,
    'primer enfoque con corte');
  for (let t = 100; t < 1000; t += 100) {
    const s = d.paso(t, PISTA3);
    ok(s && s.id === 'a' && s.toma === 'frente' && s.motivo === 'interaccion' && s.corte === false,
      'sin cambio de persona ni toma no hay corte');
  }
  ok(TOMAS.includes(r.toma), 'toma válida');
  igual(d.paso(1000, []), null, 'pista vacía de nuevo devuelve null');
  const r2 = d.paso(1100, PISTA3);
  ok(r2 && r2.corte === true, 'volver a tener pista es un corte');
}

// 2. Duración de una interacción normal: 7 s desde la última acción.
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'comentario', 0);
  d.paso(0, PISTA3);
  ok(d.paso(6999, PISTA3).id === 'a' && d.paso(6999, PISTA3).motivo === 'interaccion',
    'a los 6,999 s sigue enfocada');
  const r = d.paso(7000, PISTA3);
  ok(r && r.motivo === 'carrera' && r.id === 'a' && r.toma === 'frente',
    'a los 7 s pasa al recorrido');
}
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'comentario', 0);
  d.paso(0, PISTA3);
  d.interaccion('a', 'tap', 4000);
  ok(d.paso(10999, PISTA3).id === 'a' && d.paso(10999, PISTA3).motivo === 'interaccion',
    'la última acción a los 4 s extiende a 11 s');
  ok(d.paso(11000, PISTA3).motivo === 'carrera', 'a los 11 s se acaba');
}

// 3. Un regalo dura 10 s.
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'regalo', 0);
  d.paso(0, PISTA3);
  const r = d.paso(9999, PISTA3);
  ok(r.id === 'a' && r.motivo === 'interaccion', 'el regalo sigue a los 9,999 s');
  ok(d.paso(10000, PISTA3).motivo === 'carrera', 'el regalo se acaba a los 10 s');
}

// 4. El enfoque dura al menos 3 s y si llegan varias gana la última.
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'comentario', 0);
  d.paso(0, PISTA4);
  d.interaccion('b', 'tap', 1000);
  d.interaccion('c', 'tap', 2000);
  ok(d.paso(1500, PISTA4).id === 'a' && d.paso(1500, PISTA4).corte === false, 'no cambia a 1,5 s');
  ok(d.paso(2999, PISTA4).id === 'a' && d.paso(2999, PISTA4).corte === false, 'no cambia a 2,999 s');
  const r = d.paso(3000, PISTA4);
  ok(r.id === 'c' && r.corte === true && r.motivo === 'interaccion' && r.toma === 'persecucion',
    'a los 3 s gana la última, c');
  d.interaccion('b', 'tap', 3500);
  d.interaccion('d', 'tap', 4000);
  ok(d.paso(5999, PISTA4).id === 'c', 'c dura al menos 3 s');
  const r2 = d.paso(6000, PISTA4);
  ok(r2.id === 'd' && r2.corte === true, 'a los 6 s pasa a d, la última');
}

// 5. Regalo: durante los primeros 5 s solo lo reemplaza otro regalo.
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'regalo', 0);
  d.paso(0, PISTA3);
  d.interaccion('b', 'comentario', 1000);
  ok(d.paso(3000, PISTA3).id === 'a' && d.paso(3000, PISTA3).corte === false,
    'a los 3 s el regalo no se reemplaza por comentario');
  ok(d.paso(4900, PISTA3).id === 'a' && d.paso(4900, PISTA3).corte === false,
    'a los 4,9 s sigue el regalo');
  const r = d.paso(5000, PISTA3);
  ok(r.id === 'b' && r.corte === true && r.motivo === 'interaccion',
    'a los 5 s ya lo reemplaza otro tipo de interacción');
}
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'regalo', 0);
  d.paso(0, PISTA3);
  d.interaccion('b', 'regalo', 1000);
  ok(d.paso(2999, PISTA3).id === 'a', 'otro regalo respeta los 3 s mínimos');
  const r = d.paso(3000, PISTA3);
  ok(r.id === 'b' && r.corte === true && r.motivo === 'interaccion',
    'otro regalo sí reemplaza dentro de los primeros 5 s');
}

// 6. La misma persona activa cambia de toma cada 8 s.
{
  const d = crearDirector({ azar: () => 0 });
  let anterior = null, cambios = 0;
  for (let t = 0; t <= 17000; t += 1000) {
    d.interaccion('a', 'tap', t);
    const r = d.paso(t, PISTA3);
    ok(r.id === 'a' && r.motivo === 'interaccion', `sigue enfocada a en ${t}`);
    if (anterior) {
      if (t === 8000 || t === 16000) {
        ok(r.toma !== anterior && r.corte === true, `cambia de toma a los ${t} ms`);
        cambios++;
      } else {
        ok(r.toma === anterior && r.corte === false, `misma toma en ${t}`);
      }
    }
    anterior = r.toma;
  }
  igual(cambios, 2, 'dos cambios de toma en 17 s');
}

// 7. Recorrido sin interacciones: un paso cada 8 s en el orden pedido.
{
  const d = crearDirector({ azar: () => 0 });
  const esperado = [
    [0, 'l', 'frente'],
    [8000, 'm1', 'persecucion'],
    [16000, 'l', 'dron'],
    [24000, 'm1', 'lateral'],
    [32000, 'u', 'frente'],
    [40000, 'm1', 'borde'],
    [48000, 'l', 'persecucion'],
    [56000, 'l', 'frente'],
  ];
  for (const [t, id, toma] of esperado) {
    const r = d.paso(t, PISTA5);
    ok(r && r.id === id && r.toma === toma && r.motivo === 'carrera' && r.corte === true,
      `recorrido en ${t}: ${id}/${toma}`);
  }
  ok(d.paso(60000, PISTA5).id === 'l' && d.paso(60000, PISTA5).toma === 'frente'
    && d.paso(60000, PISTA5).corte === false, 'entre pasos no hay corte');
  ok(d.paso(64000, PISTA5).toma === 'persecucion', 'a los 64 s ya es el siguiente paso');
}

// 8. El intermedio se elige al azar entre los que no son primero ni último.
{
  const valores = [0, 0.99, 0.4];
  let llamadas = 0;
  const d = crearDirector({ azar: () => valores[llamadas++] });
  d.paso(0, PISTA5);           // líder, no usa azar
  igual(d.paso(8000, PISTA5).id, 'm1', 'azar 0 elige m1');
  igual(d.paso(16000, PISTA5).id, 'l', 'líder no usa azar');
  igual(d.paso(24000, PISTA5).id, 'm3', 'azar 0,99 elige m3');
  igual(d.paso(32000, PISTA5).id, 'u', 'último no usa azar');
  igual(d.paso(40000, PISTA5).id, 'm2', 'azar 0,4 elige m2');
  igual(llamadas, 3, 'solo se sortea al entrar a un paso intermedio');
}

// 9. Interacción de alguien que no está en pista: se guarda y se descarta a los 7 s.
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('b', 'tap', 0);
  const r0 = d.paso(0, PISTA3.filter(c => c.id === 'a'));
  ok(r0.motivo === 'carrera' && r0.id === 'a', 'alguien ausente no enfoca');
  const pistaAB = PISTA3.filter(c => c.id === 'a' || c.id === 'b');
  const r1 = d.paso(1000, pistaAB);
  ok(r1.id === 'b' && r1.motivo === 'interaccion' && r1.corte === true,
    'si aparece antes de 7 s, la interacción guardada enfoca');
}
{
  const d = crearDirector({ azar: () => 0 });
  const soloA = PISTA3.filter(c => c.id === 'a');
  d.interaccion('b', 'regalo', 0); // un regalo duraría 10 s si estuviera presente
  d.paso(0, soloA);
  ok(d.paso(6999, soloA).id === 'a', 'sigue ausente a los 6,999 s');
  d.paso(7000, soloA); // aquí se descarta por ausente
  const pistaAB = PISTA3.filter(c => c.id === 'a' || c.id === 'b');
  const r = d.paso(7001, pistaAB);
  ok(r.motivo === 'carrera' && r.id === 'a',
    'a los 7 s se descartó la interacción del ausente aunque fuera regalo');
}
{
  const d = crearDirector({ azar: () => 0 });
  const soloA = PISTA3.filter(c => c.id === 'a');
  const pistaAB = PISTA3.filter(c => c.id === 'a' || c.id === 'b');
  d.interaccion('b', 'regalo', 0);
  d.paso(0, soloA);
  ok(d.paso(1000, pistaAB).id === 'b', 'si llega antes de 7 s, el regalo guardado enfoca');
  ok(d.paso(9999, pistaAB).id === 'b', 'ya presente, el regalo dura sus 10 s');
  ok(d.paso(10000, pistaAB).motivo === 'carrera', 'y se acaba a los 10 s');
}

// 10. `entra` solo enfoca si no hay otra interacción vigente.
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'comentario', 0);
  d.paso(0, PISTA3);
  d.interaccion('b', 'entra', 1000);
  const r = d.paso(3000, PISTA3);
  ok(r.id === 'a' && r.motivo === 'interaccion', 'una entrada no quita el foco a un comentario');
  const r2 = d.paso(6999, PISTA3);
  ok(r2.id === 'a' && r2.motivo === 'interaccion', 'ni al final del comentario');
  const r3 = d.paso(7000, PISTA3);
  ok(r3.id === 'b' && r3.motivo === 'interaccion' && r3.corte === true,
    'cuando ya no hay otra vigente, enfoca la entrada guardada');
}
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'entra', 0);
  const r = d.paso(0, PISTA3);
  ok(r.id === 'a' && r.motivo === 'interaccion' && r.corte === true,
    'sin nada vigente, la entrada enfoca');
  d.interaccion('b', 'entra', 1000);
  const r2 = d.paso(3000, PISTA3);
  ok(r2.id === 'b' && r2.motivo === 'interaccion' && r2.corte === true,
    'entre entradas, a los 3 s gana la última');
}

// 11. Se va el corredor enfocado: pasa a otro sin error.
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'tap', 0);
  d.paso(0, PISTA3);
  d.interaccion('b', 'comentario', 100);
  d.paso(100, PISTA3);
  const pistaBC = PISTA3.filter(c => c.id === 'b' || c.id === 'c');
  const r = d.paso(500, pistaBC);
  ok(r.id === 'b' && r.motivo === 'interaccion' && r.corte === true,
    'sin a, enfoca la siguiente interacción vigente');
  const pistaC = PISTA3.filter(c => c.id === 'c');
  const r2 = d.paso(600, pistaC);
  ok(r2.id === 'c' && r2.motivo === 'carrera' && r2.corte === true,
    'sin interacciones vigentes, pasa al recorrido con quien queda');
}

// 12. Pista de 1 y de 2: el recorrido nunca falla.
{
  const solo = [{ id: 'solo', puesto: 1 }];
  const d = crearDirector({ azar: () => 0 });
  const tomas = ['frente', 'persecucion', 'dron', 'lateral', 'frente', 'borde', 'persecucion'];
  for (let i = 0; i < tomas.length; i++) {
    const r = d.paso(i * 8000, solo);
    ok(r.id === 'solo' && r.toma === tomas[i] && r.motivo === 'carrera' && r.corte === true,
      `pista de 1 en paso ${i}`);
  }
  const rFinal = d.paso(7 * 8000, solo);
  ok(rFinal.id === 'solo' && rFinal.toma === 'frente' && rFinal.corte === true,
    'pista de 1 da la vuelta al recorrido');
}
{
  const dos = [{ id: 'l', puesto: 1 }, { id: 'u', puesto: 2 }];
  const d = crearDirector({ azar: () => 0.99 });
  const esperado = [
    [0, 'l', 'frente'], [8000, 'l', 'persecucion'], [16000, 'l', 'dron'],
    [24000, 'l', 'lateral'], [32000, 'u', 'frente'], [40000, 'l', 'borde'],
    [48000, 'l', 'persecucion'],
  ];
  for (const [t, id, toma] of esperado) {
    const r = d.paso(t, dos);
    ok(r && r.id === id && r.toma === toma && r.motivo === 'carrera',
      `pista de 2 en ${t}: ${id}/${toma}`);
  }
}

// 13. 300 taps por segundo de 50 personas durante 20 s: como máximo un cambio cada 3 s.
{
  const PISTA50 = Array.from({ length: 50 }, (_, i) => ({ id: `p${i}`, puesto: i + 1 }));
  const d = crearDirector({ azar: () => 0 });
  const totalTaps = 300 * 20;
  let tap = 0, ultimoCambio = null, cambios = 0;
  for (let t = 0; t <= 20000; t += 10) {
    while (tap < totalTaps && tap * (1000 / 300) <= t + 1e-9) {
      d.interaccion(`p${(tap * 7) % 50}`, 'tap', tap * (1000 / 300));
      tap++;
    }
    const r = d.paso(t, PISTA50);
    assert.ok(r && TOMAS.includes(r.toma) && r.motivo === 'interaccion');
    if (r.corte) {
      cambios++;
      if (ultimoCambio !== null) {
        assert.ok(t - ultimoCambio >= 3000 - 1e-6,
          `dos cortes separados por ${t - ultimoCambio} ms`);
        pasos++;
      }
      ultimoCambio = t;
    }
  }
  ok(tap === totalTaps, 'se generaron los 6000 taps');
  ok(cambios >= 4 && cambios <= 8, `cambios razonables bajo ráfaga (${cambios})`);
}

// 14. La toma inicial de cada enfoque nuevo avanza en el ciclo y no repite la vista.
{
  const d = crearDirector({ azar: () => 0 });
  const secuencia = [
    [0, 'l', 'frente'],
    [3000, 'm1', 'persecucion'],
    [6000, 'm2', 'lateral'],
    [9000, 'm3', 'borde'],
    [12000, 'u', 'dron'],
    [15000, 'l', 'frente'],
  ];
  for (const [t, id, toma] of secuencia) {
    d.interaccion(id, 'tap', t);
    const r = d.paso(t, PISTA5);
    ok(r.id === id && r.toma === toma && r.motivo === 'interaccion' && r.corte === true,
      `enfoque nuevo en ${t}: ${id}/${toma}`);
  }
}
{
  const d = crearDirector({ azar: () => 0 });
  d.interaccion('a', 'tap', 0);
  ok(d.paso(0, PISTA3).toma === 'frente', 'a empieza en frente');
  d.interaccion('a', 'tap', 5000);
  d.paso(5000, PISTA3);
  const r8 = d.paso(8000, PISTA3);
  ok(r8.id === 'a' && r8.toma === 'persecucion' && r8.corte === true,
    'a cambia de toma a persecucion a los 8 s');
  d.interaccion('b', 'tap', 11000);
  const rB = d.paso(11000, PISTA3);
  ok(rB.id === 'b' && rB.toma === 'lateral' && rB.corte === true,
    'b no repite persecucion, que es la toma que se estaba viendo');
}

// 15. Al terminar una interacción el recorrido sigue en el paso siguiente.
{
  const d = crearDirector({ azar: () => 0 });
  const r0 = d.paso(0, PISTA5);
  ok(r0.id === 'l' && r0.toma === 'frente' && r0.motivo === 'carrera',
    'recorrido arranca en el paso 0');
  const r1 = d.paso(8000, PISTA5);
  ok(r1.id === 'm1' && r1.toma === 'persecucion' && r1.motivo === 'carrera',
    'recorrido muestra el paso 1');
  d.interaccion('m2', 'tap', 9000);
  ok(d.paso(9000, PISTA5).motivo === 'interaccion', 'la interacción interrumpe el paso 1');
  const r2 = d.paso(16000, PISTA5);
  ok(r2.id === 'l' && r2.toma === 'dron' && r2.motivo === 'carrera' && r2.corte === true,
    'al terminar sigue en el paso 2 (líder en dron), no en el 0');
  const r3 = d.paso(24000, PISTA5);
  ok(r3.id === 'm1' && r3.toma === 'lateral' && r3.motivo === 'carrera',
    'después sigue el paso 3');

  igual(d.paso(25000, []), null, 'la pista queda vacía');
  const r4 = d.paso(26000, PISTA5);
  ok(r4.id === 'l' && r4.toma === 'frente' && r4.motivo === 'carrera' && r4.corte === true,
    'tras pista vacía vuelve a arrancar en el paso 0');

  d.interaccion('u', 'tap', 30000);
  ok(d.paso(30000, PISTA5).motivo === 'interaccion', 'otra interacción interrumpe el paso 0');
  const r5 = d.paso(37000, PISTA5);
  ok(r5.id === 'm1' && r5.toma === 'persecucion' && r5.motivo === 'carrera',
    'al terminar sigue en el paso 1');
}

console.log(`director.mjs: ${pasos} comprobaciones OK`);
