// Filtrado de ofertas: coincidencia por PALABRA completa (no por subcadena),
// ignorando mayúsculas y tildes. Antes "soc" coincidía con "social" o "asociado".
// Perfiles de búsqueda. Cada oferta puede encajar en uno o en ambos.
const PERFILES = {
  seguridad: [
    'soc', 'siem', 'sentinel', 'splunk', 'qradar', 'edr', 'xdr', 'dfir',
    'ciberseguridad', 'cybersecurity', 'infosec',
    'seguridad informatica', 'seguridad de la informacion',
    'analista de seguridad', 'security analyst', 'incident response',
    'respuesta a incidentes', 'pentest', 'pentester', 'blue team', 'red team', 'threat'
  ],
  // Salidas habituales de ASIR (Administración de Sistemas Informáticos en Red).
  sistemas: [
    'administrador de sistemas', 'administradora de sistemas', 'tecnico de sistemas', 'tecnica de sistemas',
    'sysadmin', 'system administrator', 'systems administrator', 'system engineer', 'systems engineer',
    'soporte it', 'soporte tecnico', 'soporte informatico', 'it support', 'technical support',
    'helpdesk', 'help desk', 'service desk', 'servicedesk', 'tecnico informatico', 'microinformatica',
    'tecnico de redes', 'administrador de redes', 'network administrator', 'network engineer', 'ingeniero de redes',
    'linux', 'windows server', 'active directory', 'vmware', 'virtualizacion', 'devops', 'sre',
    'infraestructura', 'infrastructure', 'cloud engineer', 'cpd', 'data center', 'monitorizacion'
  ]
};

const normalizar = (s) =>
  String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const REGEX = Object.fromEntries(
  Object.entries(PERFILES).map(([perfil, palabras]) => [
    perfil,
    new RegExp(`(?<![a-z0-9])(?:${palabras.map((k) => escapar(normalizar(k))).join('|')})(?![a-z0-9])`)
  ])
);

// Devuelve los perfiles a los que encaja la oferta, p. ej. ['seguridad'] o ['sistemas'].
function categorias(oferta) {
  if (!oferta || !oferta.titulo) return [];
  const t = normalizar(oferta.titulo);
  return Object.keys(REGEX).filter((perfil) => REGEX[perfil].test(t));
}

function esOfertaRelevante(oferta) {
  return categorias(oferta).length > 0;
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

module.exports = { esOfertaRelevante, categorias, depurar, normalizar };
