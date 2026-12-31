// Reúne la moto, las piezas compartidas y el tráfico. Todo mira hacia -Z.
import { kit, mat, fundir } from './piezas.js';
import { crearMula } from './relleno/mula.js';
import { crearBus, crearBuseta } from './relleno/bus.js';
import { crearCarro } from './relleno/carros.js';
export { kit, mat, fundir };
export { crearMoto } from './moto.js';
/** tipo: mula, bus, buseta o una variante de carros.js. i reparte las variantes de remolque. */
export const crearVehiculo = (tipo, color, i = 0) => tipo === 'mula' ? crearMula(color, i % 3) : tipo === 'bus' ? crearBus(color) : tipo === 'buseta' ? crearBuseta(color) : crearCarro(tipo, color);
