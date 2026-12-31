# Feature: Reto Boquerón (`/features/boqueron/`)

Juego de carreras en el navegador, en carros y motos, sobre la vía real Boquerón, entre Dosquebradas y Santa Rosa de Cabal: 7 km en circuito, de La Romelia al retorno de El Tambo por el helicoidal, y de vuelta por la bajada. Es HTML y JavaScript con three.js, sin compilación.

## Probarlo

Desde la raíz del sitio, `npx browser-sync start --server` y abrir `/features/boqueron/`. No funciona abriendo el archivo directo, porque usa módulos.

### Capturas

`herramientas/captura.mjs` levanta su propio servidor y un Chrome oculto, y toma todas las vistas en una sola carga. Armar el mundo es lo lento (unos 9 s, más con el equipo ocupado); cada vista extra cuesta 1 o 2 s. Por eso, **una llamada con todas las vistas**, después de terminar una ronda de cambios:

```
node features/boqueron/herramientas/captura.mjs "nombre=dia,s=3800" "nombre=noche,s=3800,hora=20" "nombre=arriba,x=9303,y=7985,alto=110"
```

- Un modelo suelto se ve en 1 s, sin cargar el mundo: `"modelo=deportivo.js:crearDeportivo"` muestra seis ángulos en una imagen.
- `--help` muestra las cámaras, el tráfico, la interfaz, el celular y los planes JSON para escenas en vivo (menús, `?consulta`). Las comillas son necesarias en PowerShell.
- Cada línea de salida trae la ruta, el punto, los triángulos y los dibujos, con `aviso` si pasa el límite. Un error de la página se imprime y sale con 1.
- Abrir solo las imágenes que hacen falta para decidir: cada una ocupa contexto del agente.
- Para las notas de la versión: `formato=webp` y `--salida features/boqueron/notas/capturas/<versión>`; sale en 1280 px y baja la calidad hasta 150 KB.
- Los FPS no se miden aquí, porque el juego queda en pausa.
- Si falta una vista, agregarla a esta herramienta en vez de escribir otro script.

## Dónde está cada cosa

