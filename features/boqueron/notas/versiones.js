// Notas de la versión que se ven en la portada del juego. La más nueva va primero.
// Cómo agregar una: sección "Versiones y notas" del README.
export const VERSIONES = [
  {
    version: '0.2.0', fecha: '2026-12-30T04:04:00-05:00', titulo: 'Notas de la versión',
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
