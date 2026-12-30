# Boquerón: modo stream

Aprobado el 30 de diciembre de 2026 (opción A).

## Para qué

Un streamer abre el juego en GitHub Pages, activa el modo stream y sus espectadores de TikTok LIVE corren en la vía. Participar da ventaja y cámara: eso es lo que anima a la gente a comentar, dar taps y regalar. Lo puede usar cualquier persona, no solo el dueño del sitio.

## Qué hace

- **Entrada:** quien entra al live, comenta, da taps o regala recibe un vehículo con su nombre.
- **Parejos:** todos salen juntos. Los puntos (comentario 1, tap 1, diamante 10) ordenan la carrera, y la distancia entre el primero y el último tiene tope.
- **Cupo:** límite de corredores ajustable (1 a 100). Si no cabe, la persona espera en la cola. De la cola se entra por puntos y luego por orden de llegada.
- **Rotación:** quien está en la cola con más puntos que el último de la pista ocupa su lugar. También cede el puesto quien lleva 3 minutos sin participar, solo si hay cola. Nadie sale antes de 20 s en pista.
- **Regreso:** los puntos, el vehículo y el color se guardan por canal. Quien vuelve recupera su posición, aunque se recargue la página. «Nueva carrera» borra los puntos.
- **Cámaras:** frente (mira al corredor desde adelante, hacia atrás), persecución, lateral, borde de vía y dron.
- **Enfoque:** la última interacción manda. Tras unos segundos sin interacciones, la cámara recorre líder, intermedios y último, cambiando de toma.
- **Sin estar en vivo:** un simulador genera espectadores y eventos.

## Conexión

| Fuente | Cómo |
|---|---|
| Euler Stream | `wss://ws.eulerstream.com` con el @ y la clave propia de cada streamer |
| Sala del Live | `ws://localhost:3000`, el proyecto local que ya existe. Sin clave |
| Simulador | Dentro de la página |

La clave se guarda solo en el navegador del streamer y se envía solo a Euler. Nunca se escribe en la consola, en la URL de la página ni en la pantalla durante la carrera.

## Enfoques considerados

- **A. Clave propia (elegido).** Sin servidor ni costo para el sitio.
- **B. Solo el @.** Exige un servidor que emita credenciales. Se puede sumar como otra fuente.
- **Solo servidor local.** Obliga a cada streamer a instalar Node.

## No incluye

Servidor propio, otras plataformas, que los espectadores manejen el vehículo ni choques entre corredores.

## Sería un fracaso si

- Un corredor se queda solo muy atrás o se escapa.
- La cámara salta sin parar cuando hay muchos eventos.
- El modo de un jugador cambia o pierde récords.
- Los nombres de los espectadores se insertan como HTML.
