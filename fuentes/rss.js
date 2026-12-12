const xml2js = require('xml2js');
const { esEspana } = require('../lib/ubicacion');

const FEEDS_RSS = [
  'https://wwwhatsnew.com/category/empleo/feed/',
  // Feed público documentado por Get on Board (la URL anterior /jobs-rss devolvía HTML, no XML).
  'https://www.getonbrd.com/jobs/feed.xml'
];

const sinHtml = (h) => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

const texto = (v) => {
  if (v == null) return '';
  if (typeof v === 'string') return v.trim();
  if (Array.isArray(v)) return texto(v[0]);
  const attrs = Object.fromEntries(Object.entries(v.$ || {}).map(([k, x]) => [k.toLowerCase(), x]));
  return texto(v._ ?? attrs.href ?? '');
};

// Busca la lista de elementos aunque el feed sea RSS, Atom o un XML propio.
function extraerItems(nodo) {
  const candidatos = [nodo?.rss?.channel?.item, nodo?.feed?.entry, nodo?.rdf?.item];
  for (const c of candidatos) if (c) return Array.isArray(c) ? c : [c];
  const raiz = nodo && typeof nodo === 'object' ? Object.values(nodo)[0] : null;
  const buscar = (n, prof = 0) => {
    if (!n || typeof n !== 'object' || prof > 4) return null;
    for (const v of Object.values(n)) {
      if (Array.isArray(v) && v.length && typeof v[0] === 'object' && v[0].title) return v;
      const r = buscar(v, prof + 1);
      if (r) return r;
    }
    return null;
  };
  return buscar(raiz) || [];
}

async function obtenerRSS() {
  console.log('[RSS] Consultando feeds...');
  const ofertas = [];
  const parser = new xml2js.Parser({ explicitArray: false, strict: false, normalize: true, normalizeTags: true });

  for (const url of FEEDS_RSS) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', Accept: 'application/rss+xml, application/xml, text/xml' },
        signal: AbortSignal.timeout(15000)
      });
      const tipo = response.headers.get('content-type') || '';
      const xmlText = await response.text();

      if (!response.ok) {
        console.log(`[RSS] ${url} → HTTP ${response.status}`);
        continue;
      }
      if (/html/i.test(tipo) || /^\s*<!doctype html|^\s*<html/i.test(xmlText)) {
        console.log(`[RSS] ${url} → devolvió HTML (${tipo}), no un feed. Inicio: ${xmlText.slice(0, 120).replace(/\s+/g, ' ')}`);
        continue;
      }

      const result = await parser.parseStringPromise(xmlText);
      const items = extraerItems(result);
      if (items[0]) console.log(`[RSS] campos del primer elemento: ${Object.keys(items[0]).join(', ')}`);

      let n = 0;
      for (const item of items) {
        const it = Object.fromEntries(Object.entries(item).map(([k, v]) => [k.toLowerCase(), v]));
        const titulo = texto(it.title);
        const enlace = texto(it.link) || texto(it.url) || texto(it.guid);
        if (!titulo || !/^https?:\/\//i.test(enlace)) continue;

        // Ubicación: Get on Board trae city/region/country por separado; otros feeds, location.
        const partes = [texto(it.city), texto(it.region), texto(it.country)].filter(Boolean);
        const lugar = partes.length ? [...new Set(partes)].join(', ') : texto(it.location) || texto(it.countries) || texto(it['g:location']);
        const descripcion = sinHtml(texto(it.description) || texto(it.summary) || texto(it.content)).slice(0, 400);
        const t = Date.parse(texto(it.pubdate) || texto(it.published) || texto(it.updated) || texto(it.date));
        // Ofertas caducadas (campo "expire" de Get on Board): se descartan.
        const caduca = Date.parse(texto(it.expire));
        if (!Number.isNaN(caduca) && caduca < Date.now()) continue;
        // El país puede venir como código ISO ("ES") o por nombre; con "ES" suelto el regex no basta.
        const pais = texto(it.country).trim().toUpperCase();
        // Si el feed trae ubicación estructurada, decide ella; la descripción solo se usa sin ubicación
        // (evita marcar como España una oferta remota cuyo texto menciona una ciudad).
        const enEspana = pais === 'ES' || esEspana(partes.length ? lugar : `${lugar} ${titulo} ${descripcion}`);

        ofertas.push({
          titulo,
          empresa: texto(it.company) || texto(it.author) || 'RSS Feed',
          ubicacion: lugar || 'Remoto / Varios',
          enlace,
          fuente: new URL(url).hostname.replace(/^www\./, ''),
          // Sin fecha real → vacío (antes se ponía "ahora" y todo parecía recién publicado).
          fecha: Number.isNaN(t) ? '' : new Date(t).toISOString(),
          esEspana: enEspana
        });
        n++;
      }
      console.log(`[RSS] ${url} → ${items.length} elementos, ${n} válidos`);
    } catch (err) {
      console.error(`[RSS] Error en ${url}: ${err.message}`);
    }
  }
  return ofertas;
}

module.exports = obtenerRSS;