| Ruta | Qué hace |
|---|---|
| `tramos/` | **Detalles de la vía, un archivo por tramo.** Aquí se trabaja casi siempre |
| `js/cruces.js` | Motor de cruces: calzadas, islas, pintura, marcas y empalmes declarados en `tramos/cruces/` |
| `js/carga.js` | Pantalla de carga; arranca `juego.js` cuando todo está listo |
| `css/estilo.css` | Identidad visual: colores, logotipo, portada, tablero y diálogos |
| `js/juego.js` | Controles, cámaras, vueltas, reloj, sonido y ajustes |
| `js/fisica.js` | Física del jugador y del tráfico, sin gráficos: derrape, nitro, rebufo, choques y caídas |
| `js/calidad.js` | Niveles de calidad gráfica y modo automático |
| `js/efectos.js` | Imagen final: resplandor, desenfoque de velocidad y color (Alta y Ultra) |
| `js/horizonte.js` | Lo que se ve más allá del circuito: ciudad, bosque de siluetas, laderas y cordillera |
| `js/pasto.js` | Pasto y flores al borde de la vía |
| `js/humo.js`, `js/caida.js` | Humo y marcas de llanta; caída de la moto |
| `js/garaje-panel.js` | Selector de vehículo y color de la portada |
| `js/mundo.js` | Terreno, vía, puentes, túnel, señales, vegetación y muros |
| `js/detalles.js` | Reúne los detalles de los tramos: pintura, vegetación y lotes de dibujo |
| `js/bordes.js` | Barreras, bordillos, muros y taludes |
| `js/senales.js` | Señales de tránsito, chevrones y vallas |
| `js/objetos.js` | Edificios, postes, cables, cercas y mobiliario |
| `js/especies.js` | Árboles y plantas |
| `js/luces.js` | Hora del día, cielo, farola, lámparas y luces de vehículos |
| `js/lugares.js` | Accesos, casas y luces de las ciudades |
| `js/suave.js` | Superficies de subdivisión para modelos lisos, y sonda para pegarles detalles |
| `js/relleno/` | Tráfico: `base.js` (taller), `mula.js`, `bus.js` y `carros.js`, cada uno con versión lejana |
| `js/vehiculos.js` | Reúne el tráfico, las piezas y la moto |
| `js/deportivo.js`, `-cuerpo.js`, `-cabina.js` | Kitsune GT: detalles, carrocería y cabina con conductor |
| `js/deportiva.js`, `js/piloto.js` | Kaze 600 RR y su piloto articulado |
| `js/moto.js` | Hero XPulse 200 y su piloto, con manos, pies y cuerpo animados |
| `js/e36.js` | BMW E36: carrocería, cabina, ruedas y conductor |
| `js/piezas.js` | Piezas y materiales compartidos por los vehículos (`kit`, `mat`, `fundir`) |
| `js/garaje.js` | Lista de vehículos jugables y la fábrica de cada uno |
| `js/vueltas.js` | Contabilidad de vueltas y meta de cada punto de inicio |
| `js/records.js` | Récords por vehículo e inicio, y sombra de la mejor vuelta |
| `js/compartir.js` | Tarjeta de la mejor vuelta (canvas) y diálogo para compartirla o descargarla |
| `js/stream/eventos.js` | Normaliza los mensajes de TikTok LIVE al contrato interno |
| `js/stream/conexion.js` | Conexiones con Euler Stream, Sala del Live y el simulador; reintentos |
| `js/stream/simulador.js` | Espectadores y eventos de prueba sin live |
| `js/stream/carrera.js` | Puntos, formación, cupo, cola y rotación de los corredores |
| `js/stream/director.js` | Elige al corredor enfocado y la toma de cámara |
| `js/stream/corredores.js` | Corredores en 3D: modelos, etiquetas, estela de turbo y modelos sencillos |
| `js/stream/tomas.js` | Cámaras del modo stream: frente, persecución, lateral, borde y dron |
| `js/stream/stream.js` | Integración del modo stream: configuración, pantalla, menú e historial |
| `pruebas/` | Pruebas sin dependencias: `vueltas.mjs`, `records.mjs`, `cruces.mjs` (nada estorba en el carril), `fisica.mjs`, `suave.mjs` y las del modo stream (`eventos.mjs`, `conexion.mjs`, `carrera.mjs`, `director.mjs`): `node features/boqueron/pruebas/<archivo>`. `stream3d.html` es una prueba manual en el navegador |
| `js/notas.js` | Notas de la versión en la portada |
| `js/anonuevo.js` | Show de año nuevo: botón "Viaja al fin del año", cuenta regresiva, drones, pólvora, reflectores y sonido desde el mirador del alto. Arranca solo a la medianoche del 31 de dic. y del 1, 2 y 3 de enero; `__juego.show` lo expone para pruebas |
| `notas/` | **Contenido de las notas: `versiones.js` y `capturas/`** |
| `herramientas/` | Capturas en lote (`captura.mjs`) y generación de la pista |
| `datos/` | Generado por `herramientas/`. No editar a mano |

### Modo stream

En la portada, **Modo stream** abre la configuración. Con Euler Stream se escribe el @ del canal (o se pega el enlace de TikTok) y la clave propia, que se guarda solo en este navegador y se envía solo a Euler Stream; **Olvidar clave** la borra. También están Sala del Live local y **Probar sin live**, que usa el simulador de la página.

Quien entra al live pasa directo a la pista si hay puesto; si no, a la cola. TikTok no avisa de todos los que entran ni de quién se va: también cuenta quien sigue, comparte o se suscribe. La lista `ranks` que llega con el número de espectadores no sirve para esto, porque incluye a gente que ya se fue.

Durante la carrera se ven los cinco primeros (tres en celular), el cupo, la cola y el estado de la conexión. Cada evento sale con sus puntos en una lista y junto al nombre del corredor: un comentario vale 1, cada tap 1 y cada diamante 10. El límite se cambia en vivo desde **Menú** y **Nueva carrera** pone los puntos a cero. **Ocultar** quita la tabla, el mapa, la hora y los botones, y deja los eventos y los nombres; se recupera tocando la pantalla o con H.

