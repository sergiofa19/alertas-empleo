const obtenerRSS = require('./fuentes/rss');
const obtenerTecnoempleo = require('./fuentes/tecnoempleo');
const obtenerHimalayas = require('./fuentes/himalayas');
const { esOfertaRelevante, categorias, depurar } = require('./lib/filtro');

const fs = require('fs');
const path = require('path');

// El resultado se guarda en un fichero; el workflow lo publica en la rama "datos" del repo.
// (Antes se enviaba a Render, cuyo disco gratuito se borra al dormirse o redesplegarse.)
const SALIDA = process.env.OUTPUT_FILE || path.join('out', 'data.json');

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

  if (todas.length === 0) throw new Error('Ninguna fuente devolvió datos: no se actualiza nada.');
  if (ofertas.length === 0) {
    // Mejor conservar las ofertas anteriores que publicar una lista vacía por un fallo puntual.
    console.log('ℹ️ Ninguna oferta relevante: no se genera fichero.');
    return;
  }
  fs.mkdirSync(path.dirname(SALIDA), { recursive: true });
  fs.writeFileSync(SALIDA, JSON.stringify(ofertas, null, 2), 'utf-8');
  console.log(`💾 ${ofertas.length} ofertas guardadas en ${SALIDA}`);
}

main().catch((err) => {
  console.error('❌', err.message);
  process.exit(1); // el workflow de GitHub Actions ahora falla de verdad y avisa
});
