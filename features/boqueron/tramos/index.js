// Reúne los tramos. El primero de la lista es donde empieza el juego.
import tambo from './tambo.js';
import romelia from './romelia.js';
import subida from './subida.js';
import helicoidal from './helicoidal.js';
import santarosa from './santarosa.js';
import bajada from './bajada.js';
const todos = [tambo, romelia, subida, helicoidal, santarosa, bajada];
const lista = nombre => todos.flatMap(t => t[nombre] || []);
export const TRAMOS = todos.map(t => ({ id: t.id, nombre: t.nombre, s: t.inicio }));
export const LAMPARAS = lista('lamparas'), SENALES = lista('senales'), CASAS_LISTAS = lista('casas');
export const BORDES = lista('bordes'), PINTURA = lista('pintura'), MARCAS = lista('marcas'), RESALTOS = lista('resaltos'), TACHES = lista('taches');
export const CHEVRONES = lista('chevrones'), MUROS = lista('muros'), VALLAS = lista('vallas'), POSTES = lista('postes'), CABLES = lista('cables');
export const ARBOLES = lista('arboles'), EDIFICIOS = lista('edificios'), OBJETOS = lista('objetos'), TALUDES = lista('taludes'), LIMPIAR = lista('limpiar');
// Declarar chevrones, aunque sea una lista vacía, apaga los automáticos dentro del tramo.
export const RANGOS_CHEVRONES = todos.filter(t => Object.prototype.hasOwnProperty.call(t, 'chevrones')).map(t => ({ desde: t.desde, hasta: t.hasta }));
