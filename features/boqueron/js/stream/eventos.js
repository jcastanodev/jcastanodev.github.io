// Normaliza los mensajes de TikTok LIVE al contrato interno de Boquerón.
// Acepta los campos viejos y nuevos del protocolo. Sin three ni DOM para probarlo con node.

const MAX_NOMBRE = 40;
const MAX_VISTOS = 2000;
// Siguió, compartió, se suscribió o entró con efecto: no da puntos, pero está en el live.
const PRESENCIA = new Set(['WebcastSocialMessage', 'WebcastBarrageMessage', 'WebcastFansEventMessage', 'WebcastSubNotifyMessage']);
const SEGMENTADOR = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter('es', { granularity: 'grapheme' })
  : null;

/** Recorta a 40 caracteres visibles sin partir emojis ni secuencias combinadas. */
function recortaNombre(texto) {
  const limpio = String(texto ?? '').trim();
  if (!limpio) return '';
  if (SEGMENTADOR) {
    let salida = '', n = 0;
    for (const { segment } of SEGMENTADOR.segment(limpio)) {
      if (n >= MAX_NOMBRE) break;
      salida += segment;
      n++;
    }
    return salida;
  }
  return Array.from(limpio).slice(0, MAX_NOMBRE).join('');
}

/** Primera URL https de una imagen, en cualquiera de sus formas conocidas. */
function urlHttpsDe(valor) {
  if (!valor) return '';
  if (typeof valor === 'string') {
    const s = valor.trim();
    return s.startsWith('https://') ? s : '';
  }
  if (typeof valor !== 'object') return '';
  for (const campo of [valor.url, valor.urlList, valor.urls, valor.mUrls]) {
    const lista = Array.isArray(campo) ? campo : (typeof campo === 'string' ? [campo] : []);
    for (const u of lista) {
      if (typeof u !== 'string') continue;
      const s = u.trim();
      if (s.startsWith('https://')) return s;
    }
  }
  for (const campo of [valor.giftPictureUrl, valor.imageUrl]) {
    if (typeof campo !== 'string') continue;
    const s = campo.trim();
    if (s.startsWith('https://')) return s;
  }
  return '';
}

function fotoDe(...imagenes) {
  for (const img of imagenes) {
    const u = urlHttpsDe(img);
    if (u) return u;
  }
  return '';
}

/** Usuario desde el mensaje de TikTok: id sin @, nombre de 1 a 40 y foto https. */
function lee(u, alias) {
  if (!u || typeof u !== 'object') return null;
  const publico = u.uniqueId || u.displayId, numero = [u.userId, u.idStr, u.id].find(x => x && String(x) !== '0');
  if (publico && numero && alias) {
    alias.set(String(numero), String(publico));
    if (alias.size > MAX_VISTOS) alias.delete(alias.keys().next().value);
  }
  // Hay mensajes que solo traen el número: se cambia por el @ para que sea el mismo corredor.
  let id = publico || (alias && alias.get(String(numero))) || numero;
  if (id == null) return null;
  id = String(id).trim().replace(/^@+/, '');
  if (!id || id === '0') return null;
  let nombre = recortaNombre(u.nickname || u.uniqueId || u.displayId || String(id));
  if (!nombre) nombre = recortaNombre(id);
  if (!nombre) return null;
  const foto = fotoDe(
    u.profilePicture, u.profilePictureMedium, u.profilePictureLarge,
    u.avatarMedium, u.avatarThumb, u.avatarLarge, u.avatarJpg,
  );
  return { id, nombre, foto };
}

/** El usuario va en `user`; si falta, en el texto que TikTok arma para mostrar ("Fulano dio me gusta"). */
function buscaUsuario(data, alias) {
  const directo = lee(data && data.user, alias);
  if (directo) return directo;
  const texto = data && data.common && data.common.displayText, piezas = texto && (texto.pieces || texto.piecesList);
  if (Array.isArray(piezas)) for (const p of piezas) { const u = lee(p && p.userValue && p.userValue.user, alias); if (u) return u; }
  return null;
}

