const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const API_TOKEN = process.env.API_TOKEN; // obligatorio en producción
const MAX_OFERTAS = 500;
const CATEGORIAS = ['seguridad', 'sistemas'];

app.disable('x-powered-by');

// CORS: solo lectura pública; la escritura exige token, así que no hace falta abrirla.
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: '1mb' }));

const textoSeguro = (v, max = 300) => String(v ?? '').slice(0, max).trim();
const urlSegura = (v) => {
  try {
    const u = new URL(String(v));
    return ['http:', 'https:'].includes(u.protocol) ? u.href : null;
  } catch { return null; }
};

function autorizado(req) {
  if (!API_TOKEN) return false; // sin token configurado, se rechaza todo (fallo seguro)
  const recibido = Buffer.from((req.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  const esperado = Buffer.from(API_TOKEN);
  return recibido.length === esperado.length && crypto.timingSafeEqual(recibido, esperado);
}

app.post('/actualizar', (req, res) => {
  if (!autorizado(req)) return res.status(401).json({ error: 'No autorizado.' });
  if (!Array.isArray(req.body)) return res.status(400).json({ error: 'El cuerpo debe ser un array de ofertas.' });

  const ofertas = req.body
    .map((o) => ({
      titulo: textoSeguro(o?.titulo),
      empresa: textoSeguro(o?.empresa, 100),
      ubicacion: textoSeguro(o?.ubicacion, 100),
      enlace: urlSegura(o?.enlace),
      fuente: textoSeguro(o?.fuente, 50),
      fecha: textoSeguro(o?.fecha, 40),
      esEspana: o?.esEspana === true,
      categorias: (Array.isArray(o?.categorias) ? o.categorias : []).filter((c) => CATEGORIAS.includes(c))
    }))
    .filter((o) => o.titulo && o.enlace)
    .slice(0, MAX_OFERTAS);

  try {
    // Escritura atómica: nunca queda un data.json a medias si el proceso muere.
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(ofertas, null, 2), 'utf-8');
    fs.renameSync(tmp, DATA_FILE);
    console.log(`[Backend] ${ofertas.length} ofertas guardadas`);
    res.json({ status: 'ok', guardadas: ofertas.length });
  } catch (error) {
    console.error('[Backend] Error al guardar:', error.message);
    res.status(500).json({ error: 'Error interno guardando ofertas.' });
  }
});

app.get('/api/ofertas', (req, res) => {
  try {
    const data = fs.existsSync(DATA_FILE) ? fs.readFileSync(DATA_FILE, 'utf-8') : '[]';
    res.set('Cache-Control', 'public, max-age=300');
    res.json(JSON.parse(data || '[]'));
  } catch {
    res.status(500).json({ error: 'Error leyendo datos.' });
  }
});

app.get('/health', (req, res) => res.send('ok')); // endpoint ligero para pings de keep-alive

// Solo se sirve el frontend; antes express.static(__dirname) exponía backend.js, package.json, etc.
app.get(['/', '/alertas'], (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.listen(PORT, () => {
  console.log(`🚀 Servidor en el puerto ${PORT}`);
  if (!API_TOKEN) console.warn('⚠️ API_TOKEN no definido: /actualizar rechazará todas las peticiones.');
});
