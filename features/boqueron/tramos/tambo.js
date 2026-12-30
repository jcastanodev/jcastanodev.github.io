// Retorno de El Tambo: del punto 3300 al 4200. Ver el formato en ../README.md
export default {
  id: 'tambo', nombre: 'Retorno de El Tambo', inicio: 3722, desde: 3300, hasta: 4200,
  estado: 'pendiente de capturas',
  senales: [{ s: 3666, lado: -1, ancho: 5.4, alto: 2.4, texto: ['Retorno', 'El Tambo'] }],     // textos y posiciones provisionales
  lamparas: [{ desde: 3736, hasta: 3996, cada: 29, lado: -1 }],    // de prueba
  casas: []
};
