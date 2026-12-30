// Reúne los tramos. El primero de la lista es donde empieza el juego.
import tambo from './tambo.js';
import romelia from './romelia.js';
import subida from './subida.js';
import helicoidal from './helicoidal.js';
import santarosa from './santarosa.js';
import bajada from './bajada.js';
const todos = [tambo, romelia, subida, helicoidal, santarosa, bajada];
export const TRAMOS = todos.map(t => ({ id: t.id, nombre: t.nombre, s: t.inicio }));
export const LAMPARAS = todos.flatMap(t => t.lamparas), SENALES = todos.flatMap(t => t.senales), CASAS_LISTAS = todos.flatMap(t => t.casas);
