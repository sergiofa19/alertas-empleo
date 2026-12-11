const obtenerRSS = require('./fuentes/rss');
const obtenerTecnoempleo = require('./fuentes/tecnoempleo');
const obtenerHimalayas = require('./fuentes/himalayas');
const { esOfertaRelevante, categorias, depurar } = require('./lib/filtro');

const URL_BACKEND = process.env.URL_BACKEND || 'https://alertas-empleo.onrender.com/actualizar';
const TOKEN = process.env.API_TOKEN;

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Render (plan gratuito) tarda hasta ~1 min en despertar: reintentamos con timeout generoso.
async function enviar(ofertas, intentos = 4) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const res = await fetch(URL_BACKEND, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {})
        },
        body: JSON.stringify(ofertas),
        signal: AbortSignal.timeout(90_000)
      });
      if (res.ok) return;
      // Errores 4xx (token incorrecto, payload inválido) no se arreglan reintentando.
      if (res.status >= 400 && res.status < 500) throw new Error(`HTTP ${res.status} (no reintentable)`);
      console.error(`Intento ${i}/${intentos}: HTTP ${res.status}`);
    } catch (err) {
      if (/no reintentable/.test(err.message)) throw err;
      console.error(`Intento ${i}/${intentos}: ${err.message}`);
    }
    if (i < intentos) await dormir(10_000 * i);
  }
  throw new Error('No se pudo enviar al backend tras varios intentos');
}

async function main() {
  console.log('🚀 Iniciando recolección de ofertas...');
  // Las fuentes se consultan en paralelo y una caída no tumba a las demás.
  const resultados = await Promise.allSettled([obtenerRSS(), obtenerTecnoempleo(), obtenerHimalayas()]);
  const todas = resultados.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));

  const ofertas = depurar(
    todas.filter(esOfertaRelevante).map((o) => ({ ...o, categorias: categorias(o) }))
  );
  const cuenta = (c) => ofertas.filter((o) => o.categorias.includes(c)).length;
  console.log(`✅ ${todas.length} recogidas → ${ofertas.length} relevantes (seguridad: ${cuenta('seguridad')}, sistemas: ${cuenta('sistemas')})`);

  if (ofertas.length === 0) {
    console.log('ℹ️ Nada que enviar.');
    return;
  }
  await enviar(ofertas);
  console.log('🎉 Ofertas enviadas con éxito.');
}

main().catch((err) => {
  console.error('❌', err.message);
  process.exit(1); // el workflow de GitHub Actions ahora falla de verdad y avisa
});
