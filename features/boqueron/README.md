# Feature: Boquerón (`/features/boqueron/`)

Juego de motos en el navegador sobre la vía real Boquerón, entre Dosquebradas y Santa Rosa de Cabal: 7 km en circuito, de La Romelia al retorno de El Tambo por el helicoidal, y de vuelta por la bajada. Es HTML y JavaScript con three.js, sin compilación.

## Probarlo

Desde la raíz del sitio, `npx browser-sync start --server` y abrir `/features/boqueron/`. No funciona abriendo el archivo directo, porque usa módulos.

### Capturas

`herramientas/captura.mjs` levanta su propio servidor y un Chrome oculto, y toma todas las vistas en una sola carga. Armar el mundo es lo lento (unos 9 s, más con el equipo ocupado); cada vista extra cuesta 1 o 2 s. Por eso, **una llamada con todas las vistas**, después de terminar una ronda de cambios:

```
node features/boqueron/herramientas/captura.mjs "nombre=dia,s=3800" "nombre=noche,s=3800,hora=20" "nombre=arriba,x=9303,y=7985,alto=110"
```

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
| `js/carga.js` | Pantalla de carga; arranca `juego.js` cuando todo está listo |
| `js/juego.js` | Física, controles, cámaras, vueltas, reloj y rendimiento |
| `js/mundo.js` | Terreno, vía, puentes, túnel, señales, vegetación y muros |
| `js/detalles.js` | Reúne los detalles de los tramos: pintura, vegetación y lotes de dibujo |
| `js/bordes.js` | Barreras, bordillos, muros y taludes |
| `js/senales.js` | Señales de tránsito, chevrones y vallas |
| `js/objetos.js` | Edificios, postes, cables, cercas y mobiliario |
| `js/especies.js` | Árboles y plantas |
| `js/luces.js` | Hora del día, cielo, farola, lámparas y luces de vehículos |
| `js/lugares.js` | Accesos, casas y luces de las ciudades |
| `js/vehiculos.js` | Tráfico: mulas, buses y carros; reúne las piezas y la moto |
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
| `pruebas/` | Pruebas sin dependencias: `node features/boqueron/pruebas/vueltas.mjs` y las demás `.mjs`; `pruebas/stream3d.html` es una prueba manual en el navegador |
| `js/notas.js` | Notas de la versión en la portada |
| `notas/` | **Contenido de las notas: `versiones.js` y `capturas/`** |
| `herramientas/` | Capturas en lote (`captura.mjs`) y generación de la pista |
| `datos/` | Generado por `herramientas/`. No editar a mano |

### Modo stream

En la portada, **Modo stream** abre la configuración. Con Euler Stream se escribe el @ del canal (o se pega el enlace de TikTok) y la clave propia, que se guarda solo en este navegador y se envía solo a Euler Stream; **Olvidar clave** la borra. También están Sala del Live local y **Probar sin live**, que usa el simulador de la página.

Durante la carrera se ven los cinco primeros, el cupo, la cola, la última interacción y el estado de la conexión. El límite se cambia en vivo desde **Menú** y **Nueva carrera** pone los puntos a cero. **Ocultar** quita los botones y el reloj, y deja la tabla y los nombres; se recupera tocando la pantalla o con H. El historial se guarda por canal cada 5 s y al salir, salvo con el simulador.

Para probar sin live, `?stream=demo&corredores=20` arranca directo con el simulador y 20 corredores en pista. El límite por defecto es 20 en escritorio y 10 en móvil; un número alto pide un PC más potente. `window.__juego.stream` expone `pista`, `cola` y `foco` para pruebas, sin la clave.

### Agregar un vehículo

Cada vehículo jugable es una fábrica registrada en `js/garaje.js` (`{ id, nombre, crear }`) que se puede llamar varias veces: cada llamada devuelve una instancia nueva, con sus propios materiales, porque la sombra de la mejor vuelta usa una copia aparte. Convenciones: mira hacia -Z, X+ es la derecha del conductor, Y arriba, origen a ras de piso y unidades en metros.

La fábrica devuelve:

```js
{
  id, nombre,            // 'xpulse' | 'e36', texto para el selector
  raiz,                  // THREE.Group que juego.js coloca en la vía (posición, rumbo, pendiente, peralte)
  g,                     // THREE.Group hijo de raiz; la inclinación y el balanceo se aplican aquí
  piloto,                // Group que se oculta en cámara casco/cabina (manillar o tablero siguen visibles)
  freno,                 // Mesh con MeshBasicMaterial propio; juego.js le cambia el color al frenar
  faro: [x, y, z],       // posición de la farola en el espacio de g
  medio: { ancho, largo }, // semiancho y semilargo para choques
  fis: { acel, vmax, freno, agarre, giro }, // m/s², m/s, m/s², m/s², respuesta del giro (1/s)
  camara: { atras, alto, ojo: [x, y, z], ladeo }, // persecución; ojo del conductor en g; ladeo en casco (0 a 1)
  anima(est, dt),        // única entrada de animación; juego.js la llama en cada cuadro
}
```

`est = { v, inc, giro, a, gas, freno }`: velocidad (m/s), inclinación pedida (+ izquierda), giro suavizado (-1..1, + izquierda), ángulo respecto a la vía, gas y freno. `anima` hace todo el movimiento interno (inclinación en `g.rotation.z`, ruedas, dirección, conductor) sin reservar memoria por cuadro. Rotación positiva en Z inclina a la izquierda; rotación positiva en Y gira la dirección a la izquierda. Si el vehículo tiene sonido propio, agrega su perfil en `MOTORES` de `js/juego.js`.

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