TikTok no dice quién sale del live, pero sí cuántos quedan. Con **Ajustar a los espectadores** (en **Menú**, encendido), si hay más personas en pista y en cola que espectadores, sale cada 2,5 s la que lleva más tiempo sin dar señales; siempre queda una. Quien interactúa cuenta como presente y vuelve con sus puntos. TikTok tampoco anuncia siempre a quien reingresa: si el número sube, nadie se anuncia en 4 s y todos los espectadores estaban corriendo, vuelve el último que dio señales de los que salieron. Al recargar la página pasa lo mismo con el primer conteo. Es la misma idea de `fitToViewers` en Sala del Live, con una espera de 10 s para quien acaba de entrar, porque el conteo llega atrasado.

Con la pista llena, quien está en la cola y reacciona le quita el puesto al último si tiene más puntos; si empatan, solo si el último lleva 20 s quieto. Quien sale de la pista, por lo que sea, se orilla, frena y desaparece cuando queda 110 m atrás del grupo (`saliendo` en `carrera.js`).

TikTok agrupa los taps y no manda todos. **Avisos que llegan de TikTok**, en **Menú**, muestra los últimos mensajes recibidos y cuántos llegaron de cada tipo; **Copiar registro** incluye el último de cada tipo, tal como llegó.

En **Menú** está la lista de corredores, con **Sacar** y **Devolver**. Los puntos de quien no está en pista se guardan 10 minutos (se puede poner 5, 30 o 60) y luego se borran, también si la página se recargó en ese tiempo. A quien está en pista no se le borra nada. El historial se guarda por canal cada 5 s y al salir, salvo con el simulador.

Para probar sin live, `?stream=demo&corredores=20` arranca directo con el simulador y 20 corredores en pista. El límite por defecto es 20 en escritorio y 10 en móvil; un número alto pide un PC más potente. `window.__juego.stream` expone `pista`, `cola` y `foco` para pruebas, sin la clave, y `evento({ tipo, id, nombre, foto, … })` simula uno.

### Calidad gráfica

`NIVELES` en `js/calidad.js` dice qué prende cada nivel. En Automática el nivel inicial sale de la tarjeta gráfica y luego lo corrigen los FPS. `?calidad=minima` (o `baja`, `media`, `alta`, `ultra`) lo fija para probar. Todo efecto nuevo que cueste debe depender de un campo de esa tabla.

El fondo se logra con trucos baratos: la ciudad es una sola malla instanciada sobre las casas reales de OpenStreetMap; los árboles lejanos son cuadros de dos triángulos con la foto de cada especie, tomada al cargar; las laderas y la cordillera se pintan en el sombreador. Los árboles de verdad dan paso a las siluetas a la distancia `siluetas` del nivel.

### Agregar un vehículo

Cada vehículo jugable es una fábrica registrada en `js/garaje.js` (`{ id, nombre, clase, crear }`) que se puede llamar varias veces: cada llamada devuelve una instancia nueva, con sus propios materiales, porque la sombra de la mejor vuelta usa una copia aparte. Convenciones: mira hacia -Z, X+ es la derecha del conductor, Y arriba, origen a ras de piso y unidades en metros.

La fábrica devuelve:

```js
{
  id, nombre,            // 'kitsune' | 'kaze' | 'e36' | 'xpulse', texto para el selector
  raiz,                  // THREE.Group que juego.js coloca en la vía (posición, rumbo, pendiente, peralte)
  g,                     // THREE.Group hijo de raiz; la inclinación y el balanceo se aplican aquí
  piloto,                // Group que se oculta en cámara casco/cabina (manillar o tablero siguen visibles)
  freno,                 // Mesh con MeshBasicMaterial propio; juego.js le cambia el color al frenar
  faro: [x, y, z],       // posición de la farola en el espacio de g
  medio: { ancho, largo }, // semiancho y semilargo para choques
  fis: { acel, vmax, freno, agarre, giro }, // m/s², m/s, m/s², m/s², respuesta del giro (1/s); derrape: 1 si puede derrapar
  camara: { atras, alto, ojo: [x, y, z], ladeo }, // persecución; ojo del conductor en g; ladeo en casco (0 a 1)
  anima(est, dt),        // única entrada de animación; juego.js la llama en cada cuadro
}
```

