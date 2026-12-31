// Pruebas del normalizador de eventos de TikTok LIVE (sin dependencias).
import assert from 'node:assert/strict';
import { crearNormalizador } from '../js/stream/eventos.js';

let pasos = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pasos++; };
const igual = (a, b, msg) => { assert.deepEqual(a, b, msg); pasos++; };

const FOTO = 'https://cdn.ejemplo.com/foto.jpg';
const FOTO2 = 'https://cdn.ejemplo.com/otra.jpg';

// 1. Formato viejo (v1) de cada tipo.
{
  const n = crearNormalizador();
  const viejo = {
    uniqueId: 'ana', userId: '101', nickname: 'Ana',
    profilePicture: { urls: [FOTO] },
  };
  igual(n('WebcastMemberMessage', { common: { msgId: 'v-m1' }, user: viejo }),
    { tipo: 'entra', id: 'ana', nombre: 'Ana', foto: FOTO }, 'member viejo');
  igual(n('WebcastChatMessage', { common: { msgId: 'v-c1' }, user: viejo, comment: 'hola' }),
    { tipo: 'comentario', id: 'ana', nombre: 'Ana', foto: FOTO, texto: 'hola' }, 'chat viejo');
  igual(n('WebcastLikeMessage', { common: { msgId: 'v-l1' }, user: viejo, likeCount: 5 }),
    { tipo: 'tap', id: 'ana', nombre: 'Ana', foto: FOTO, cantidad: 5 }, 'like viejo');
  igual(n('WebcastGiftMessage', {
    common: { msgId: 'v-g1' }, user: viejo, repeatEnd: 1, repeatCount: 3,
    giftDetails: { giftName: 'Rosa', giftType: 0, diamondCount: 5, giftImage: { giftPictureUrl: 'https://cdn.ejemplo.com/rosa.png' } },
  }), { tipo: 'regalo', id: 'ana', nombre: 'Ana', foto: FOTO, regalo: 'Rosa', diamantes: 15, cantidad: 3 }, 'gift viejo');
  igual(n('WebcastRoomUserSeqMessage', { common: { msgId: 'v-r1' }, viewerCount: 42 }),
    { tipo: 'espectadores', total: 42 }, 'room user viejo');
}

// 2. Formato nuevo (v2) de cada tipo.
{
  const n = crearNormalizador();
  const nuevo = {
    id: '202', uniqueId: 'beto', nickname: 'Beto',
    profilePicture: { url: [FOTO2], urlList: [FOTO2] },
  };
  igual(n('WebcastMemberMessage', { common: { messageId: 'n-m1' }, user: nuevo }),
    { tipo: 'entra', id: 'beto', nombre: 'Beto', foto: FOTO2 }, 'member nuevo');
  igual(n('WebcastChatMessage', { common: { messageId: 'n-c1' }, user: nuevo, content: 'buenas' }),
    { tipo: 'comentario', id: 'beto', nombre: 'Beto', foto: FOTO2, texto: 'buenas' }, 'chat nuevo');
  igual(n('WebcastLikeMessage', { common: { messageId: 'n-l1' }, user: nuevo, count: 7 }),
    { tipo: 'tap', id: 'beto', nombre: 'Beto', foto: FOTO2, cantidad: 7 }, 'like nuevo');
  igual(n('WebcastGiftMessage', {
    common: { messageId: 'n-g1' }, user: nuevo, repeatEnd: 1, comboCount: 2,
    gift: { giftName: 'León', giftType: 0, diamondCount: 100, giftImage: { url: ['https://cdn.ejemplo.com/leon.png'] } },
  }), { tipo: 'regalo', id: 'beto', nombre: 'Beto', foto: FOTO2, regalo: 'León', diamantes: 200, cantidad: 2 }, 'gift nuevo');
  igual(n('WebcastRoomUserSeqMessage', { common: { messageId: 'n-r1' }, total: 57 }),
    { tipo: 'espectadores', total: 57 }, 'room user nuevo total');
  // totalUser es el acumulado del live, no los espectadores actuales.
  ok(n('WebcastRoomUserSeqMessage', { common: { messageId: 'n-r2' }, totalUser: 61 }) === null, 'room user ignora totalUser');
  ok(n('WebcastRoomUserSeqMessage', { common: { messageId: 'n-r3' } }) === null, 'room user sin total ni viewerCount');
  ok(n('WebcastRoomUserSeqMessage', { common: { messageId: 'n-r4' }, total: null, viewerCount: null }) === null, 'room user con totales nulos');
  // displayId/idStr como identificadores.
  const conDisplay = { displayId: 'carla', nickname: 'Carla' };
  igual(n('WebcastMemberMessage', { common: { msgId: 'n-m2' }, user: conDisplay }),
    { tipo: 'entra', id: 'carla', nombre: 'Carla', foto: '' }, 'member displayId');
  const conIdStr = { idStr: '303', nickname: 'Dani' };
  igual(n('WebcastMemberMessage', { common: { msgId: 'n-m3' }, user: conIdStr }),
    { tipo: 'entra', id: '303', nombre: 'Dani', foto: '' }, 'member idStr');
}

