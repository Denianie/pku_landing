# Despliegue

Salida estática en `dist/` (HTML prerenderizado + assets con hash + `sw.js`). No hay variables
secretas. **No se ha publicado nada**: el despliegue requiere tu autorización y tu cuenta.

## Build

```bash
npm ci
SITE_URL=https://tu-dominio.example npm run build   # SITE_URL es opcional
npm run preview                                    # verificación local en :4173
```

`SITE_URL` añade `<link rel="canonical">`, `og:url`, `og:image` absoluto, `sitemap.xml` y la línea
`Sitemap:` de `robots.txt`. Sin él, se omiten (no se inventa un dominio).

## Cloudflare Pages

- Build command `npm run build` · Output `dist` · Variable `NODE_VERSION=24` (y `SITE_URL`).
- `public/_headers` aplica CSP, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`,
  `X-Frame-Options`, COOP y caché `immutable` para `/assets/*`. Sin `404.html` → fallback SPA.

## Netlify

`netlify.toml` (build, Node 24, fallback SPA) + el mismo `public/_headers`.

## Vercel

`vercel.json` (build, output, cabeceras equivalentes, caché, rewrite SPA).

## Caché y actualización

- `/assets/*`: 1 año `immutable` (nombres con hash). `index.html` y `sw.js`: `no-cache`.
- El service worker usa una caché `unite-spin-<buildId>`; cada build nueva invalida la anterior
  (los datos competitivos viajan dentro del JS versionado: nunca se muestran datos antiguos como actuales).
- Desactivar el SW para depurar: `?no-sw`.

## Datos diarios

`npm run update:daily` refresca los datos (Liquipedia incremental, unite-db, semana nueva de UNITE
API si existe), reconstruye el modelo competitivo y valida (catálogo + tests unitarios); si algo
falla sale con error y no deja nada a medias que publicar. No publica ni despliega por sí mismo.

Opciones para ejecutarlo cada día:

1. **Tarea programada local (activa desde el 26 nov 2026)** — tarea de Windows
   «UNITE Spin - actualizacion diaria», todos los días a las **08:00** (hora local) con el usuario
   del equipo (solo con la sesión iniciada; si el PC estaba apagado, se ejecuta al volver a
   encenderlo, y solo con red). Ejecuta `scripts/daily-update.cmd`: `npm run update:daily` y, si
   pasa, `npm run build`. Registro: `logs/daily-update.log` (fuera de git) y una línea por
   ejecución en `docs/reports/data-updates.md`. No publica nada.
   - Ejecutar ahora: `Start-ScheduledTask -TaskName 'UNITE Spin - actualizacion diaria'`
   - Cambiar la hora: `Set-ScheduledTask -TaskName 'UNITE Spin - actualizacion diaria' -Trigger (New-ScheduledTaskTrigger -Daily -At '07:30')`
   - Quitarla: `Unregister-ScheduledTask -TaskName 'UNITE Spin - actualizacion diaria'`
2. **GitHub Actions** (solo manual) — `.github/workflows/daily-data.yml`: el repositorio ya está en GitHub, pero la programación (06:30 UTC) está comentada. Para usarla, descomenta `schedule` y elimina la tarea local. Cuando
   corre hace commit de `src/data` y `docs/reports` si cambian. Si Cloudflare Pages / Vercel / Netlify están conectados a esa
   rama, **cada commit diario se publica automáticamente**. Chrome viene preinstalado en
   `ubuntu-latest` (lo usa la lectura de UNITE API). Si lo activas, desactiva la tarea local
   para no duplicar el trabajo.

Uso respetuoso de las fuentes: Liquipedia ≤ 1 petición / 2,5 s con caché incremental (solo
páginas editadas), unite-db una petición, UNITE API una carga de página al día.

## Comprobaciones antes de publicar

1. `npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e`
2. Revisar nombre/dominio por la marca «Pokémon UNITE» (ver PRODUCT_REQUIREMENTS.md › Riesgos).
3. Si se activa analítica: configurar consentimiento y aviso de privacidad antes de registrar un proveedor (`analytics.register`).
