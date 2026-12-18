# Alertas Empleo (SOC / Ciberseguridad / Sistemas)

Recoge ofertas de empleo de ciberseguridad y sistemas e IT (perfil ASIR), las filtra y las muestra en una web con filtros de búsqueda, antigüedad y España.

```
GitHub Actions (cron 08:00 y 15:00 UTC)
   └─ obtenerMultiples.js → fuentes (Get on Board, wwwhatsnew.com, Himalayas) → filtro + deduplicado
          └─ out/data.json ─▶ commit en la rama "datos" ─▶ raw.githubusercontent.com
                                                              └─ index.html (lee data.json)
```

Los datos viven en la rama `datos` del propio repositorio, no en ningún servidor: no se pierden al
dormirse o redesplegarse un servicio.

## Configuración
No hace falta ningún secreto. El workflow usa el `GITHUB_TOKEN` automático (`permissions: contents: write`).

La web (`index.html`) puede servirse desde:
- **GitHub Pages**: Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
- **Render** (`backend.js`), si ya lo tienes desplegado: sirve `index.html` y sigue funcionando.

## Desarrollo
```bash
npm install
npm test                 # tests del filtro y la detección de España
npm run scrape           # genera out/data.json
```

## Notas
- Si ninguna fuente responde, el script falla (el workflow se pone en rojo) y no se toca la rama `datos`.
- Si hay datos pero ninguna oferta relevante, se conservan las ofertas anteriores.
- `backend.js` y su endpoint `/actualizar` quedan como código heredado: ya no se usan para guardar datos.
