// Filtrado de ofertas: coincidencia por PALABRA completa (no por subcadena),
// ignorando mayúsculas y tildes. Antes "soc" coincidía con "social" o "asociado".
const PALABRAS_CLAVE = [
  'soc', 'siem', 'sentinel', 'splunk', 'qradar', 'edr', 'xdr', 'dfir',
  'ciberseguridad', 'cybersecurity', 'ciberseguridad', 'infosec',
  'seguridad informatica', 'seguridad de la informacion',
  'analista de seguridad', 'security analyst', 'incident response',
  'respuesta a incidentes', 'pentest', 'pentester', 'blue team', 'red team', 'threat'
];

const normalizar = (s) =>
  String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const REGEX = new RegExp(
  `(?<![a-z0-9])(?:${PALABRAS_CLAVE.map((k) => escapar(normalizar(k))).join('|')})(?![a-z0-9])`
);

function esOfertaRelevante(oferta) {
  return !!(oferta && oferta.titulo && REGEX.test(normalizar(oferta.titulo)));
}

// Elimina duplicados por enlace y ordena de más reciente a más antigua.
function depurar(ofertas) {
  const vistos = new Map();
  for (const o of ofertas) {
    if (o && o.enlace && !vistos.has(o.enlace)) vistos.set(o.enlace, o);
  }
  const ts = (o) => { const t = Date.parse(o.fecha); return Number.isNaN(t) ? 0 : t; };
  return [...vistos.values()].sort((a, b) => ts(b) - ts(a));
}

module.exports = { esOfertaRelevante, depurar, normalizar };
