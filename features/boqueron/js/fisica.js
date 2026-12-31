// Física del vehículo y del tráfico, sin gráficos: avanza sobre el eje de la vía (s) y se mueve de lado (d).
// a = hacia dónde va respecto a la vía; der = cuánto apunta la trompa aparte de eso (derrape). Positivo es izquierda.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sua = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const G = 9.8, DER_MAX = .82, CAIDA = 2.6;

/** Campos que la física agrega al estado del jugador. */
export const estadoFisico = () => ({ der: 0, derT: 0, derP: 0, manoT: 0, nitro: .35, nitroOn: false, rebufo: 0, caida: 0, caidaV: 0, latV: 0, puntos: 0, combo: 1, comboT: 0, rpm: .2, marcha: 1, cambio: 0, impulso: 0 });

/** Marcha y rpm (0 a 1) de una caja de `n` marchas repartidas hasta vmax, con histéresis para que no cace marchas. */
export function caja(E, vmax, n, dt) {
  const tope = i => vmax * 1.04 * (i / n) ** .82; if (!E.marcha) E.marcha = 1;
  if (E.cambio > 0) E.cambio -= dt; else if (E.v > tope(E.marcha) * .97 && E.marcha < n) { E.marcha++; E.cambio = .13; } else if (E.marcha > 1 && E.v < tope(E.marcha - 1) * .78) { E.marcha--; E.cambio = .08; }
  E.rpm = sua(E.rpm, clamp(.16 + .84 * E.v / tope(E.marcha), .16, 1), 14, dt);
}

