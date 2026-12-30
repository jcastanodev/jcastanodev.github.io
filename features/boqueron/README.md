# Feature: Boquerón (`/features/boqueron/`)

Juego de motos en el navegador sobre la vía real Boquerón, entre Dosquebradas y Santa Rosa de Cabal: 7 km en circuito, de La Romelia al retorno de El Tambo por el helicoidal, y de vuelta por la bajada. Es HTML y JavaScript con three.js, sin compilación.

## Probarlo

Desde la raíz del sitio, `npx browser-sync start --server` y abrir `/features/boqueron/`. No funciona abriendo el archivo directo, porque usa módulos.

## Dónde está cada cosa

| Ruta | Qué hace |
|---|---|
| `tramos/` | **Detalles de la vía, un archivo por tramo.** Aquí se trabaja casi siempre |
| `js/juego.js` | Física, controles, cámaras, vueltas, reloj y rendimiento |
| `js/mundo.js` | Terreno, vía, puentes, túnel, señales, vegetación y muros |
| `js/luces.js` | Hora del día, cielo, farola, lámparas y luces de vehículos |
| `js/lugares.js` | Accesos, casas y luces de las ciudades |
| `js/vehiculos.js` | Moto, piloto y tráfico |
| `datos/` | Generado por `herramientas/`. No editar a mano |

## Repartir el trabajo

Una persona o un agente por tramo, cada uno en su rama y tocando solo su archivo de `tramos/`. Un cambio en `js/` afecta a todos: va en una rama aparte y se integra primero.

| Tramo | Archivo | Puntos | Estado |
|---|---|---|---|
| Retorno de El Tambo | `tambo.js` | 3300 a 4200 | En curso, esperando capturas |
| La Romelia | `romelia.js` | 6700 a 500 | Pendiente |
| Subida | `subida.js` | 500 a 2560 | Pendiente |
| Túnel y helicoidal | `helicoidal.js` | 2560 a 3300 | Pendiente |
| Salida de Santa Rosa | `santarosa.js` | 4200 a 4900 | Pendiente |
| Bajada | `bajada.js` | 4900 a 6700 | Pendiente |

**Punto** es la distancia en metros desde La Romelia, en el sentido de la marcha. Se ve en pantalla al jugar; en la cámara Libre sigue a la cámara.

### Formato de un tramo

```js
senales:  [{ s: 3666, lado: -1, d: 6.9, ancho: 5.4, alto: 2.4, texto: ['Retorno', 'El Tambo'] }]
lamparas: [{ desde: 3736, hasta: 3996, cada: 29, lado: -1 }]
casas:    [12, 57]   // índices de CASAS en datos/lugares.js
```

`s` es el punto, `lado` es 1 a la izquierda y -1 a la derecha, y `d` son los metros desde el eje de la vía. Los resaltos todavía no tienen soporte.

### Reglas

- Nada inventado: casas, letreros, resaltos y lámparas salen de capturas reales.
- Revisar cada cambio de día y de noche, y en celular.
- Mirar los FPS antes y después (tocando el texto del punto se ven los detalles).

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
