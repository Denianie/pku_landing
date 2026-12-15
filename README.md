# UNITE Spin

Generador de equipos 5v5 para partidas personalizadas de **Pokémon UNITE**: una máquina de diez
carretes verticales reparte 10 Pokémon en dos equipos. Herramienta **no oficial** hecha para la
comunidad. Sin registro, sin backend, sin anuncios.

> «El azar decide. Tu equipo hace el resto.»

## Inicio rápido

```bash
npm install            # Node ≥ 20.19 (probado con Node 24 / npm 11)
npm run dev            # http://localhost:5173
```

| Comando                                                               | Qué hace                                                                                                                                 |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                         | Servidor de desarrollo (Vite)                                                                                                            |
| `npm test`                                                            | 101 pruebas unitarias (motor, balance, línea de tiempo, datos, compartir, almacenamiento)                                                |
| `npm run test:stats`                                                  | Simulación estadística (2 000 generaciones × 19 modos) → `docs/reports/statistical-report.md`                                            |
| `npm run build`                                                       | Valida catálogo → typecheck → build → prerender (SSR) en `dist/`                                                                         |
| `npm run preview`                                                     | Sirve `dist/` en http://localhost:4173                                                                                                   |
| `npm run test:e2e`                                                    | 20 pruebas Playwright (flujo, accesibilidad básica, sincronía A/V, auditoría visual). Requiere `npm run build` y Google Chrome instalado |
| `npm run audit:visual`                                                | Solo la auditoría visual → `docs/screenshots/`                                                                                           |
| `npm run lint` / `npm run typecheck`                                  | ESLint / TypeScript                                                                                                                      |
| `npm run validate:catalog`                                            | Valida `pokemon.json` y los snapshots competitivos                                                                                       |
| `npm run validate:assets`                                             | Comprueba que todo arte referenciado exista y tenga fuente/aviso                                                                         |
| `npm run update:catalog -- --from <roster.json> --version AAAA.MM.DD` | Importa un roster investigado                                                                                                            |
| `npm run update:stats -- --from <competitive.json> --period AAAA-MM`  | Añade un periodo competitivo (nunca sobrescribe los históricos)                                                                          |
| `npm run optimize:assets`                                             | Procesa el arte de `assets-src/` a WebP (640 px + 384 px)                                                                                |
| `npm run update:daily`                                                | Actualización diaria: torneos (Liquipedia), kits (unite-db), semana nueva de UNITE API → modelo → validación y tests                     |
| `npm run build:model`                                                 | Reaprende roles funcionales y fuerza desde el histórico (`docs/reports/competitive-model-report.md`)                                     |

Despliegue: ver [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) (Cloudflare Pages, Vercel o Netlify;
`SITE_URL=https://tu-dominio npm run build` activa canonical, `og:url` y `sitemap.xml`).

## Qué incluye

- **Máquina de 10 carretes** con línea de tiempo cinematográfica de 4,5 s (activación → giro →
  paradas escalonadas → revelación por equipo → resultado), velocidades rápida (1,8 s) e
  instantánea, botón y tecla para omitir, y modo de movimiento reducido (fundidos).
- **Audio original sintetizado** (Web Audio API) programado sobre el mismo reloj que la animación.
  Medido: mediana 9,2 ms de desfase, 100 % de eventos ≤ 50 ms ([informe](docs/reports/av-sync-report.md)).
- **3 modalidades**: Equilibrado, Caos total y Meta (las otras 17 se retiraron el 15 dic 2026
  porque no se usaban).
- **Serie al mejor de 3 con la regla All-Star Draft** del Aeos Crown LATAM: los 10 Pokémon de cada
  partida quedan vetados para ambos equipos el resto de la serie; marcador y ganador.
- **Motor de generación** determinista por semilla (sfc32), con restricciones, candidatos
  puntuados y elección aleatoria entre los mejores; **balanceScore** heurístico (no es
  probabilidad de victoria) con explicación por criterio.
- **Equilibrio por roles reales**: jungla, tanque, apoyo, tirador/mago y luchador aprendidos de
  las 2 975 partidas de torneo registradas desde 2022 (validado fuera de muestra con 2026). Detecta
  pseudo-roles (p. ej. Urshifu «Equilibrado» que juega de jungla) y nunca junta dos junglas ni deja
  un equipo sin jungla en los modos equilibrados ([algoritmo](docs/ALGORITHMS.md),
  [cada Pokémon](docs/research/pokemon-playstyle.md)).
- Bloqueos, cambio de un solo Pokémon, intercambio entre equipos, exclusiones con búsqueda,
  historial (50), favoritos (100), estadísticas personales, nombres de equipo, modo streamer,
  pantalla completa, compartir (enlace con IDs explícitos, texto, Discord, WhatsApp, imagen
  PNG cuadrada/horizontal), ES/EN, PWA opcional.
- **Datos reales y trazables**: roster de 102 licencias verificado en 5 fuentes; valoraciones
  oficiales de 5 ejes; meta de clasificatorias (UNITE API, 83 055 partidas) y Worlds 2026
  (84 partidas). Ver [`DATA_SOURCES.md`](DATA_SOURCES.md).

## Importante

- **Arte**: la app muestra las ilustraciones oficiales de Pokémon UNITE (WikiDex + pokemonunite.jp)
  **sin licencia de redistribución**, por decisión del propietario; los términos de The Pokémon
  Company no lo permiten. Se avisa en el pie y en créditos, y retirarlo es inmediato (la app vuelve
  a los emblemas originales): ver [`ASSET_LICENSES.md`](ASSET_LICENSES.md).
- **Fin de servicio**: The Pokémon Company anunció (26 oct 2026) que Pokémon UNITE cierra el
  **23 de marzo de 2027**. La app lo indica en el pie de página.
- **Nombre**: «UNITE» forma parte de la marca «Pokémon UNITE». Antes de un lanzamiento público
  conviene revisar nombre y dominio ([`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md#riesgos)).

## Documentación

[`CLAUDE.md`](CLAUDE.md) · [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) ·
[`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md) · [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) ·
[`DATA_SOURCES.md`](DATA_SOURCES.md) · [`ASSET_LICENSES.md`](ASSET_LICENSES.md) · [`TASKS.md`](TASKS.md) ·
[`docs/ALGORITHMS.md`](docs/ALGORITHMS.md) · [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) ·
[`docs/EVALUATION.md`](docs/EVALUATION.md) · informes en [`docs/reports/`](docs/reports) · capturas en [`docs/screenshots/`](docs/screenshots).
