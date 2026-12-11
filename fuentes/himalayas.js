const { esEspana } = require('../lib/ubicacion');

// API pública de Himalayas (trabajo remoto), sin clave: https://himalayas.app/api
// Términos: mostrar el enlace de aplicación sin modificar, enlazar a Himalayas como fuente,
// usar las ofertas solo en tu propio sitio y retirar las caducadas (se hace aquí con expiryDate).
const BASE = process.env.HIMALAYAS_BASE || 'https://himalayas.app/jobs/api/search';
const CONSULTAS = [
  'soc analyst', 'cybersecurity', 'security analyst', 'siem',
  'sysadmin', 'system administrator', 'it support', 'helpdesk', 'devops', 'network engineer'
];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const texto = (v) => (typeof v === 'string' ? v : v?.name || v?.country || v?.label || '');

async function obtenerHimalayas() {
  console.log('[Himalayas] Consultando API...');
  const ofertas = [];
  const ahora = Date.now() / 1000;
  let vistosCampos = false;

  for (const q of CONSULTAS) {
    try {
      const url = `${BASE}?${new URLSearchParams({ q, country: 'ES', sort: 'recent' })}`;
      const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'alertas-empleo' }, signal: AbortSignal.timeout(15000) });
      if (res.status === 429) { console.log('[Himalayas] 429: límite alcanzado, paro aquí.'); break; }
      if (!res.ok) { console.log(`[Himalayas] "${q}" → HTTP ${res.status}`); continue; }

      const data = await res.json();
      const jobs = Array.isArray(data) ? data : data.jobs || data.data || [];
      if (!vistosCampos && jobs[0]) { console.log(`[Himalayas] campos: ${Object.keys(jobs[0]).join(', ')}`); vistosCampos = true; }

      let n = 0;
      for (const j of jobs) {
        if (j.expiryDate && j.expiryDate < ahora) continue; // oferta caducada
        const enlace = j.applicationLink;
        if (!j.title || !/^https?:\/\//i.test(enlace || '')) continue;
        const paises = (j.locationRestrictions || []).map(texto).filter(Boolean);
        const permiteEspana = paises.some((p) => p.toUpperCase() === 'ES' || esEspana(p));
        ofertas.push({
          titulo: String(j.title).trim(),
          empresa: j.companyName || 'Himalayas',
          ubicacion: permiteEspana ? 'Remoto (España)' : paises.length ? `Remoto (${paises.slice(0, 3).join(', ')})` : 'Remoto (mundial)',
          enlace,
          fuente: 'Himalayas',
          fecha: j.pubDate ? new Date(j.pubDate * 1000).toISOString() : '',
          esEspana: permiteEspana
        });
        n++;
      }
      console.log(`[Himalayas] "${q}" → ${jobs.length} resultados, ${n} válidos`);
    } catch (err) {
      console.error(`[Himalayas] Error en "${q}": ${err.message}`);
    }
    await dormir(1200); // sin clave los límites son bajos: vamos despacio
  }
  return ofertas;
}

module.exports = obtenerHimalayas;
