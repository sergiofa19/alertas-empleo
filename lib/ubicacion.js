// Heurística para saber si una oferta es de España a partir de texto libre
// (ubicación + título + inicio de la descripción). No es perfecta: prioriza evitar
// ofertas de LatAm, que son mayoría en algunas fuentes (p. ej. Get on Board).
const { normalizar } = require('./filtro');

const TERMINOS = [
  'espana', 'spain', 'espanya', 'madrid', 'barcelona', 'valencia', 'sevilla', 'bilbao', 'malaga',
  'zaragoza', 'murcia', 'alicante', 'granada', 'valladolid', 'vigo', 'coruna', 'gijon', 'oviedo',
  'pamplona', 'vitoria', 'san sebastian', 'donostia', 'santander', 'tenerife', 'las palmas',
  'mallorca', 'palma de mallorca', 'ibiza', 'canarias', 'andalucia', 'cataluna', 'galicia',
  'asturias', 'navarra', 'cantabria', 'aragon', 'extremadura', 'castilla', 'euskadi', 'pais vasco'
];

const REGEX = new RegExp(`(?<![a-z0-9])(?:${TERMINOS.join('|')})(?![a-z0-9])`);

function esEspana(texto) {
  return REGEX.test(normalizar(texto));
}

module.exports = { esEspana };
