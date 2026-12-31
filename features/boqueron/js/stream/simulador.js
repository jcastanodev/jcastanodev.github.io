// Simulador de espectadores y eventos para probar Boquerón sin estar en vivo.
// Sin three ni DOM para poder probarlo con node.

const NOMBRES = [
  'Ana', 'Beto', 'Carla', 'Dani', 'Elena', 'Fer', 'Gabi', 'Hugo',
  'Iris', 'Juan', 'Karla', 'Luis', 'Majo', 'Nico', 'Oli', 'Paco',
  'Quique', 'Rosa', 'Sofi', 'Tato', 'Uli', 'Vale', 'Willy', 'Xime', 'Yago', 'Zoe',
];
const FRASES = [
  '¡Vamos!', 'Que bueno', 'Hola a todos', 'Dale dale', '🔥🔥🔥',
  'Esa curva', '¿En vivo?', 'Saludos desde Pereira', 'Muy rápido', 'Jajaja',
];
const REGALOS = [
  { nombre: 'Rosa', valor: 1 },
  { nombre: 'TikTok', valor: 1 },
  { nombre: 'Helado', valor: 5 },
  { nombre: 'Corazón', valor: 10 },
  { nombre: 'León', valor: 100 },
];

/** Crea un simulador que emite eventos normalizados cada `cada` ms. */
export function crearSimulador({ alEvento, azar = Math.random, cada = 900, base = 0 } = {}) {
  const usuarios = [];
  let seq = 0, cerrado = false, temporizador = null;

  const indice = n => {
    const r = Math.floor(Number(azar()) * n);
    return Number.isFinite(r) ? Math.min(n - 1, Math.max(0, r)) : 0;
  };
  const elige = lista => lista[indice(lista.length)];

  function nuevoUsuario() {
    seq++;
    const base = elige(NOMBRES);
    const nombre = `${base}${seq}`.slice(0, 40);
    const u = { id: `sim-${seq}`, nombre, foto: '' };
    usuarios.push(u);
    return u;
  }

  function unUsuario() {
    if (!usuarios.length || (usuarios.length < 40 && azar() < 0.2)) return nuevoUsuario();
    return elige(usuarios);
  }

  function creaEvento(tipo) {
    if (tipo === 'espectadores') {
      // de vez en cuando alguien se va sin avisar, como en TikTok: solo baja el número
      if (usuarios.length > 5 && azar() < 0.5) usuarios.splice(indice(usuarios.length), 1);
      return { tipo, total: usuarios.length + base };
    }
    if (tipo !== 'entra' && tipo !== 'comentario' && tipo !== 'tap' && tipo !== 'regalo') return null;
    const u = unUsuario();
    if (tipo === 'entra') return { tipo, id: u.id, nombre: u.nombre, foto: u.foto };
    if (tipo === 'comentario') {
      return { tipo, id: u.id, nombre: u.nombre, foto: u.foto, texto: elige(FRASES) };
    }
    if (tipo === 'tap') {
      return { tipo, id: u.id, nombre: u.nombre, foto: u.foto, cantidad: 1 + indice(25) };
    }
    const r = elige(REGALOS);
    const cantidad = 1 + indice(3);
    return {
      tipo, id: u.id, nombre: u.nombre, foto: u.foto,
      regalo: r.nombre, diamantes: r.valor * cantidad, cantidad,
    };
  }

  /** Emite un evento del tipo pedido; devuelve el evento o null. */
  function lanza(tipo) {
    if (cerrado) return null;
    const ev = creaEvento(tipo);
    if (!ev) return null;
    if (typeof alEvento === 'function') alEvento(ev);
    return ev;
  }

  function alTic() {
    if (cerrado) return;
    const r = azar();
    let tipo;
    if (r < 0.18) tipo = 'entra';
    else if (r < 0.48) tipo = 'comentario';
    else if (r < 0.78) tipo = 'tap';
    else if (r < 0.92) tipo = 'regalo';
    else tipo = 'espectadores';
    lanza(tipo);
  }

  temporizador = setInterval(alTic, Math.max(1, Number(cada) || 900));

  return {
    lanza,
    cierra() {
      if (cerrado) return;
      cerrado = true;
      if (temporizador !== null) {
        clearInterval(temporizador);
        temporizador = null;
      }
    },
  };
}
