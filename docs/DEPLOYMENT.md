# Despliegue

Salida estática en `dist/` (HTML prerenderizado + assets con hash + `sw.js`). No hay variables
secretas. **Publicado el 27 nov 2026 en el VPS del propietario** (nginx, puerto 8080, HTTP; ver
§ VPS propio). Cualquier otro destino requiere su autorización.

## Build

```bash
npm ci
SITE_URL=https://tu-dominio.example npm run build   # SITE_URL es opcional
npm run preview                                    # verificación local en :4173
```

`SITE_URL` añade `<link rel="canonical">`, `og:url`, `og:image` absoluto, `sitemap.xml` y la línea
`Sitemap:` de `robots.txt`. Sin él, se omiten (no se inventa un dominio).

## VPS propio (nginx) — despliegue actual

- **Servidor**: Ubuntu 24.04 con nginx 1.24. En el puerto 80 ya hay otro sitio (un Next.js en
  :3000), así que UNITE Spin se sirve **en el puerto 8080** con su propio sitio de nginx y no lo
  toca.
- **Dirección con nombre, no con números**: YouTube rechaza (error 150) muchas transmisiones si la
  página se abre por IP. Medido el 30 nov 2026 en el sitio publicado: 7 de 20 se reproducen por IP y 20
  de 20 con el nombre del servidor, en el mismo puerto y sin HTTPS. nginx envía a quien llega por IP a
  `PUBLIC_ORIGIN` (302). El nombre y la IP no se guardan en el repositorio. Lo guardado en el navegador
  (favoritos, historial, ajustes) va por dirección: no pasa de la IP al nombre.
- **Al cambiar cabeceras o la redirección**: `scripts/deploy-vps.sh` solo publica `dist/`. La
  configuración se instala aparte (copia de seguridad, `nginx -t` y vuelta atrás si falla):

  ```bash
  DEPLOY_HOST=root@<servidor> PUBLIC_ORIGIN=http://<nombre>:8080 bash scripts/deploy-nginx.sh
  ```

  Los clips de torneo necesitan `frame-src https://www.youtube-nocookie.com`; sin eso el video no se abre.

- **Después de publicar**, reproducir los clips desde la dirección real (localhost no sirve de prueba,
  porque YouTube decide según la dirección): `npm run check:clips -- --origin http://<nombre>:8080`
  (`--all` para los 119).
- **Configuración**: `deploy/nginx/unite-spin.conf`, instalada en
  `/etc/nginx/sites-available/unite-spin.conf` con enlace en `sites-enabled`. Incluye:
  - caché `immutable` para `/assets/`, 7 días para `/pokemon/` e `/icons/`, `no-cache` para
    HTML y `sw.js`;
  - gzip y fallback SPA;
  - CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y `X-Frame-Options`.
- **Solo HTTP por ahora** (no hay dominio): sin HSTS, sin `upgrade-insecure-requests` (rompería la
  carga) y sin COOP (el navegador lo ignora fuera de HTTPS). El service worker, el portapapeles y
  Web Share solo funcionan en contextos seguros, así que en HTTP la app usa sus alternativas.
  Con dominio: crear un `server_name`, usar `certbot --nginx`, volver a poner esas tres cabeceras
  y compilar con `SITE_URL`.
- **Páginas**: `dist/` trae `index.html`, `equipos/index.html` y `draft/index.html`; el `try_files` de
  nginx ya sirve `/equipos/` y `/draft/` (y redirige `/equipos` a `/equipos/`).
- **Estructura**: `/var/www/unite-spin/releases/<fecha>`, con `current` como enlace simbólico. El
  cambio es atómico y se conservan las 5 últimas publicaciones.
- **Acceso**: solo por clave SSH dedicada (`~/.ssh/id_ed25519_unitespin`, comentario
  `unite-spin-deploy`). Para revocarla, borra esa línea de `/root/.ssh/authorized_keys`.
- **Publicar una versión nueva**:

  ```bash
  npm run build
  DEPLOY_HOST=root@<servidor> bash scripts/deploy-vps.sh
  ```

- **Volver a la anterior**:

  ```bash
  ln -sfn /var/www/unite-spin/releases/<anterior> /var/www/unite-spin/current
  ```

- La tarea diaria local **no publica**: compila en local. Para que los datos nuevos lleguen al
  servidor hay que ejecutar el script de despliegue.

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