`crear({ ligera })` debe aceptar `ligera`: menos de 60.000 triángulos, para calidad baja, la sombra y el modo stream. La malla que se pinta se llama `carroceria`.

`est = { v, inc, giro, a, gas, freno, derrape, rpm, nitro }`: velocidad (m/s), inclinación pedida (+ izquierda), giro suavizado (-1..1, + izquierda), ángulo respecto a la vía, gas y freno. `anima` hace todo el movimiento interno (inclinación en `g.rotation.z`, ruedas, dirección, conductor) sin reservar memoria por cuadro. Rotación positiva en Z inclina a la izquierda; rotación positiva en Y gira la dirección a la izquierda. Si el vehículo tiene sonido propio, agrega su perfil en `MOTORES` de `js/juego.js`.

## Repartir el trabajo

Una persona o un agente por tramo, cada uno en su rama y tocando solo su archivo de `tramos/` y las notas de la versión. Un cambio en `js/` afecta a todos: va en una rama aparte y se integra primero.

| Tramo | Archivo | Puntos | Estado |
|---|---|---|---|
| Retorno de El Tambo | `tambo.js` | 3300 a 4200 | Replicado (Street View, feb. y mar. 2026) |
| La Romelia | `romelia.js` | 6700 a 500 | Replicado (Street View, feb. y mar. 2026) |
| Subida | `subida.js` | 500 a 2560 | Replicado (Street View, feb. y mar. 2026) |
| Túnel y helicoidal | `helicoidal.js` | 2560 a 3300 | Replicado (Street View, feb. y mar. 2026) |
| Salida de Santa Rosa | `santarosa.js` | 4200 a 4900 | Replicado (Street View, feb. y mar. 2026) |
| Bajada | `bajada.js` | 4900 a 6700 | Replicado (Street View, feb. y mar. 2026) |

**Punto** es la distancia en metros desde La Romelia, en el sentido de la marcha. Se ve en pantalla al jugar; en la cámara Libre sigue a la cámara.

### Formato de un tramo

Convenciones: `s` = punto en metros sobre la vía (LARGO≈7032, circular). `lado`: 1 izquierda, -1 derecha, en el sentido de la marcha. `d` = metros desde el eje, siempre positivo (el signo lo pone `lado`). La calzada llega a A=4.7. `desde`/`hasta` en metros; si `hasta < desde` el rango cruza la meta (circular). Todos los campos son listas opcionales en el objeto que exporta cada tramo. Alturas sobre la rasante de la vía salvo que se diga otra cosa.