// 3. Regalo en racha (tipo 1): antes de repeatEnd devuelve entra; al cerrar, regalo.
{
  const n = crearNormalizador();
  const user = { uniqueId: 'racha', nickname: 'Racha' };
  igual(n('WebcastGiftMessage', {
    common: { msgId: 'r1' }, user, repeatCount: 1,
    giftDetails: { giftName: 'Rosa', giftType: 1, diamondCount: 5 },
  }), { tipo: 'entra', id: 'racha', nombre: 'Racha', foto: '' }, 'racha sin repeatEnd es entra');
  igual(n('WebcastGiftMessage', {
    common: { msgId: 'r2' }, user, repeatCount: 2,
    giftDetails: { giftName: 'Rosa', giftType: 1, diamondCount: 5 },
  }), { tipo: 'entra', id: 'racha', nombre: 'Racha', foto: '' }, 'segundo aviso de racha sigue siendo entra');
  igual(n('WebcastGiftMessage', {
    common: { msgId: 'r3' }, user, repeatCount: 4, repeatEnd: 1,
    giftDetails: { giftName: 'Rosa', giftType: 1, diamondCount: 5 },
  }), { tipo: 'regalo', id: 'racha', nombre: 'Racha', foto: '', regalo: 'Rosa', diamantes: 20, cantidad: 4 }, 'racha cerrada cuenta regalo');
  // También formato nuevo con gift.type = 1.
  igual(n('WebcastGiftMessage', {
    common: { msgId: 'r4' }, user, comboCount: 3,
    gift: { name: 'Fuego', type: 1, diamondCount: 2 },
  }), { tipo: 'entra', id: 'racha', nombre: 'Racha', foto: '' }, 'racha nueva sin repeatEnd');
  igual(n('WebcastGiftMessage', {
    common: { msgId: 'r5' }, user, comboCount: 3, repeatEnd: 1,
    gift: { name: 'Fuego', type: 1, diamondCount: 2 },
  }), { tipo: 'regalo', id: 'racha', nombre: 'Racha', foto: '', regalo: 'Fuego', diamantes: 6, cantidad: 3 }, 'racha nueva cerrada');
  // Un regalo normal (tipo 0) cuenta de una vez aunque no tenga repeatEnd.
  igual(n('WebcastGiftMessage', {
    common: { msgId: 'r6' }, user,
    gift: { giftName: 'Estrella', giftType: 0, diamondCount: 1 },
  }), { tipo: 'regalo', id: 'racha', nombre: 'Racha', foto: '', regalo: 'Estrella', diamantes: 1, cantidad: 1 }, 'regalo normal sin repeatEnd');
}

