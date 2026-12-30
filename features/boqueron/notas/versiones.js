// Notas de la versión que se ven en la portada del juego. La más nueva va primero.
// Cómo agregar una: sección "Versiones y notas" del README.
export const VERSIONES = [
  {
    version: '0.3.0', fecha: '2026-12-30T07:44:18-05:00', titulo: 'La vía como es',
    resumen: 'Todo el circuito tiene ahora los detalles de la vía real: barreras, señales, muros, casas y vegetación en su sitio.',
    cambios: [
      { texto: 'El alto de Boquerón y el mirador: resalto y paso peatonal, letrero de Retorno Boquerón, bienvenida al Tambo El Privilegio y el mirador sobre la loma.', capturas: [{ archivo: 'retorno.webp', alt: 'La moto pasa el paso peatonal con el letrero de Retorno Boquerón al fondo y el mirador sobre la loma' }, { archivo: 'mirador.webp', alt: 'Curva del alto con doble línea amarilla, bordillo amarillo y casas de techo rojo junto al valle' }] },
      { texto: 'Un mural de flores y aves cubre el muro antes del retorno.', capturas: [{ archivo: 'mural.webp', alt: 'La moto junto al mural de flores blancas y amarillas' }] },
      { texto: 'El viaducto helicoidal tiene su baranda amarilla, y el túnel, paredes de roca, piso de concreto y luces en la bóveda.', capturas: [{ archivo: 'helicoidal.webp', alt: 'Viaducto helicoidal con baranda amarilla y señales de curva' }, { archivo: 'tunel.webp', alt: 'Interior del túnel con paredes de roca y dos filas de luces' }] },
      { texto: 'Barreras de concreto, defensas metálicas, bordillos, muros y taludes de pasto donde están en la vía. Las señales de curva, velocidad y destino también.', capturas: [{ archivo: 'chevrones.webp', alt: 'Fila de señales de curva en la subida al atardecer' }] },
      { texto: 'Vegetación nueva: guaduales, yarumos, samanes, palmas, platanales, cafetales y selva pegada a la vía en la bajada.', capturas: [{ archivo: 'bajada.webp', alt: 'Bajada con selva cerrada a la derecha y yarumos frente al valle' }] },
      { texto: 'Las casas, los locales y el mirador encienden sus ventanas de noche.', capturas: [{ archivo: 'noche.webp', alt: 'La moto de noche en el alto con el mirador iluminado sobre la loma' }] },
      { texto: 'Mientras se arma la vía, una pantalla de carga con la moto en marcha muestra el avance, y avisa si falla la conexión.', capturas: [{ archivo: 'carga.webp', alt: 'Pantalla de carga con la moto en la vía y las montañas al amanecer' }] },
      { texto: 'El asfalto y las líneas se ven más parecidos a los reales, y la moto salta un poco al pasar el resalto.' },
    ],
  },
  {
    version: '0.2.0', fecha: '2026-12-30T04:11:00-05:00', titulo: 'Notas de la versión',
    resumen: 'Ahora puedes ver qué cambió en el juego sin salir de la portada.',
    cambios: [
      { texto: 'Las notas de la versión aparecen sobre la tarjeta de inicio, con la fecha de los últimos cambios. Cada versión se despliega con su lista de cambios y sus capturas.', capturas: [{ archivo: 'notas.webp', alt: 'Portada del juego con las notas de la versión desplegadas sobre la tarjeta de inicio' }] },
    ],
  },
  {
    version: '0.1.0', fecha: '2026-12-30T02:03:57-05:00', titulo: 'Primera versión',
    resumen: 'El circuito completo de Boquerón en moto: siete kilómetros con túnel, helicoidal y tráfico.',
    cambios: [
      { texto: 'Circuito de siete kilómetros con el trazado y el relieve reales, de La Romelia al retorno de El Tambo y de vuelta por la bajada.', capturas: [{ archivo: 'helicoidal.webp', alt: 'Vista de día del puente helicoidal con el túnel debajo' }] },
      { texto: 'Vueltas contrarreloj con tiempo de subida, última vuelta y mejor tiempo guardado en tu navegador. Hay que esquivar mulas, buses y carros.', capturas: [{ archivo: 'persecucion.webp', alt: 'La moto vista desde atrás en la vía, con cronómetro, mapa y velocidad' }] },
      { texto: 'Cuatro cámaras: persecución, casco, dron y libre. Se puede mirar alrededor arrastrando.', capturas: [{ archivo: 'casco.webp', alt: 'Vista desde el casco del piloto' }, { archivo: 'dron.webp', alt: 'Vista aérea de la moto desde el dron' }] },
      { texto: 'La luz sigue la hora real de tu dispositivo, o la que elijas en el reloj. De noche se encienden la farola y las luces de los vehículos.', capturas: [{ archivo: 'noche.webp', alt: 'La moto de noche con la farola encendida' }] },
      { texto: 'Se puede empezar en cualquiera de los tramos de la vía, o elegir Solo mirar para que la moto ande sola.' },
      { texto: 'Controles táctiles para jugar en el celular.', capturas: [{ archivo: 'celular.webp', alt: 'El juego en un celular, con botones de giro, freno y gas' }] },
    ],
  },
];