```js
bordes:   [{ desde, hasta, lado, tipo }]
  // Reemplaza el borde automático en ese rango. tipos:
  // 'defensa' (viga W metálica gris con postes), 'defensaAlta' (viga metálica sobre murete ocre),
  // 'jersey' (barrera new jersey de concreto ocre/beige envejecido con juntas cada 6 m, 0.85 m de alto),
  // 'jerseyAmarillo' (igual, pintada de amarillo desgastado), 'jerseyGris' (módulos sueltos grises de 2 m),
  // 'baranda' (viaducto helicoidal: bordillo de concreto 0.35 m + dos tubos horizontales AMARILLOS y parales amarillos cada 2 m, 1.05 m de alto),
  // 'barandaPuente' (puente viejo: parales y dos vigas de concreto pintadas de amarillo),
  // 'bordillo' (sardinel gris de concreto 0.2 m), 'bordilloAmarillo' (sardinel amarillo con cortes negros cada 6 m),
  // 'cuneta' (canal de concreto en V de 1 m, sin barrera), 'nada'
pintura:  [{ desde, hasta, izq, centro, der }]
  // izq/der: 'blanca' | 'amarilla' | 'nada'; centro: 'discontinua' | 'continua' | 'dobleAmarilla' | 'nada'. Por defecto blanca/discontinua/blanca.
marcas:   [{ s, d, lado, tipo, texto, largo }]
  // pintura en el piso. tipo: 'flecha', 'flechaIzq', 'flechaRectaIzq', 'flechaVuelta', 'texto' (texto alargado legible al avanzar: 'PARE','30'),
  // 'cebra' (paso peatonal a todo el ancho), 'lineasReductoras' (3 grupos de franjas blancas transversales), 'escolar' (rombo amarillo), 'achurado' (zona amarilla/blanca con diagonales; usa largo y ancho)
resaltos: [{ s, largo }]      // reductor: lomo de 7 cm de alto, fondo amarillo con triángulos blancos, todo el ancho; por defecto largo 4
taches:   [{ desde, hasta, lado, d, cada, color }]   // tachones amarillos/ojos de gato; por defecto d 4.6, cada 3, 'amarillo'
senales:  [{ s, lado, d, tipo, texto, ancho, alto, altura, gira }]
  // tipo: 'verde' (por defecto; texto:[líneas], bordes blancos), 'bandera' (verde grande en ménsula sobre un poste lateral, panel a 5.2 m sobre la vía),
  // 'portico' (paneles verdes en una estructura que cruza la vía; texto:[[lineas panel1],[lineas panel2]]),
  // 'curvaIzq','curvaDer','curvaCerradaIzq','curvaCerradaDer','sinuosa','resalto','angosta','tunel','bicicleta','altura490' (rombos amarillos con pictograma negro),
  // 'escolar' (pentágono amarillo-verde limón), 'vel30','vel40','vel50','vel60' (círculo blanco borde rojo), 'altura490r' (circular), 'noAdelantar','noParquear', 'pare' (octágono), 'cedaPaso',
  // 'chevronIzq','chevronDer' (panel amarillo-naranja con flecha negra), 'blanca' (panel blanco con texto negro), 'reverso' (dorso gris de una señal del otro sentido; forma en texto:'rombo'|'octagono'|'rect'), 'ledVelocidad' (panel oscuro con dígitos LED rojos y panel solar)
chevrones: [{ desde, hasta, cada, lado, d, dir }]   // atajo: fila de chevrones; dir 1 izquierda, -1 derecha. Si un tramo declara `chevrones` (aunque sea []), en su rango se apagan los automáticos.
muros:    [{ desde, hasta, lado, d, alto, inclina, tipo, ancho }]
  // muro de contención que sube desde el borde. inclina = metros que se aleja arriba. tipo: 'concreto' (losas grises con juntas y manchas),
  // 'mural' (pintura colorida de naturaleza: aves, flores blancas y amarillas, hojas, fondo turquesa/azul, composición propia), 'terrazas' (3 escalones de piedra con musgo), 'piedra'
vallas:   [{ s, lado, d, ancho, alto, altura, titulo, lineas, fondo, tinta, patas, gira }]     // valla publicitaria con estructura metálica
postes:   [{ s, lado, d, tipo }]   // 'luz' (concreto con brazo y luminaria hacia la vía), 'concreto', 'madera', 'metal' (alto con crucetas), 'torre' (torre de alta tensión en celosía, 28 m)
cables:   [{ postes: [[s,lado,d],...], alto, hilos }]   // catenarias entre puntos consecutivos, `alto` 8 y `hilos` 3 por defecto
lamparas: [{ desde, hasta, cada, lado }]              // ya existe: lámparas que alumbran de noche
arboles:  [{ s, lado, d, especie, escala, n, largo }]  // n ejemplares repartidos al azar en `largo` metros a lo largo de la vía (y ±3 m en d). Por defecto n 1.
  // especies: 'yarumo','saman','eucalipto','guadual','palma','platano','cafe','arbusto','pastoAlto','helecho','heliconia','araucaria','pino','secoRamas','bosque'
edificios:[{ s, lado, d, ancho, fondo, alto, pared, techo, colorTecho, tipo, letrero, gira, base }]
  // ancho = paralelo a la vía. d = distancia al frente. techo: 'dosAguas' | 'plano' | 'unAgua'. tipo: 'casa' | 'kiosco' (abierto con techo y mostrador) | 'local' (con vitrinas) | 'bodega' | 'fonda' (corredor con chambranas y barandas) | 'ladrillo'
  // base: 'suelo' (por defecto, usa la altura del terreno) | 'via' (a nivel de la rasante)
objetos:  [{ s, lado, d, tipo, ... }]   // 'tanque' (tanque blanco/rojo cilíndrico sobre la loma), 'parasol' (sombrilla de colores), 'mesas', 'cono', 'cerca' ({desde,hasta,lado,d}: cerca de alambre con postes de madera), 'malla' ({desde,hasta,lado,d}: malla eslabonada), 'baranda' ({desde,hasta,lado,d}: baranda peatonal de mirador), 'anden' ({desde,hasta,lado,d,ancho}), 'motoParqueada', 'carroParqueado', 'mojon' (poste naranja/ladrillo corto), 'banca'
taludes:  [{ desde, hasta, lado, d, alto, inclina, color }]   // ladera de pasto/tierra pegada a la vía que sube `alto` y se aleja `inclina`; color 'pasto' | 'tierra' | 'mixto'. Tapa el hueco entre la cuneta y el terreno.
limpiar:  [{ desde, hasta, lado, d }]    // no poner vegetación automática entre la vía y d metros en ese lado
```

