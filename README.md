# Alertas Empleo (SOC / Ciberseguridad)

Recoge ofertas de empleo de ciberseguridad (SOC, SIEM, DFIR…), las filtra y las publica en una web sencilla.

```
GitHub Actions (cron 08:00 y 15:00 UTC)
   └─ obtenerMultiples.js → fuentes (RSS, Tecnoempleo/Puppeteer) → filtro + deduplicado
          └─ POST /actualizar (token) ─▶ backend.js en Render ─▶ data.json
                                              └─ GET /api/ofertas ─▶ index.html
```

## Configuración
| Dónde | Variable | Para qué |
|---|---|---|
| Render | `API_TOKEN` | Token que autoriza `POST /actualizar` (sin él se rechaza todo) |
| GitHub Secrets | `API_TOKEN` | El mismo valor |
| GitHub Secrets | `URL_BACKEND` | `https://<tu-servicio>.onrender.com/actualizar` |
| GitHub Secrets | `URL_BASE` | `https://<tu-servicio>.onrender.com` (para keep-alive) |

Puppeteer está en `devDependencies`: Render (`NODE_ENV=production`) no descarga Chrome; Actions sí.

## Desarrollo
```bash
npm install
npm test                       # tests del filtro
API_TOKEN=secreto npm start    # servidor en :3000
npm run scrape                 # ejecuta el scraping (necesita URL_BACKEND y API_TOKEN)
```

## Limitaciones conocidas
- El disco de Render gratuito es efímero: `data.json` se pierde al redeployar; el siguiente cron lo regenera.
