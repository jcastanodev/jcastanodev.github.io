// Notas de la versión que se ven en la portada del juego. La más nueva va primero.
// Cómo agregar una: sección "Versiones y notas" del README.
export const VERSIONES = [
  {
    version: '0.10.0', fecha: '2026-12-31T16:41:58-05:00', titulo: 'La música entra con la cuenta',
    resumen: 'La música del show empieza bajito con la cuenta regresiva y a medianoche sube a todo volumen.',
    cambios: [
      { texto: 'Con los diez segundos de la cuenta regresiva empieza a sonar la música del show, muy bajito y subiendo poco a poco. A las 12:00 sube a todo volumen y arranca la fiesta, y el show dura lo que dura la canción.' },
      { texto: 'Ya no hay que elegir un archivo: el botón Poner mi canción se quitó de la pantalla del show.' },
    ],
  },
  {
    version: '0.9.0', fecha: '2026-12-31T16:27:48-05:00', titulo: 'Un show más largo y con tu música',
    resumen: 'El show de año nuevo dura casi tres minutos y puedes ponerle la canción que quieras desde tu equipo.',
    cambios: [
      { texto: 'El show de año nuevo dura ahora 2 minutos y 47 segundos, con más figuras de drones: Pereira, Dosquebradas, Santa Rosa, una estrella y el 2027 de colores, y más pólvora hasta el gran final.', capturas: [{ archivo: 'cancion.webp', alt: 'Corazones de pólvora y de drones sobre el valle, con los botones Quitar mi canción, Silenciar y Saltar show' }] },
      { texto: 'Nuevo botón Poner mi canción en la pantalla del show: eliges un audio de tu equipo y suena justo al terminar la cuenta regresiva. El show dura lo que dura la canción. El archivo no se sube a ningún lado y se recuerda en este navegador para la medianoche; Quitar mi canción vuelve a la cajita de música.' },
    ],
  },
  {
    version: '0.8.0', fecha: '2026-12-31T15:54:35-05:00', titulo: 'Viaja al fin del año',
    resumen: 'Un botón te lleva a las 11:59 p. m. del 31 de diciembre para ver el año nuevo desde el Alto de Boquerón: cuenta regresiva, drones, pólvora y reflectores sobre Pereira y Dosquebradas.',
    cambios: [
      { texto: 'Nuevo botón Viaja al fin del año, junto al reloj. El reloj salta a las 11:59 p. m. del 31 de diciembre y tu vehículo se parquea en el mirador del Alto de Boquerón, con las luces de Pereira y Dosquebradas abajo.', capturas: [{ archivo: 'boton.webp', alt: 'Portada con el botón dorado Viaja al fin del año debajo del reloj' }] },
      { texto: 'Cuenta regresiva de diez segundos con los números dibujados por cientos de drones de luz, y la hora corriendo hasta las 12:00 a. m.', capturas: [{ archivo: 'cuenta.webp', alt: 'Los drones forman el número 3 sobre el valle de noche, con el deportivo parqueado en el mirador' }] },
      { texto: 'A medianoche, una gran salva de pólvora y los drones escriben 2027. Después viene más de un minuto de show: peonías, anillos, sauces dorados, palmeras, destellos y corazones, reflectores desde la ciudad y figuras de drones: Feliz año nuevo, una esfera, un corazón, Reto Boquerón, una moto, la bandera de Colombia y Gracias 2026, hasta un gran final.', capturas: [{ archivo: 'medianoche.webp', alt: 'Salva de pólvora de colores a medianoche con el letrero Bienvenido 2027' }, { archivo: 'bandera.webp', alt: 'Los drones forman la bandera de Colombia ondeando, con pólvora a los lados y el deportivo en primer plano' }] },
      { texto: 'El show suena con estallidos, silbidos y crepitar, y una cajita de música toca Auld Lang Syne. Puedes silenciarlo o saltarlo, y al terminar vuelves a donde estabas, con tu hora y tu carrera como las dejaste.' },
      { texto: 'Si estás jugando a la medianoche del 31 de diciembre, o del 1, 2 o 3 de enero, el show empieza solo, sincronizado con el reloj de tu equipo. También funciona en el modo stream.' },
    ],
  },
  {
    version: '0.7.0', fecha: '2026-12-31T08:32:03-05:00', titulo: 'Ahora es Reto Boquerón',
    resumen: 'Nombre e imagen nuevos, un deportivo y una moto de carreras, derrapes con humo, nitro y un paisaje que sigue hasta la ciudad.',
    cambios: [
      { texto: 'El juego se llama Reto Boquerón y estrena carga, portada, tablero y menús. En la portada eliges el vehículo con flechas, comparas sus barras y le cambias el color.', capturas: [{ archivo: 'portada.webp', alt: 'Portada de Reto Boquerón al atardecer, con el Kitsune GT rojo y la ciudad al fondo' }] },
      { texto: 'Dos vehículos nuevos y muy detallados: el Kitsune GT, un deportivo con cabina completa y relojes que se mueven, y la Kaze 600 RR, una moto de carreras cuyo piloto se cuelga en las curvas.', capturas: [{ archivo: 'garaje.webp', alt: 'La moto Kaze 600 RR con su piloto en la portada' }, { archivo: 'cabina.webp', alt: 'Vista desde la cabina del Kitsune GT, con el volante, los relojes y las manos del conductor' }] },
      { texto: 'Derrapa en el Kitsune con el freno de mano (Espacio): sale humo, deja marcas en el asfalto y ganas puntos de estilo. Rozar el tráfico y derrapar llenan el nitro (Shift). También puedes jugar con un control.', capturas: [{ archivo: 'derrape.webp', alt: 'El Kitsune GT derrapa en el helicoidal al atardecer con humo en las llantas' }] },
      { texto: 'Manejo nuevo: marchas de verdad, menos aire en contra detrás de una mula y choques con peso. Si le pegas duro a algo en la moto, te caes.', capturas: [{ archivo: 'caida.webp', alt: 'La moto en el piso y el piloto adelante, después de chocar con una mula' }] },
      { texto: 'De día se ven Dosquebradas, Pereira y Santa Rosa en su sitio, con laderas llenas de bosque y cultivos hasta la cordillera y sus nevados. De noche las ventanas se encienden.', capturas: [{ archivo: 'ciudad.webp', alt: 'El valle de día, con la ciudad al fondo y las laderas llenas de árboles' }, { archivo: 'nevados.webp', alt: 'Cafetales y bosque desde lo alto, con los nevados al oriente' }, { archivo: 'noche.webp', alt: 'El mismo valle de noche, con las luces de la ciudad' }] },
      { texto: 'Tráfico rehecho: mulas de tres tipos, buses, busetas, camionetas, camionetas con platón, carros y taxis. Los rápidos adelantan a los lentos y todos encienden los stops al frenar.', capturas: [{ archivo: 'trafico.webp', alt: 'El Kitsune GT detrás de una mula, un carro y un bus' }] },
      { texto: 'Ajustes de calidad gráfica, de Mínima a Ultra. En Automática el juego la escoge según tu equipo y la corrige si va lento. También hay volumen, desenfoque de velocidad y sacudida de cámara.', capturas: [{ archivo: 'ajustes.webp', alt: 'Ventana de ajustes con la calidad gráfica, el volumen y las opciones de cámara' }] },
      { texto: 'El modo stream se ve bien en el celular: la tabla es pequeña y queda al lado del mapa. Cada comentario, tap o regalo sale con sus puntos junto al nombre de quien lo envió y en una lista. Ocultar quita la tabla, el mapa y la hora, y deja los eventos.', capturas: [{ archivo: 'stream.webp', alt: 'Modo stream en un celular, con la tabla de tres puestos, los eventos recientes y los puntos junto al nombre de la líder' }, { archivo: 'stream-oculto.webp', alt: 'La misma carrera con la interfaz oculta: solo se ven los eventos y los nombres' }] },
      { texto: 'El stream se mantiene limpio solo: si hay más corredores que espectadores, sale quien lleva más tiempo sin dar señales. Si reingresa o interactúa, vuelve a la carrera con sus puntos. Con la pista llena, quien reacciona y supera en puntos al último le quita el puesto. Los que salen se orillan, frenan y se quedan atrás hasta perderse de vista.' },
      { texto: 'Los taps se reconocen aunque TikTok mande incompleto a quien los dio. En el menú del stream puedes ver los avisos que van llegando.' },
      { texto: 'En el stream ya no aparece un piloto suelto flotando al lado del corredor enfocado.' },
      { texto: 'En el menú del stream puedes sacar a los corredores que ya se fueron. Si vuelven antes de 10 minutos recuperan sus puntos; ese plazo se puede cambiar.', capturas: [{ archivo: 'stream-corredores.webp', alt: 'Lista de corredores en el menú del modo stream, con los botones Sacar y Devolver, y el ajuste a los espectadores' }] },
      { texto: 'El modo stream reparte los cuatro vehículos y la tarjeta para compartir tiene la imagen nueva.' },
      { texto: 'Tus récords se conservan. Con el nitro ahora se pueden bajar.' },
    ],
  },
  {
    version: '0.6.1', fecha: '2026-12-30T20:17:23-05:00', titulo: 'Tus datos se quedan',
    resumen: 'El modo stream recuerda lo que escribes en su formulario.',
    cambios: [
      { texto: 'Al recargar la página, el modo stream conserva la fuente, el canal, la clave y el número de corredores, aunque no hayas empezado la carrera. Se guardan solo en tu navegador, y Olvidar clave borra la clave.' },
    ],
  },
  {
    version: '0.6.0', fecha: '2026-12-30T20:04:19-05:00', titulo: 'Modo stream',
    resumen: 'Tus espectadores de TikTok LIVE corren en Boquerón, y participar los hace avanzar.',
    cambios: [
      { texto: 'Modo stream: escribe el @ de tu canal y tu clave gratis de Euler Stream, y cada persona que entra al live recibe un vehículo con su nombre. La clave se guarda solo en tu navegador. También se conecta con Sala del Live en tu PC, sin clave.', capturas: [{ archivo: 'configurar.webp', alt: 'Ventana del modo stream con la fuente, el canal de TikTok, la clave de Euler, el número de corredores y los botones Empezar y Probar sin live' }] },
      { texto: 'Comentarios, taps y regalos suman puntos y adelantan puestos, sin que nadie se quede muy atrás ni se escape. Quien vuelve recupera sus puntos, su vehículo y su color.', capturas: [{ archivo: 'carrera.webp', alt: 'La líder vista de frente con el grupo detrás, y la tabla con los cinco primeros, sus puntos y la cola' }] },
      { texto: 'La cámara enfoca a la última persona que participó. Cuando no hay interacciones, recorre a los corredores con cinco tomas: de frente, persecución, lateral, borde de la vía y dron.', capturas: [{ archivo: 'persecucion.webp', alt: 'Un carro verde agua enfocado desde atrás, con su nombre en ámbar y otros corredores adelante' }, { archivo: 'dron.webp', alt: 'El grupo de corredores visto desde el dron, cada uno con su nombre' }] },
      { texto: 'Tú eliges cuántos corren a la vez, de 1 a 100; los demás esperan en la cola. Se cambia en plena carrera desde el menú.' },
      { texto: 'De noche una luz sigue al corredor enfocado para que se distinga su color.', capturas: [{ archivo: 'noche.webp', alt: 'Treinta corredores de noche, con la líder en un carro verde iluminado y motos a los lados' }] },
      { texto: 'Probar sin live arranca la carrera con espectadores simulados.' },
    ],
  },
  {
    version: '0.5.0', fecha: '2026-12-30T19:32:40-05:00', titulo: 'Los cruces como son',
    resumen: 'Las vías principales siguen derecho en los tres cruces del circuito, con sus islas, líneas y señales pintadas según la vista satelital.',
    cambios: [
      { texto: 'El Tambo: la autopista sigue derecho hacia Santa Rosa y el retorno se abre a la izquierda, con sus islas amarillas, el carril que baja con su PARE y la vía El Tambo.', capturas: [{ archivo: 'tambo.webp', alt: 'Cruce de El Tambo desde arriba: la autopista continua, cuatro islas amarillas achuradas y la vía El Tambo' }, { archivo: 'tambo-via.webp', alt: 'Llegada a El Tambo desde la vía, con flechas en el piso, islas amarillas y el letrero de Retorno Boquerón' }] },
      { texto: 'El enlace del alto: la autopista ya no queda tapada por el talud. La vía llega a su PARE, con el separador amarillo al centro y El Mirador de Pedro en la esquina.', capturas: [{ archivo: 'enlace.webp', alt: 'Enlace del alto desde arriba: la autopista continua, el separador amarillo en media luna y la explanada de El Mirador de Pedro' }, { archivo: 'enlace-via.webp', alt: 'La moto llega al PARE del enlace, con el separador amarillo a la izquierda y el achurado blanco a la derecha' }] },
      { texto: 'La Romelia: la bajada sigue hacia Dosquebradas y la avenida hacia el alto sin cortes, y la glorieta tiene sus achurados blancos y el centro despejado.', capturas: [{ archivo: 'romelia.webp', alt: 'Glorieta de La Romelia desde arriba, con las dos vías principales continuas y los achurados blancos' }, { archivo: 'romelia-via.webp', alt: 'La moto en el arco de la glorieta, junto al achurado blanco' }] },
      { texto: 'El recorrido y los récords no cambian.' },
    ],
  },
  {
    version: '0.4.1', fecha: '2026-12-30T19:06:52-05:00', titulo: 'Mejoras internas',
    resumen: 'Cambios por dentro para preparar más rápido las próximas versiones.',
    cambios: [
      { texto: 'Mejoras internas. El juego se ve y se maneja igual.' },
    ],
  },
  {
    version: '0.4.0', fecha: '2026-12-30T17:01:19-05:00', titulo: 'Moto, carro y tu sombra',
    resumen: 'Llegan el BMW E36 y una moto nueva, la vuelta empieza donde arrancas, corres contra tu mejor vuelta y la compartes.',
    cambios: [
      { texto: 'Moto nueva: Hero XPulse 200 en verde mate, con un conductor nuevo que se mueve con la moto.', capturas: [{ archivo: 'xpulse.webp', alt: 'La Hero XPulse 200 verde mate al sol en una curva del alto, con el conductor de casco claro y mochila ámbar' }] },
      { texto: 'Las manos no sueltan el manillar al inclinarse: el manillar gira de verdad y, a más velocidad, hace contramanillar.', capturas: [{ archivo: 'manillar.webp', alt: 'Detalle de las manos del piloto sujetando el manillar girado mientras la moto va inclinada en la curva' }] },
      { texto: 'BMW E36 blanco y selector de vehículo, con su propia vista de cabina.', capturas: [{ archivo: 'e36.webp', alt: 'El BMW E36 blanco visto de cerca desde una esquina, junto a la vía' }, { archivo: 'cabina.webp', alt: 'Vista desde la cabina del BMW E36, con el volante y el tablero al frente y la vía por delante' }] },
      { texto: 'La vuelta empieza y termina donde arrancas, no siempre en La Romelia. Cada punto de inicio y cada vehículo guardan su propio récord; el mejor tiempo anterior se conserva en La Romelia con la moto.' },
      { texto: 'Cada récord dice en qué vuelta se logró: la primera cuenta como desde parado y las siguientes como lanzada. Se ve en la portada, el marcador, la pausa, la tarjeta para compartir y el aviso al batir tu marca.', capturas: [{ archivo: 'portada.webp', alt: 'Portada del juego con tu mejor vuelta en Subida: 5:31,56, debajo que se logró en la vuelta 3, lanzada, y los botones para compartirla y borrarla' }, { archivo: 'menu.webp', alt: 'Menú de pausa con el mejor tiempo 5:31,56, debajo la vuelta 3, lanzada, y los botones para compartir y borrar mi mejor vuelta' }, { archivo: 'compartir.webp', alt: 'Diálogo para compartir la mejor vuelta: tarjeta con 5:31,56 y vuelta 3, lanzada, y texto con el enlace público' }] },
      { texto: 'Corres contra la sombra de tu mejor vuelta y ves la diferencia en vivo; una casilla te deja quitarla.', capturas: [{ archivo: 'sombra.webp', alt: 'La moto persiguiendo la sombra azul translúcida de su mejor vuelta, con la diferencia en segundos bajo el cronómetro' }] },
      { texto: 'Comparte tu mejor vuelta como imagen o como texto.' },
      { texto: 'Puedes borrar tu mejor vuelta de un vehículo y un inicio, con confirmación; se borra también su sombra y no se puede deshacer. Las demás vueltas siguen ahí, y una vuelta guardada de la versión anterior no reaparece.', capturas: [{ archivo: 'borrar.webp', alt: 'Diálogo para borrar la mejor vuelta: 5:33,35 con Hero XPulse 200 desde Subida, vuelta 3, lanzada, con los botones Cancelar y Borrar' }] },
      { texto: 'Esc pausa la partida y abre el menú; en el celular, el botón Menú hace lo mismo.' },
    ],
  },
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