export function crearFisica({ via, dist, vuelta, ANCHO }) {
  /** Piloto automático: carril libre, velocidad según la curva que viene. */
  function piloto(E, TR) {
    let ob = -1.7; for (const v of TR) { const ds = dist(v.s, E.s); if (ds > -v.l && ds < 40 + E.v) ob = v.d < 0 ? 1.9 : -1.9; }
    let kM = 0; for (let q = 0; q < 60; q += 10) kM = Math.max(kM, Math.abs(via(E.s + q).k)); const obj = Math.min(25, Math.sqrt(6.2 / (kM + 1e-4)));
    return { gas: E.v < obj, freno: E.v > obj + 1.5, dir: clamp((ob - E.d) * .22 - E.a * 3.2, -1, 1), mano: false, nitro: false };
  }
  /** Un paso. m = { gas, freno, dir (-1..1, + izquierda), mano, nitro }. Llama a avisa(tipo, dato) con lo que pasó. */
  function paso(E, m, veh, TR, dt, avisa = () => { }, auto = false) {
    const w = via(E.s), fis = veh.fis, med = veh.medio, moto = med.ancho < .5;
    if (E.caida > 0) return caido(E, w, moto, TR, dt, avisa);
    let { gas, freno, dir } = m; const mano = !!m.mano && E.v > 1;
    // nitro: gasta la barra en 3,2 s; solo empuja con gas
    if (m.nitro && gas && E.nitro > (E.nitroOn ? 0 : .12)) { if (!E.nitroOn) avisa('nitro'); E.nitroOn = true; E.nitro = Math.max(0, E.nitro - dt / 3.2); } else E.nitroOn = false;
    // rebufo: pegado detrás de otro vehículo el aire frena menos
    let reb = 0; for (const v of TR) { const ds = dist(v.s, E.s) - v.l / 2 - med.largo; if (ds > 1 && ds < 24 && Math.abs(v.d - E.d) < v.w / 2 + .3 && E.v > 11) reb = Math.max(reb, (1 - ds / 24) * (v.l > 6 ? 1 : .65)); } E.rebufo = sua(E.rebufo, reb, 3, dt);
    caja(E, fis.vmax, fis.marchas || 6, dt);
    const vmax = fis.vmax * (E.nitroOn ? 1.17 : 1) * (1 + .05 * E.rebufo), empuje = gas ? fis.acel * (E.nitroOn ? 1.55 : 1) * (1 + .22 * E.rebufo) * (E.cambio > 0 ? .35 : 1) * (1 - Math.min(1.2, E.v / vmax) ** 1.7) : -.9;
    let acc = empuje - (freno ? fis.freno : 0) - (mano ? fis.freno * .42 : 0) - G * w.g * .55 - .0006 * E.v * E.v * (1 - .5 * E.rebufo);
    if (E.impulso > 0) { acc += 5.5; E.impulso -= dt; }
    // derrape: lo abre el freno de mano, o el gas a fondo con la dirección metida; se aguanta con gas y se cierra con contravolante
    const puede = fis.derrape && !auto && E.v > 9, met = Math.abs(E.giro);
    if (puede && !E.derT && ((mano && met > .25) || (gas && met > .93 && E.v > 15 && Math.abs(w.k) * E.v * E.v > fis.agarre * .62 && Math.sign(w.k) === Math.sign(E.giro)))) { E.derT = 1e-3; E.der = Math.sign(E.giro) * .1; avisa('derrapa'); }
    if (E.derT) {
      E.derT += dt; const obj = clamp(E.giro * (mano ? 1.05 : .72) * DER_MAX + (gas ? E.der * .42 : 0), -DER_MAX, DER_MAX); E.der = sua(E.der, obj, dir * E.der < 0 ? 4.6 : !dir ? 4 : gas || mano ? 2.9 : 5, dt);
      const q = Math.abs(E.der); acc -= q * (gas ? 3.1 : 7.5); if (q > .16) { const p = q * E.v * dt * 9; E.derP += p; E.nitro = Math.min(1, E.nitro + dt * q * .3); suma(E, p); }
      if ((!mano && q < .07 && E.derT > .3) || E.v < 6) { if (E.derP > 60) { E.impulso = clamp(E.derP / 900, .15, .7); avisa('derrape', Math.round(E.derP)); } E.derT = 0; E.derP = 0; }
    } else E.der = sua(E.der, 0, 7, dt);
    E.v = Math.max(0, E.v + acc * dt); if (!gas && !freno && E.v < .3) E.v = 0;
    E.giro = sua(E.giro, dir, dir ? fis.giro : fis.giro + 2.5, dt);
    // giro pedido: seguir parte de la curva + lo que pone el jugador, limitado por el agarre (menos agarre lateral si además frena)
    const enDer = E.derT > 0, agarre = fis.agarre * (freno ? .9 : 1) * (enDer ? 1.08 : 1), ayuda = auto ? 1 : enDer ? .8 : .62, lim = Math.min(1.25, agarre / Math.max(E.v, 3));
    const pide = w.k * E.v * ayuda + (enDer ? E.der * clamp(13 / Math.max(E.v, 8), .45, 1.1) : E.giro * (E.v < 1 ? 0 : clamp(9 / Math.max(E.v, 6), .3, 1.1))) - (dir ? 0 : E.a * 1.6), gira = clamp(pide, -lim, lim);
    E.a = clamp(E.a + (gira - w.k * E.v) * dt, -.7, .7); E.s += E.v * Math.cos(E.a) / Math.max(.6, 1 - E.d * w.k) * dt; E.d += (E.v * Math.sin(E.a) + E.latV) * dt; E.latV = sua(E.latV, 0, 6, dt);
    E.inc = sua(E.inc, Math.atan(clamp(gira * E.v, -11, 11) / G) + E.giro * .06, moto ? 7.5 : 9, dt); E.derrapa = Math.abs(pide) > lim + .02 || enDer; E.fre = freno;
    bordes(E, med, moto, dt, avisa); choca(E, veh, TR, dt, avisa, moto);
    if (E.comboT > 0) { E.comboT -= dt; if (E.comboT <= 0) E.combo = 1; } E.sac = Math.max(0, E.sac - dt * 2.4);
  }
  const suma = (E, p) => { E.puntos += p * E.combo; if (E.comboT > 0) E.comboT = Math.max(E.comboT, 1.5); };
  const encadena = E => { E.combo = Math.min(8, E.comboT > 0 ? E.combo + 1 : 2); E.comboT = 4; };
  const rompe = E => { E.combo = 1; E.comboT = 0; E.derT = 0; E.derP = 0; };
  function bordes(E, med, moto, dt, avisa) {
    const B = moto ? ANCHO - .15 : ANCHO - med.ancho + .1; if (Math.abs(E.d) <= B) return;
    const q = Math.sign(E.d), f = Math.abs(Math.sin(E.a)) * E.v; E.d = q * B; if (E.a * q > 0) E.a = f > 2 ? -E.a * .25 : 0;
    E.v -= Math.min(E.v * .5, (f > 1 ? f * .9 : 0) + (E.v > 6 ? 7 * dt : 0));
    if (f > 3) { E.sac = 1; rompe(E); if (moto && f > 9) return tumba(E, avisa); avisa('muro', f); } else E.sac = Math.max(E.sac, .3);
  }
  function choca(E, veh, TR, dt, avisa, moto) {
    const med = veh.medio;
    for (const v of TR) {
      v.golpe -= dt; const ds = dist(v.s, E.s), dd = v.d - E.d, largo = v.l / 2 + med.largo, junto = v.w / 2 + med.ancho;
      if (Math.abs(ds) < largo && Math.abs(dd) < junto) {
        const dif = E.v - v.v;
        if (ds > v.l / 2 - (med.largo + .5) - E.v * dt) { // por detrás: el pesado casi no se entera
          const masa = v.t === 'carro' ? .3 : .06; v.v += Math.max(0, dif) * masa; E.v = Math.min(E.v, v.v * .55); E.s += ds - v.l / 2 - med.largo - .05;
          if (moto && dif > 17) { v.golpe = 1.5; rompe(E); tumba(E, avisa, dif); continue; }
        } else { E.d = v.d - Math.sign(dd || 1) * (junto + .03); E.a = 0; E.latV = -Math.sign(dd || 1) * Math.min(1.6, .5 + Math.abs(dif) * .06); E.v *= .97; }
        if (v.golpe < 0) { v.golpe = 1.5; E.sac = 1; rompe(E); avisa('choque', v); }
      } else if (!v.rozo && E.v - v.v > 7 && Math.abs(ds) < largo * .8 && Math.abs(dd) < junto + .75) { // rozada limpia
        v.rozo = 1; encadena(E); suma(E, 120); E.nitro = Math.min(1, E.nitro + .12); avisa('roce', v);
      } else if (v.rozo && Math.abs(ds) > 40) v.rozo = 0;
    }
  }
  function tumba(E, avisa) { E.caida = CAIDA; E.caidaV = E.v; E.derT = 0; E.nitroOn = false; E.sac = 1; avisa('caida'); }
  function caido(E, w, moto, TR, dt, avisa) { // la moto se arrastra y se detiene; el jugador vuelve al carril donde quedó
    E.caida -= dt; E.v = Math.max(0, E.v - 13 * dt); E.s += E.v * dt; E.d = clamp(E.d + E.v * Math.sin(E.a) * dt * .4, -3.4, 3.4); E.a = sua(E.a, 0, 3, dt); E.giro = 0; E.der = 0; E.inc = sua(E.inc, 0, 3, dt); E.sac = Math.max(0, E.sac - dt * 2.4); E.rpm = sua(E.rpm, .16, 4, dt);
    for (const v of TR) v.golpe -= dt;
    if (E.caida <= 0) { E.caida = 0; E.v = 0; E.a = 0; E.d = -1.8; for (const v of TR) if (Math.abs(dist(v.s, E.s)) < v.l / 2 + 3 && Math.abs(v.d - E.d) < 2.4) E.d = 1.9; avisa('levanta'); }
  }

  /** Tráfico: guarda distancia, baja en las curvas, enciende los stops y adelanta a los lentos si el otro carril está libre. */
  function trafico(TR, dt, jugador = null) {
    for (const v of TR) {
      let q = Math.min(v.v0, Math.sqrt(3.2 / (Math.abs(via(v.s + 12).k) + 1e-4))), lento = null, libre = Math.abs(via(v.s + 25).k) < .012;
      const otro = -v.carril;
      for (const o of TR) {
        if (o === v) continue; const e = dist(o.s, v.s), h = e - (o.l + v.l) / 2;
        if (o.carril === v.carril && h > -2 && h < 14) { q = Math.min(q, o.v * (h < 6 ? .8 : 1)); if (o.v0 < v.v0 - 1.5) lento = o; }
        if (o.carril === otro && e > -(o.l + v.l) / 2 - 22 && e < (o.l + v.l) / 2 + 26) libre = false;
      }
      if (jugador) { const e = dist(jugador.s, v.s); if (e < 6 && e > -14 - Math.max(0, jugador.v - v.v) * 2.6 && Math.sign(jugador.d) === Math.sign(otro)) libre = false; const h = e - v.l / 2 - 1; if (h > -1 && h < 9 && Math.abs(jugador.d - v.d) < 1.6) q = Math.min(q, jugador.v * .9); }
      if (v.t === 'carro' && lento && libre && !(v.esp > 0)) { v.carril = otro; v.esp = 5; } if (v.esp > 0) v.esp -= dt;
      const antes = v.d; v.d += clamp(v.carril - v.d, -1.3 * dt, 1.3 * dt); v.ang = sua(v.ang || 0, v.v > 1 ? Math.atan2((v.d - antes) / dt, v.v) : 0, 4, dt);
      v.frena = q < v.v - .8; v.v = sua(v.v, q, v.frena ? 2.4 : 1.1, dt);
    }
  }
  const avanza = (TR, dt) => { for (const v of TR) v.s = vuelta(v.s + v.v * dt); };
  return { paso, piloto, trafico, avanza };
}