// 4. Duplicados por msgId/messageId, con memoria de 2000.
{
  const n = crearNormalizador();
  const user = { uniqueId: 'dup', nickname: 'Dup' };
  const chat = { common: { msgId: 'd1' }, user, comment: 'uno' };
  ok(n('WebcastChatMessage', chat) !== null, 'primer mensaje');
  ok(n('WebcastChatMessage', chat) === null, 'mismo msgId ignorado');
  ok(n('WebcastMemberMessage', { common: { msgId: 'd1' }, user }) === null, 'mismo msgId entre tipos');
  ok(n('WebcastChatMessage', { common: { messageId: 'd1' }, user, comment: 'otro' }) === null, 'messageId comparte memoria');
  ok(n('WebcastChatMessage', { common: { msgId: 'd2' }, user, comment: 'dos' }) !== null, 'otro id sí pasa');
  ok(n('WebcastChatMessage', { common: { msgId: '0' }, user, comment: 'x' }) !== null &&
     n('WebcastChatMessage', { common: { msgId: '0' }, user, comment: 'x' }) !== null, 'msgId 0 no deduplica');
  ok(n('WebcastChatMessage', { user, comment: 'sin id' }) !== null &&
     n('WebcastChatMessage', { user, comment: 'sin id' }) !== null, 'sin msgId no deduplica');
  // Otro normalizador tiene su propia memoria.
  ok(crearNormalizador()('WebcastChatMessage', chat) !== null, 'memoria independiente');
  // Tope de 2000: al entrar el 2001 se olvida el más viejo.
  const m = crearNormalizador();
  for (let i = 0; i < 2000; i++) ok(m('WebcastMemberMessage', { common: { msgId: `x${i}` }, user }) !== null, `alta ${i}`);
  ok(m('WebcastMemberMessage', { common: { msgId: 'x0' }, user }) === null, 'x0 aún recordado en 2000');
  ok(m('WebcastMemberMessage', { common: { msgId: 'x1999' }, user }) === null, 'x1999 recordado');
  ok(m('WebcastMemberMessage', { common: { msgId: 'x2000' }, user }) !== null, 'entra x2000');
  ok(m('WebcastMemberMessage', { common: { msgId: 'x1' }, user }) === null, 'x1 sigue recordado');
  ok(m('WebcastMemberMessage', { common: { msgId: 'x0' }, user }) !== null, 'x0 olvidado tras 2001');
}

// 5. Usuario sin id (o con id 0): no produce evento de usuario.
{
  const n = crearNormalizador();
  ok(n('WebcastMemberMessage', { common: { msgId: 's1' }, user: {} }) === null, 'member sin id');
  ok(n('WebcastMemberMessage', { common: { msgId: 's2' }, user: { id: '0', nickname: 'Cero' } }) === null, 'member id 0');
  ok(n('WebcastChatMessage', { common: { msgId: 's3' }, user: { nickname: 'Sin id' }, comment: 'hola' }) === null, 'chat sin id');
  ok(n('WebcastLikeMessage', { common: { msgId: 's4' }, user: { id: '0' }, likeCount: 3 }) === null, 'like id 0');
  ok(n('WebcastGiftMessage', { common: { msgId: 's5' }, user: {}, repeatEnd: 1, gift: { diamondCount: 3 } }) === null, 'gift sin id');
  ok(n('WebcastMemberMessage', { common: { msgId: 's6' }, user: { uniqueId: '@', nickname: 'Nada' } }) === null, 'solo arroba');
  // Espectadores no necesita usuario.
  ok(n('WebcastRoomUserSeqMessage', { common: { msgId: 's7' }, viewerCount: 3 }) !== null, 'espectadores sin usuario');
  // El id normalizado no lleva @.
  const ev = n('WebcastMemberMessage', { common: { msgId: 's8' }, user: { uniqueId: '@juan', nickname: 'Juan' } });
  ok(ev && ev.id === 'juan', 'quita @ del id');
}