Las `lamparas` ponen poste y alumbran de noche; `postes` de tipo `luz` son solo decorativos. `casas` son índices de `CASAS` en `datos/lugares.js`. `limpiar` quita solo la vegetación automática: la de `arboles` se respeta.

### Formato de un cruce

Los cruces se declaran uno por archivo en `tramos/cruces/` (`tambo.js`, `enlace.js`, `romelia.js`) y se reúnen en `tramos/cruces/index.js` como `CRUCES`. El motor está en `js/cruces.js`. Todas las coordenadas son de mapa `[X, Y]` en metros, las de `datos/pista.js` (X este, Y norte).

```js
export default {
  id: 'tambo',
  contorno: [[X, Y], ...],
  // Polígono que encierra el cruce. Dentro se ajusta el terreno por debajo del asfalto,
  // se quita vegetación automática y se protege de la declarada salvo en islas de pasto.
  calzadas: [{
    puntos: [[X, Y], ...],
    ancho: 9.4,              // número o lista por punto (embudos)
    izq: 'blanca', der: 'blanca', centro: 'discontinua',
    lineas: [[a, b], ...]    // opcional: tramos en metros desde el inicio donde se pinta
  }],
  // Cinta de asfalto suavizada con Catmull-Rom (muestreo ~2 m).
  // izq/der: 'blanca' | 'amarilla' | 'discontinua' | 'nada'.
  // centro: 'blanca' | 'amarilla' | 'dobleAmarilla' | 'discontinua' | 'nada'. Por defecto 'nada'.
  asfalto: [[[X, Y], ...]],  // polígonos de relleno (narices, ampliaciones), pueden ser cóncavos
  islas: [{
    borde: [[X, Y], ...],
    suave: false,            // opcional: borde suavizado con Catmull-Rom cerrado (~1 m), con el primer punto como esquina viva
    tipo: 'achurado',        // 'achurado' | 'pasto'
    color: 'amarilla',       // 'amarilla' | 'blanca' (franjas de achurado)
    fondo: false,            // achurado: pinta el interior de amarillo oscuro
    angulo: 45,              // grados de mapa (0 = este, 90 = norte)
    paso: 2.2, franja: .6    // separación entre franjas y ancho de cada una, en metros
  }],
  // achurado: contorno de 15 cm + franjas diagonales recortadas contra el polígono.
  // pasto: isla de césped con sardinel de concreto de 15 cm alrededor.
  lineas: [{ puntos: [[X, Y], ...], color: 'blanca', tipo: 'continua', ancho: .15, trazo: 1, vacio: 1, suave: false }],
  // color: 'blanca' | 'amarilla'; tipo: 'continua' | 'discontinua'; suave: true suaviza los puntos con Catmull-Rom (~1 m).
  marcas: [{ en: [X, Y], rumbo: 0, tipo: 'flecha', texto: '', largo: 4, ancho: 1.6 }],
  // rumbo en grados de brújula del sentido de marcha (0 = norte, 90 = este).
  // tipos: los de materialMarca de detalles.js ('flecha', 'flechaIzq', 'flechaRectaIzq',
  // 'flechaVuelta', 'texto', 'escolar', 'achurado') más 'cedaPaso' (triángulo blanco).
  bordillos: [{ puntos: [[X, Y], ...], tipo: 'bordillo' }],
  // sardinel suelto de 20 cm de alto y 20 cm de ancho; tipo: 'bordillo' | 'bordilloAmarillo'.
  aberturas: [[desde, hasta, lado]],
  // en puntos s del circuito: quitan bordes, muros, bermas y taludes de ese lado.
  sinLineas: [[desde, hasta]],
  // en puntos s del circuito: apaga todas las líneas automáticas (izq, centro, der).
  recortarRamales: { 'A Santa Rosa': 40 }
  // nombre del ramal de PISTA.ramales: metros iniciales que no se dibujan (los pone el cruce).
};
```

