# Boquerón: modo stream. Plan de implementación

**Goal:** que los espectadores de un TikTok LIVE corran en Boquerón, desde GitHub Pages.

**Architecture:** módulos puros sin three.js ni DOM (`eventos`, `carrera`, `director`), una capa de conexión, una capa 3D y una integración pequeña en `juego.js`. Todo evento externo se normaliza una sola vez.

**Tech Stack:** HTML, módulos ES, three.js 0.180 por CDN. Sin compilación ni dependencias nuevas.

**Spec:** `docs/superpowers/specs/2026-12-30-boqueron-stream-design.md`

## Global Constraints

- Código, comentarios y textos en español, con el estilo de `features/boqueron/js/`.
- Los módulos puros no importan three.js ni tocan `document`, `window` o `localStorage`; reciben lo externo por parámetro.
- Las pruebas son `features/boqueron/pruebas/<nombre>.mjs`, con `node` y `node:assert`, sin dependencias, como `vueltas.mjs`.
- Nada de `innerHTML` con datos de espectadores: solo `textContent`.
- La clave de Euler no se registra en consola ni aparece en mensajes de error.
- El modo de un jugador se comporta igual que antes.
- Commits en inglés, Conventional Commits, asunto de 50 caracteres o menos, archivos agregados por nombre. Sin push.

## Contratos compartidos

```js
// Evento normalizado
{ tipo: 'entra',        id, nombre, foto }
{ tipo: 'comentario',   id, nombre, foto, texto }
{ tipo: 'tap',          id, nombre, foto, cantidad }
{ tipo: 'regalo',       id, nombre, foto, regalo, diamantes, cantidad } // diamantes: total (valor x cantidad)
{ tipo: 'espectadores', total }
// id: string sin @; nombre: string de 1 a 40 caracteres; foto: URL https o ''

// Corredor en pista
{ id, nombre, foto, puntos, vehiculo: 'xpulse'|'e36', color: 0xRRGGBB, puesto /* 1 = primero */,
  s /* m, acumulado, no circular */, d /* m, + izquierda */, a, v /* m/s */, inc, giro, turbo /* 0..1 */ }
```

## Review Focus

- Ráfaga de cientos de taps por segundo: la cámara no parpadea y los cuadros no caen.
- Nombre vacío, con emojis, muy largo o con HTML: se ve como texto y no rompe la etiqueta.
- Bajar el límite con la pista llena: sobran los de menos puntos, pasan a la cola y conservan sus puntos.
- `localStorage` bloqueado o con datos dañados: el modo arranca igual, sin historial.
- Se va el corredor enfocado: la cámara pasa a otro sin error.

### Task 1: Eventos y conexión

**Files:** Create `js/stream/eventos.js`, `js/stream/conexion.js`, `js/stream/simulador.js`; Test `pruebas/eventos.mjs`, `pruebas/conexion.mjs`.

**Produces:**
- `crearNormalizador() -> (tipo: string, data: object) => evento | null`. `tipo` es el nombre de Euler: `WebcastMemberMessage`, `WebcastChatMessage`, `WebcastLikeMessage`, `WebcastGiftMessage`, `WebcastRoomUserSeqMessage`. Ignora duplicados por `data.common.msgId|messageId` (recuerda 2000).
- `conecta({ fuente: 'euler'|'sala'|'simulador', canal, clave, url, alEvento, alEstado, WS = WebSocket, espera = setTimeout }) -> { cierra() }`. `alEstado({ estado: 'conectando'|'conectado'|'esperando'|'error', texto })`.
- `crearSimulador({ alEvento, azar = Math.random, cada = 900 }) -> { cierra(), lanza(tipo) }`.

