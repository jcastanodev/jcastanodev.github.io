// Vehículos jugables: se crean una sola vez, cuando se usan por primera vez.
import { crearMoto } from './vehiculos.js';
import { crearE36 } from './e36.js';

export const VEHICULOS = [
  { id: 'xpulse', nombre: 'X-Pulse', crear: crearMoto },
  { id: 'e36', nombre: 'E36', crear: crearE36 },
];