// 6. Nombres: recorte a 40 sin partir emojis, vacío, HTML.
{
  const n = crearNormalizador();
  let k = 0;
  const nombreDe = nombre => n('WebcastMemberMessage', {
    common: { msgId: `nom${k++}` }, user: { uniqueId: 'persona', nickname: nombre },
  }).nombre;

  const largo = 'a'.repeat(200);
  ok(nombreDe(largo) === 'a'.repeat(40), '200 caracteres se recortan a 40');

  const emojis = '😀'.repeat(120);
  const rEmojis = nombreDe(emojis);
  ok(rEmojis === '😀'.repeat(40), 'emojis no se parten');
  ok(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(rEmojis), 'sin surrogados sueltos');

  const familia = '👨‍👩‍👧‍👦';
  const rFamilia = nombreDe('a'.repeat(39) + familia + 'zzz');
  ok(rFamilia === 'a'.repeat(39) + familia, 'no parte una secuencia ZWJ');

  const html = '<b>Ana</b><img src=x onerror=alert(1)>';
  ok(nombreDe(html) === html.slice(0, 40), 'HTML queda como texto tal cual (sin recortar de más)');

  // Foto v3: avatarMedium, luego avatarThumb, luego avatarLarge (ImageModel con urlList).
  let kf = 0;
  const fotoUsuario = user => crearNormalizador()('WebcastMemberMessage', {
    common: { msgId: `v3-${kf++}` }, user: { uniqueId: 'v3', nickname: 'V3', ...user },
  }).foto;
  const thumb = { urlList: ['https://cdn.ejemplo.com/thumb.jpg'] };
  const medium = { urlList: ['https://cdn.ejemplo.com/medium.jpg'] };
  const large = { urlList: ['https://cdn.ejemplo.com/large.jpg'] };
  ok(fotoUsuario({ avatarThumb: thumb, avatarMedium: medium, avatarLarge: large }) === 'https://cdn.ejemplo.com/medium.jpg', 'v3 prefiere mediano');
  ok(fotoUsuario({ avatarThumb: thumb, avatarLarge: large }) === 'https://cdn.ejemplo.com/thumb.jpg', 'v3 luego pequeño');
  ok(fotoUsuario({ avatarLarge: large }) === 'https://cdn.ejemplo.com/large.jpg', 'v3 luego grande');
  ok(fotoUsuario({ avatarMedium: { urlList: ['http://inseguro.com/a.jpg', 'https://cdn.ejemplo.com/ok.jpg'] } }) === 'https://cdn.ejemplo.com/ok.jpg', 'v3 busca https en urlList');
  ok(fotoUsuario({ avatarMedium: { urlList: [] }, avatarThumb: thumb }) === 'https://cdn.ejemplo.com/thumb.jpg', 'v3 mediano vacío cae a pequeño');

  // Nombre vacío o solo espacios: cae al id y nunca es vacío.
  const vacio = n('WebcastMemberMessage', { common: { msgId: 'nv1' }, user: { uniqueId: 'sinnombre', nickname: '' } });
  ok(vacio && vacio.nombre === 'sinnombre', 'nombre vacío usa el id');
  const espacios = n('WebcastMemberMessage', { common: { msgId: 'nv2' }, user: { uniqueId: 'espacios', nickname: '   ' } });
  ok(espacios && espacios.nombre === 'espacios', 'nombre en blanco usa el id');
  ok(nombreDe('  Ana  ') === 'Ana', 'recorta espacios de los extremos');
}

// 7. Fotos: solo https; se aceptan varias formas de campo.
{
  let k = 0;
  const fotoDe = perfil => crearNormalizador()('WebcastMemberMessage', {
    common: { msgId: `f${k++}` }, user: { uniqueId: 'foto', nickname: 'Foto', profilePicture: perfil },
  }).foto;
  ok(fotoDe({ urls: ['https://cdn.ejemplo.com/a.jpg'] }) === 'https://cdn.ejemplo.com/a.jpg', 'urls v1');
  ok(fotoDe({ mUrls: ['https://cdn.ejemplo.com/m.jpg'] }) === 'https://cdn.ejemplo.com/m.jpg', 'mUrls v1');
  ok(fotoDe({ url: ['https://cdn.ejemplo.com/b.jpg'] }) === 'https://cdn.ejemplo.com/b.jpg', 'url v2');
  ok(fotoDe({ urlList: ['https://cdn.ejemplo.com/c.jpg'] }) === 'https://cdn.ejemplo.com/c.jpg', 'urlList');
  ok(fotoDe({ url: ['http://inseguro.ejemplo.com/a.jpg'] }) === '', 'http se descarta');
  ok(fotoDe({ url: ['javascript:alert(1)'] }) === '', 'javascript se descarta');
  ok(fotoDe(null) === '', 'sin foto queda vacía');
  ok(fotoDe({}) === '', 'objeto vacío queda vacío');
}