**Decisiones:**
- Acepta los campos viejos y nuevos, igual que `sala-del-live/server.js` (`userOf`, `firstUrl` y los manejadores de MEMBER, LIKE, CHAT, GIFT, ROOM_USER). Un regalo en racha (tipo 1) solo cuenta con `repeatEnd`; antes devuelve `entra`.
- Euler: `wss://ws.eulerstream.com?uniqueId=<canal>&apiKey=<clave>`, con `URLSearchParams`. Cada trama es `{ messages: [{ type, data }] }`; también se acepta una suelta `{ type, data }`. Una trama dañada se ignora.
- Sala: al abrir envía `{ type: 'hello', role: 'carrera' }`; recibe `{ type: 'evento', evento }` ya normalizado y lo valida.
- Reintento a los 30 s para 4404, 4005, 4006, 4429, 4500 y cortes de red; a los 5 s para 1011, 1012, 4408, 4555, 4556 y 4557. No reintenta 4400, 4401 ni 4403: estado `error` con un texto que diga qué corregir. `cierra()` cancela el reintento y silencia todo.

**Pruebas:** formato viejo y nuevo de cada tipo; regalo en racha; duplicado; usuario sin id; nombre de 200 caracteres recortado sin partir emojis; código 4401 sin reintento y sin la clave en el texto; 4404 reintenta; `cierra()` durante la espera no reconecta.

### Task 2: Carrera

**Files:** Create `js/stream/carrera.js`; Test `pruebas/carrera.mjs`.

**Produces:**
```js
crearCarrera({ limite = 20, largo, inicio = 0, velocidad /* (s) => m/s del pelotón */, curva /* (s) => curvatura 1/m */, azar = Math.random, historial = null }) -> {
  evento(ev, ahora),      // ms. Devuelve { corredor|null, nuevo: boolean, enCola: boolean }
  paso(dt, ahora),        // avanza todos los corredores
  pista,                  // arreglo de corredores ordenado por puesto
  cola,                   // [{ id, nombre, foto, puntos }] en orden de entrada
  ponLimite(n, ahora),    // 1..100
  nuevaCarrera(),         // puntos a 0 y todos parejos; conserva a los presentes
  exporta() -> object,    // historial serializable, máximo 500 personas, las de más puntos
}
```

**Decisiones:**
- Puntos: comentario 1, tap 1 por cantidad, regalo 10 por diamante. `entra` da 0.
- Orden: más puntos primero; en empate, quien llegó antes a esos puntos.
- Lugar objetivo: se acumula desde el líder. Separación con el siguiente: `2.6 + min(6, 1.5 * log2(1 + diferencia de puntos))`. Si la suma pasa de `max(70, 2.6 * (n - 1))`, se encoge solo lo que excede 2.6.
- Carriles `d` en -2.7, 0 y 2.7 según el puesto, con cambio suave. Al adelantar se separan de lado: dos corredores no quedan traslapados (|Δs| < 4.2 y |Δd| < 1.6) más de 0.5 s seguidos.
- Velocidad relativa al pelotón hasta 8 m/s, o 14 con `turbo`. `turbo` sube a 1 con cada interacción y baja a 0 en 3 s. Nunca se retrocede: `v >= 0`.
- Quien entra a la pista aparece 12 m detrás de su lugar objetivo y lo alcanza.
- Cupo, cola y rotación según la spec (20 s mínimos, 180 s de inactividad). Bajar el límite aplica de inmediato.
- Vehículo y color al azar la primera vez; se conservan en el historial.

**Pruebas:** salida pareja; más puntos quedan delante tras 30 s simulados; con 40 corredores y un regalo de 10 000 diamantes la distancia total respeta el tope; cola por puntos; regreso con historial recupera puntos, vehículo y color; rotación por puntos y por inactividad; límite de 20 a 5 conserva puntos; historial dañado se ignora; sin traslape sostenido; 100 corredores durante 60 s simulados sin `NaN`.

### Task 3: Director de cámara

**Files:** Create `js/stream/director.js`; Test `pruebas/director.mjs`.

**Produces:**
```js
crearDirector({ azar = Math.random }) -> {
  interaccion(id, tipo, ahora),  // tipo del evento normalizado
  paso(ahora, pista) -> { id, toma, corte: boolean, motivo: 'interaccion'|'carrera' } | null,
}
// toma: 'frente' | 'persecucion' | 'lateral' | 'borde' | 'dron'
```

