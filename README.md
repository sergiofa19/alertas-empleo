# Alertas Empleo · SOC, ciberseguridad y sistemas

[![Cron Alertas Empleo](https://github.com/sergiofa19/alertas-empleo/actions/workflows/cron-alertas.yml/badge.svg)](https://github.com/sergiofa19/alertas-empleo/actions/workflows/cron-alertas.yml)

Recolector automático de ofertas de empleo de **ciberseguridad (SOC)** y **sistemas e IT** (perfil ASIR). Las recoge de varias fuentes, las filtra, quita duplicados y las muestra en una web con filtros por área, antigüedad y España.

**Demo:** https://sergiofa19.github.io/alertas-empleo/

<!-- Añade aquí una captura de la web: ![Captura de Alertas Empleo](captura.jpg) -->

## Cómo funciona

```
GitHub Actions (cron 08:00 y 15:00 UTC)
   └─ obtenerMultiples.js → fuentes (Get on Board, wwwhatsnew.com, Himalayas) → filtro + deduplicado
          └─ out/data.json ─▶ commit en la rama "datos" ─▶ raw.githubusercontent.com
                                                              └─ index.html (lee data.json)
```

1. El workflow instala dependencias con `npm ci`, pasa los tests y lanza el recolector.
2. Las fuentes se consultan en paralelo y una caída no tumba a las demás.
3. Cada oferta se filtra por el título y se clasifica en `seguridad`, `sistemas` o ambas.
4. El resultado se publica en la rama `datos` y la web lo lee desde ahí.

## Decisiones de diseño

- **Los datos viven en una rama del propio repo (`datos`), no en un servidor.** Antes se enviaban a un servicio en Render cuyo disco gratuito se borra al dormirse o redesplegarse. Así no se pierden y no hace falta mantener nada.
- **Filtro por palabra completa, sin tildes ni mayúsculas.** Con coincidencia por subcadena, «soc» encajaba con «social» o «asociado». Los tests cubren esos falsos positivos.
- **Solo fuentes con RSS o API pública.** No hace falta un navegador headless en el workflow. Se descartó el scraper de Tecnoempleo con Puppeteer.
- **Detección de España con prioridad a la ubicación estructurada.** Si el feed trae país o ciudad, decide eso; el texto de la descripción solo se usa cuando no hay ubicación. Así no se marca como España una oferta remota que menciona una ciudad.
- **Ofertas caducadas descartadas** (campo `expire` de Get on Board y `expiryDate` de Himalayas) y **sin fecha inventada**: si una oferta no tiene fecha, se muestra como «fecha no disponible».
- **Fallo seguro.** Si ninguna fuente responde, el script termina con error y el workflow se pone en rojo sin tocar la rama `datos`. Si hay datos pero ninguna oferta relevante, se conservan las anteriores.
- **El frontend usa `textContent`, nunca `innerHTML`,** porque los datos vienen de fuentes externas.

## Desarrollo

Requiere Node.js 18 o superior.

```bash
npm ci
npm test            # tests del filtro, la detección de España y el deduplicado
npm run scrape      # genera out/data.json
```

## Configuración

No hace falta ningún secreto. El workflow usa el `GITHUB_TOKEN` automático con `permissions: contents: write` para publicar en la rama `datos`.

La web (`index.html`) se sirve con GitHub Pages: Settings → Pages → *Deploy from a branch* → `main` / `(root)`.

## Estructura

```
obtenerMultiples.js   orquesta las fuentes y escribe out/data.json
fuentes/              rss.js (Get on Board, wwwhatsnew) y himalayas.js
lib/                  filtro.js (categorías, deduplicado) y ubicacion.js (España)
test/                 tests con node --test
index.html            web con filtros (lee la rama "datos")
backend.js            servidor Express heredado (ver nota)
.github/workflows/    cron-alertas.yml
```

## Nota sobre `backend.js`

`backend.js` y su endpoint `/actualizar` son código heredado de la versión que guardaba los datos en Render. Ya no se usan para guardar datos; se mantienen por si ese servicio sigue desplegado.

## Fuentes y créditos

Ofertas de [Get on Board](https://www.getonbrd.com), [Himalayas](https://himalayas.app) y [wwwhatsnew.com](https://wwwhatsnew.com). Cada oferta enlaza a su origen.

## Licencia

[MIT](LICENSE)