/** Crea un normalizador con su propia memoria de duplicados (últimos 2000). */
export function crearNormalizador() {
  const vistos = new Set(), alias = new Map();
  const userOf = data => buscaUsuario(data, alias);

  function esDuplicado(data) {
    const c = data.common;
    if (!c || typeof c !== 'object') return false;
    const bruto = c.msgId || c.messageId;
    if (bruto == null) return false;
    const id = String(bruto);
    if (!id || id === '0') return false;
    if (vistos.has(id)) return true;
    vistos.add(id);
    if (vistos.size > MAX_VISTOS) vistos.delete(vistos.values().next().value);
    return false;
  }

  return (tipo, data) => {
    if (typeof tipo !== 'string' || !data || typeof data !== 'object') return null;
    if (esDuplicado(data)) return null;

    if (tipo === 'WebcastMemberMessage') {
      const u = userOf(data);
      // Este mensaje también avisa salidas: 2 salió, 7 lo sacaron.
      const sale = [2, 7].includes(Number(data.action ?? data.actionId)) || /_(LEAVE|KICKOUT)$/.test(data.action);
      return u ? { tipo: sale ? 'sale' : 'entra', ...u } : null;
    }

    if (tipo === 'WebcastEmoteChatMessage') { // comentario que es solo un sticker
      const u = userOf(data);
      return u ? { tipo: 'comentario', ...u, texto: '' } : null;
    }

    if (PRESENCIA.has(tipo)) {
      const u = userOf(data);
      return u ? { tipo: 'entra', ...u } : null;
    }

    if (tipo === 'WebcastChatMessage') {
      const u = userOf(data);
      if (!u) return null;
      const texto = String(data.comment || data.content || '');
      const emotes = Array.isArray(data.emotes) ? data.emotes : [];
      if (!texto && !emotes.length) return null;
      return { tipo: 'comentario', ...u, texto };
    }

    if (tipo === 'WebcastLikeMessage') {
      const u = userOf(data);
      if (!u) return null;
      const n = Number(data.likeCount || data.count);
      const cantidad = Number.isFinite(n) && n > 0 ? Math.max(1, Math.round(n)) : 1;
      return { tipo: 'tap', ...u, cantidad };
    }

    if (tipo === 'WebcastGiftMessage') {
      const u = userOf(data);
      if (!u) return null;
      const d = data.giftDetails || data.gift || {};
      const clase = d.giftType ?? d.type;
      // Racha (tipo 1): mientras dura solo entra a la sala; cuenta al llegar repeatEnd.
      if (Number(clase) === 1 && !data.repeatEnd) return { tipo: 'entra', ...u };
      const valor = Number(d.diamondCount);
      const porUnidad = Number.isFinite(valor) && valor > 0 ? Math.max(1, Math.round(valor)) : 1;
      const n = Number(data.repeatCount || data.comboCount || data.count);
      const cantidad = Number.isFinite(n) && n > 0 ? Math.max(1, Math.round(n)) : 1;
      const regalo = String(d.giftName || d.name || 'Regalo').trim() || 'Regalo';
      return { tipo: 'regalo', ...u, regalo, diamantes: porUnidad * cantidad, cantidad };
    }

    if (tipo === 'WebcastRoomUserSeqMessage') {
      // totalUser es el acumulado del live; solo total o viewerCount son los de ahora.
      const bruto = data.total ?? data.viewerCount;
      if (bruto == null) return null;
      const n = Number(bruto);
      if (!Number.isFinite(n) || n < 0) return null;
      // TikTok no anuncia a todos los que entran; aquí repite a los más activos que siguen en el live.
      const presentes = [data.ranks, data.ranksList, data.topViewers].find(l => Array.isArray(l) && l.length)?.map(userOf).filter(Boolean);
      return { tipo: 'espectadores', total: Math.round(n), ...(presentes?.length ? { presentes } : {}) };
    }

    return null;
  };
}