`lado` en `aberturas` es 1 izquierda y -1 derecha. Alturas: el cruce usa una única `altura(x, z)` (`x = X - P.centro[0]`, `z = -(Y - P.centro[1])`); sobre el circuito es la superficie exacta con su peralte y fuera empalma sin escalones hacia el ramal o el terreno. El asfalto del cruce queda 2–4 cm por debajo del circuito y la pintura 1–2 cm sobre el asfalto visible. El terreno de `TD` se reajusta en memoria antes de construir la malla (sin tocar `datos/`) y las líneas automáticas se pueden apagar por rangos de `s`. La geometría se fusiona por material y cruce.

### Reglas

- Nada inventado: casas, letreros, resaltos y lámparas salen de capturas reales.
- Sin marcas comerciales, personas ni publicidad política en vallas y murales: texto genérico o composición propia.
- Las capturas de Street View son referencia y no se suben al repositorio.
- Menos de 1,5 millones de triángulos y 750 dibujos en cualquier punto.
- Revisar cada cambio de día y de noche, y en celular.
- Mirar los FPS antes y después (tocando el texto del punto se ven los detalles).

## Versiones y notas

**Cada publicación a `master` que toque esta feature lleva una versión nueva con sus notas.** Los jugadores la ven en la portada, sobre la tarjeta de inicio.

Antes de dar por terminado un cambio en `features/boqueron/`:

1. Mirar qué versión está publicada: `git fetch`, y luego `git show origin/master:features/boqueron/notas/versiones.js`.
2. Si la primera entrada de `notas/versiones.js` es esa misma versión, agregar una nueva **al principio** de la lista. Si ya es más nueva, está sin publicar: sumar el cambio a esa entrada.
3. Número: sube el último (`0.2.0` a `0.2.1`) si solo hay arreglos, y el del medio (`0.2.1` a `0.3.0`) si hay algo nuevo para el jugador.
4. Describir cada cambio como lo nota quien juega, sin nombres de archivos ni términos de código. Un cambio interno que no se ve también sube la versión: basta una línea como "Mejoras internas".
5. Agregar al menos una captura real por cada cambio visible, en `notas/capturas/<versión>/`: WebP, máximo 1280 px de ancho y unos 150 KB, con su `alt`. Un cambio que no se puede ver va sin `capturas`.
6. Justo antes de publicar, poner en `fecha` el momento de la publicación, con zona horaria (`-05:00`). De ahí sale "Últimos cambios hoy, 5:24 p. m.".

Las versiones ya publicadas no se editan ni se borran. Si otra rama publicó antes el mismo número, la que falta por publicar toma el siguiente y renombra su carpeta de capturas.

## Volver a generar la pista

```
git clone https://github.com/sebachoh/pereira-tgv
pip install numpy scipy matplotlib
MAPA_TGV=./pereira-tgv python3 features/boqueron/herramientas/generar_pista.py
```

## Datos y créditos

- Trazado, accesos y casas: © colaboradores de OpenStreetMap, licencia ODbL. El crédito debe seguir visible en el juego.
- Relieve: Mapzen / AWS Terrain Tiles.
- **Pendiente antes de lanzar:** los datos se leyeron del repo `pereira-tgv`, que no indica licencia. Conviene bajarlos directamente de OpenStreetMap y de Terrain Tiles.

La página lleva `noindex` mientras sea prototipo.