// 8. Tipos desconocidos y datos inválidos no rompen.
{
  const n = crearNormalizador();
  ok(n('WebcastPollMessage', { common: { msgId: 'u1' }, user: { uniqueId: 'x', nickname: 'X' } }) === null, 'tipo desconocido');
  ok(n('WebcastMemberMessage', null) === null, 'data null');
  ok(n('WebcastMemberMessage', {}) === null, 'sin usuario');
  ok(n('WebcastRoomUserSeqMessage', {}) === null, 'espectadores sin total');
  ok(n('WebcastGiftMessage', { common: { msgId: 'u2' }, user: { uniqueId: 'x', nickname: 'X' }, repeatEnd: 1 }) !== null, 'regalo sin detalles usa valores por defecto');
  const reg = n('WebcastGiftMessage', { common: { msgId: 'u3' }, user: { uniqueId: 'x', nickname: 'X' }, repeatEnd: 1 });
  ok(reg && reg.regalo === 'Regalo' && reg.diamantes === 1 && reg.cantidad === 1, 'valores por defecto del regalo');
}

// Salidas, stickers y otras señales de presencia.
{
  const n = crearNormalizador(), user = { uniqueId: 'k', nickname: 'Kati' }, u = { id: 'k', nombre: 'Kati', foto: '' };
  for (const action of [2, 7, 'MEMBER_MESSAGE_ACTION_LEAVE']) igual(n('WebcastMemberMessage', { user, action }), { tipo: 'sale', ...u }, `salida ${action}`);
  for (const action of [1, 'JOINED', undefined]) igual(n('WebcastMemberMessage', { user, action }), { tipo: 'entra', ...u }, `entrada ${action}`);
  igual(n('WebcastEmoteChatMessage', { user, emoteList: [{}] }), { tipo: 'comentario', ...u, texto: '' }, 'sticker');
  igual(n('WebcastBarrageMessage', { user }), { tipo: 'entra', ...u }, 'entrada con efecto');
  ok(n('WebcastBarrageMessage', {}) === null, 'efecto sin usuario');
}

// Taps sin el usuario completo: solo con el número, o con el usuario en el texto para mostrar.
{
  const n = crearNormalizador(), juan = { id: '77', displayId: 'juan', nickname: 'Juan' };
  n('WebcastChatMessage', { user: juan, content: 'hola' });
  igual(n('WebcastLikeMessage', { user: { id: '77', nickname: 'Juan' }, count: 5 }), { tipo: 'tap', id: 'juan', nombre: 'Juan', foto: '', cantidad: 5 }, 'el número lleva al mismo corredor');
  for (const campo of ['pieces', 'piecesList']) for (const user of [undefined, { id: '0' }]) {
    igual(n('WebcastLikeMessage', { user, count: 2, common: { displayText: { [campo]: [{ stringValue: 'x' }, { userValue: { user: juan } }] } } }), { tipo: 'tap', id: 'juan', nombre: 'Juan', foto: '', cantidad: 2 }, 'usuario en el texto');
  }
}

// 9. Presencia: seguir o compartir mete a la persona, y la lista de espectadores trae a los presentes.
{
  const n = crearNormalizador();
  igual(n('WebcastSocialMessage', { user: { uniqueId: 's', nickname: 'Sara' } }), { tipo: 'entra', id: 's', nombre: 'Sara', foto: '' }, 'seguir cuenta como entrar');
  for (const campo of ['ranks', 'ranksList', 'topViewers']) {
    const r = n('WebcastRoomUserSeqMessage', { total: '3', [campo]: [{ user: { uniqueId: 'p', nickname: 'Pau' } }, { user: undefined }, null] });
    igual(r, { tipo: 'espectadores', total: 3, presentes: [{ id: 'p', nombre: 'Pau', foto: '' }] }, campo);
  }
}

console.log(`eventos.mjs: ${pasos} comprobaciones OK`);
