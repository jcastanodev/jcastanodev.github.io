// Vehículos jugables: se crean una sola vez, cuando se usan por primera vez.
import { crearMoto } from './vehiculos.js';
import { crearE36 } from './e36.js';
import { crearDeportivo } from './deportivo.js';
import { crearDeportiva } from './deportiva.js';

export const VEHICULOS = [
  { id: 'kitsune', nombre: 'Kitsune GT', clase: 'Deportivo de derrape', crear: crearDeportivo },
  { id: 'kaze', nombre: 'Kaze 600 RR', clase: 'Moto deportiva', crear: crearDeportiva },
  { id: 'e36', nombre: 'BMW E36', clase: 'Cupé', crear: crearE36 },
  { id: 'xpulse', nombre: 'Hero XPulse 200', clase: 'Doble propósito', crear: crearMoto },
];