**Decisiones:**
- Una interacción enfoca a esa persona 7 s desde su última acción. Un regalo, 10 s, y durante los primeros 5 s solo otro regalo lo reemplaza.
- El enfoque dura al menos 3 s antes de pasar a otra persona. Si entretanto llegan varias, gana la última. `entra` solo enfoca si no hay otra interacción vigente.
- Si la misma persona sigue activa, la toma cambia cada 8 s sin cambiar de persona.
- Recorrido sin interacciones, un paso cada 8 s: líder en `frente`, intermedio en `persecucion`, líder en `dron`, intermedio en `lateral`, último en `frente`, intermedio en `borde`, líder en `persecucion`. El intermedio se elige al azar entre los que no son primero ni último.
- Una interacción de alguien que no está en `pista` se guarda y se descarta a los 7 s. `corte` es `true` solo en el cuadro en que cambia la persona o la toma. Con la pista vacía devuelve `null`.

**Pruebas:** cada regla anterior; 300 taps por segundo de 50 personas durante 20 s dan como máximo un cambio cada 3 s; se va el corredor enfocado; pista de 1 y de 2.

### Task 4: Corredores en 3D

**Files:** Create `js/stream/corredores.js`, `pruebas/stream3d.html` (página de prueba manual).

**Produces:**
```js
crearCorredores({ escena, fabricas /* VEHICULOS */, coloca /* (obj, s, d, a) */, movil }) -> {
  cuadro(pista, dt, camara, idFoco), // crea, mueve, anima y libera
  objeto(id) -> THREE.Object3D | null,
  limpia(),
}
```

**Decisiones:**
- Los 4 más cercanos a la cámara (2 en `movil`) y el enfocado usan el modelo completo, tomado de una reserva reutilizable. Los demás usan un modelo sencillo de una moto con piloto y de un carro, de pocos triángulos, con `InstancedMesh` y color por corredor. Con histéresis para que no parpadeen.
- El color del corredor se nota en ambos modelos.
- Etiqueta sobre cada vehículo: puesto y nombre, en `Sprite` con textura de canvas. Se redibuja solo si cambia el puesto o el nombre, conserva un tamaño legible entre 5 y 60 m y se oculta a más de 90 m. La del enfocado es ámbar. Se muestra la foto si carga con CORS; si no, la inicial.
- `turbo` se ve como estela ámbar detrás del vehículo.
- Todo lo que sale de la pista libera su textura.

**Prueba:** la página muestra 60 corredores sintéticos en una recta, con `renderer.info` en pantalla. Meta: menos de 150 dibujos y 250 000 triángulos para los corredores.

### Task 5: Integración, pantalla y notas

**Files:** Create `js/stream/stream.js`, `js/stream/tomas.js`; Modify `js/juego.js`, `index.html`, `README.md`, `notas/versiones.js`, `notas/capturas/0.5.0/`, `_config.yml` si hace falta.

**Consumes:** todo lo anterior. **Produces:** `E.modo === 'stream'`.

**Decisiones:**
- Portada: botón «Modo stream» que abre un `dialog.signo` con fuente, @, clave (`type=password`, con enlace para crearla), límite, y «Empezar» y «Probar sin live». Se recuerdan en `localStorage` (`boqueron-stream`), con un botón «Olvidar clave».
- En la carrera: tabla de los 5 primeros con puntos, corredores y cupo, próximos de la cola, última interacción, estado de la conexión y una línea «Comenta, dale tap o regala para avanzar». Debe leerse en 1920×1080 y en 1080×1920. El límite se cambia en vivo desde el menú.
- `Ocultar` deja la tabla, los nombres y la última interacción, y quita los botones.
- `juego.js` solo delega: `paso`, cámara, foco de luces y mapa. Sin tráfico, sin vehículo propio, sin récords. Las tomas viven en `tomas.js`, evitan el terreno y funcionan en el túnel.
- El historial se guarda por canal como máximo cada 5 s y al salir. Un cambio de pestaña no abre la pausa.
- Versión `0.5.0` con notas y capturas según el README.

### Task 6: Puente en Sala del Live

**Files:** Modify `server.js`, `README.md` del repositorio `sala-del-live`, en una rama aparte.

**Decisiones:** rol `carrera` que recibe `{ type: 'evento', evento }` con el contrato normalizado para entrada, comentario, tap, regalo y espectadores, desde TikTok y desde las herramientas de prueba. Respeta los bloqueados. No cambia los demás roles.
