# Informe de rendimiento

Medido el 26 nov 2026 sobre el build de producción (`npm run build` + `vite preview`), portátil
Windows 10 con Intel UHD Graphics 620, Chrome 158 headless (`channel: chrome`).
Lighthouse 13.6.0, `benchmarkIndex` 887; móvil = simulación (RTT 150 ms, 1,6 Mbps, CPU ×4).
Datos brutos: `docs/reports/lighthouse/runs.csv` e informes HTML/JSON en la misma carpeta.

## Peso

| Recurso inicial                                                |   Bruto |                              gzip |
| -------------------------------------------------------------- | ------: | --------------------------------: |
| `index.html` (prerenderizado)                                  | 26,0 KB |                            5,3 KB |
| JS principal                                                   |  487 KB | **130 KB** (objetivo < 200 KB ✅) |
| CSS                                                            |   60 KB |                           12,4 KB |
| Fuentes latinas precargadas (Inter + Space Grotesk, variables) |       — |                             71 KB |
| **Transferencia inicial total (Lighthouse)**                   |         |  **228 KiB** (objetivo < 1 MB ✅) |
| Diálogos (diferidos, se cargan tras la primera interacción)    |  136 KB |                             45 KB |

## Rediseño «escenario de modos» (27 nov 2026) — A/B en las mismas condiciones

La máquina de medición estaba más cargada que el 26 nov (`benchmarkIndex` 540–1460, antes 887),
así que las cifras absolutas no son comparables con las de abajo. Se midió el commit anterior
(`32e0c49`, sin rediseño) y el rediseño **alternando** ejecuciones de Lighthouse 13.6 sobre el
build de producción (`vite preview`), con perfil móvil simulado y escritorio.

| Perfil     | Versión  | Ejecuciones | Rendimiento | LCP                  | TBT        | Peso inicial | A11y / BP / SEO   |
| ---------- | -------- | ----------: | ----------- | -------------------- | ---------- | ------------ | ----------------- |
| Móvil      | anterior |           3 | 72, 71, 87  | 0,83–0,91 s (texto)  | 0,5–2,3 s  | 240 KiB      | 100 / 100 / 100   |
| Móvil      | rediseño |           3 | 69, 76, 69  | 2,94–3,04 s (imagen) | 0,8–1,4 s  | 275–351 KiB  | 100 / 100 / 100   |
| Escritorio | anterior |           2 | 91, 89      | 0,23 s               | 238–269 ms | 240 KiB      | 100 / 100 / 100   |
| Escritorio | rediseño |           2 | 97, 99      | 0,40–0,41 s          | 59–120 ms  | 343 KiB      | 100\* / 100 / 100 |

\* La primera medición dio 95 por un `aria-label` en un `<span>` (índice «01 / 03»); corregido con
texto `sr-only` y **re-medido: 100 en escritorio y móvil**. En esa misma pasada final (una sola
ejecución, máquina cargada) el rendimiento salió 66 en escritorio (TBT 982 ms) y 64 en móvil
(LCP 3,1 s). La varianza entre ejecuciones aisladas es grande en esta máquina; por eso solo valen
las comparaciones alternadas de la tabla.

- **Coste estructural**: el LCP pasa de ser texto a ser la imagen del Pokémon central. En la
  simulación de 4G lenta esa imagen (37 KB) comparte ancho de banda con el JS y las fuentes, y
  el LCP simulado queda en ~3,0 s (> 2,5 s, «mejorable»). En escritorio el LCP es la palabra gigante.
- **Mitigaciones aplicadas** (medidas en la misma serie A/B):
  - Solo el sujeto va en el HTML prerenderizado: se precarga el primero, con
    `fetchpriority=high` y decodificación síncrona.
  - Los demás Pokémon llegan tras la carga, con prioridad baja.
  - El arte de los otros modos solo se descarga tras la primera interacción.
  - Se quitaron el grano SVG y el `blur` de las sombras.
  - El módulo de la app se ejecuta un frame después del primer pintado (`assets/boot-*.js` +
    `modulepreload`).

  Efecto en móvil: 57–65 → 69–76, peso 351 → 275 KiB en carga y TBT por debajo de la versión
  anterior. En escritorio, de 72 a 97–99.

- **Sincronía A/V y fluidez**: `av-sync-report.md` (27 nov). Desfase máximo de 17,9 ms; primer
  giro con 3 frames > 25 ms (antes 5).
- **Pendiente** para bajar el LCP móvil de 2,5 s: una variante de ~480 px para el sujeto, o
  servir el JS con menor prioridad que la imagen. Hay que medirlo en dispositivos reales.

## Decorado 3D del escenario (15 dic 2026)

Detalle y método en `docs/design/STAGE-3D.md`.

- **Peso.** No cambia la carga inicial. El 3D llega después de la carga, en un worker de 549 KB
  (~138 KB gzip) y un módulo de 4,8 KB (2,3 KB gzip).
- **Primera versión (en el hilo principal).** Lighthouse de escritorio bajó de 99, 98 y 87 a 88,
  73 y 90. El tiempo de bloqueo subió a 218–580 ms: el primer contexto WebGL de la página cuesta
  100–400 ms mientras arranca el proceso de la GPU, más three.js y los shaders.
- **Versión publicada (worker con OffscreenCanvas).** Cero tareas largas del 3D en el hilo
  principal. En las rondas de Lighthouse en que el 3D se cargó, el bloqueo fue de 26 y 15 ms y la
  puntuación 98 y 98, frente a 78–98 sin 3D en la misma tanda (máquina con mucha varianza).
- **Giros.** A la par con y sin 3D: 238 frente a 242 cuadros en el primer giro y 272 frente a 271
  en el segundo; el 3D se pausa durante los giros.

## Lighthouse

| Perfil              | Ejecuciones | Rendimiento                          | Accesibilidad | Buenas prácticas | SEO | LCP         | TBT        | CLS     |
| ------------------- | ----------: | ------------------------------------ | ------------- | ---------------- | --- | ----------- | ---------- | ------- |
| Escritorio (es)     |           3 | **100 / 100 / 100**                  | 100           | 100              | 100 | 0,22 s      | 39–47 ms   | 0,004   |
| Móvil, navegador es |           5 | 100, 99, 85, 88, 86 (mediana **88**) | 100           | 100              | 100 | 0,76–0,83 s | 34–577 ms  | 0       |
| Móvil, navegador en |           5 | 84, 89, 85, 89, 88 (mediana **88**)  | 100           | 100              | 100 | 0,82 s      | 440–619 ms | 0–0,034 |

Objetivos: LCP ≤ 2,5 s ✅, CLS ≤ 0,1 ✅, Accesibilidad > 95 ✅, SEO > 90 ✅, Rendimiento > 90 ✅ en
escritorio, **⚠️ no garantizado en móvil simulado** (mediana 88; la varianza viene del TBT, sensible a
la carga de esta máquina). INP no es medible en laboratorio sin interacción real; la acción
principal responde en el mismo frame (estado _busy_ + pulso) y el trabajo pesado ocurre antes de `t0`.

### Qué se optimizó (con medición antes → después, móvil)

| Cambio                                                                                | Efecto                      |
| ------------------------------------------------------------------------------------- | --------------------------- |
| Prerender + `hydrateRoot` (antes: `createRoot` reemplazaba el DOM)                    | LCP 3,1 s → 0,8 s           |
| Diálogos y Motion fuera del bundle inicial (carga tras la 1.ª interacción)            | JS 152 → 130 KB gz          |
| Formateo de fechas sin `Intl` en el primer render (cargaba datos ICU)                 | −130 ms de CPU (×4)         |
| Validación Zod del catálogo solo en build/tests; archivos históricos fuera del bundle | −170 ms de CPU (×4)         |
| Selector de idioma primitivo (sin re-render global al hidratar)                       | menos trabajo tras la carga |
| Sin precalentamiento en dispositivos táctiles                                         | −570 ms de CPU (×4)         |
| Rendimiento móvil (mediana)                                                           | 66 → 88                     |

## Animación (Chrome, GPU real Intel UHD 620, 1440×900)

|                                |  Frames |   Δt mediano |       Δt p95 |      Δt máx. | Frames > 25 ms |
| ------------------------------ | ------: | -----------: | -----------: | -----------: | -------------: |
| 1.er giro tras 2,5 s de reposo |     273 |      16,7 ms |      17,2 ms |      29,3 ms |              2 |
| Giros 2–5                      | 273–274 | 16,6–16,7 ms | 17,2–17,3 ms | 19,2–21,8 ms |              0 |

**Hallazgo**: sin precalentamiento, el primer giro tenía 5–7 tirones de 100–330 ms. Una traza de
Chrome los situó en el proceso de GPU (`FinishPaintRenderPass` 144 ms, primer rasterizado 65 ms):
compilación de shaders del desenfoque, recorte redondeado y sombras en su primer uso. Ahora se
reproduce la animación en un clon casi transparente (0,4 %; era 1 % antes del fondo pastel del
27 nov 2026) durante el reposo (solo escritorio) y el
asentamiento usa solo `transform`. Si el usuario pulsa durante los primeros ~2 s tras cargar, aún
puede haber 1–2 tirones (~100 ms) en la fase de activación (antes de que los carretes se muevan).

Por frame solo se escribe `transform` en 3 celdas por carrete y, ocasionalmente, un nivel de
desenfoque cuantizado; React no se actualiza por frame (≤ 15 actualizaciones de estado por giro).

## Artwork (desde el 26 nov 2026)

Animación con arte real — tras la optimización del 26 nov 2026:

- Variante de giro de ≤ 200 px (8 KB de media) mientras el carrete se mueve; en pantallas 1× es
  también la imagen de la tarjeta (cubre su tamaño real), en ≥ 1,25× se pasa a la de 384 px justo
  al detenerse el carrete («recuperación de nitidez»).
- Al detenerse cada carrete se ocultan sus dos celdas fuera de la ventana (menos capas compuestas).
- Sombra del suelo pintada en el fondo de la tarjeta en lugar de `filter: drop-shadow`.
- Corregido un halo de color que se pintaba encima del arte durante el giro.
- El precalentamiento en reposo incluye una imagen local bajo el desenfoque (sin descargar arte).

| 3 ejecuciones × 5 giros       |           Δt p95 | frames > 25 ms por giro |                                                   Δt máx. |
| ----------------------------- | ---------------: | ----------------------: | --------------------------------------------------------: |
| Giros 2–5, antes de optimizar |     17,8–20,2 ms |                     1–6 |                                                  26–45 ms |
| **Giros 2–5, ahora**          | **17,3–18,8 ms** |                 **0–2** | 18–88 ms (1 parón de 959 ms del sistema en una ejecución) |
| 1.er giro, antes              |          18,8 ms |                       6 |                               44,7 ms (una sola medición) |
| 1.er giro, ahora              |     18,4–27,6 ms |                    7–13 |                                                 80–126 ms |

El primer giro **no mejoró**: sus tirones se concentran en el revelado (3,3–4,0 s, con los
carretes ya parados). Una traza los sitúa en rasterizado de GPU (`RasterDecoder…Flush` 102 ms);
experimentos aislados (sin asentamiento, sin destello, sin rótulos, sin degradados) no los
eliminaron, así que la causa exacta sigue abierta. Sincronía A/V: mediana 8,7–9,4 ms, 99,2–99,6 %
≤ 50 ms en las ejecuciones limpias.

- Carga inicial: **0 imágenes de Pokémon** (los carretes en reposo muestran «?»); Lighthouse tras
  integrar el arte: escritorio 100, móvil 83 (una ejecución, dentro de la varianza medida arriba),
  transferencia inicial 231 KiB.
- Miniaturas WebP de 384 px: 21 KB de media (35 KB máx.), 2,2 MB las 102.
- Por tirada: 10 resultados + 24 de relleno (subconjunto fijo de 12 por equipo y modo) en variante
  de giro ≈ 0,27 MB la primera vez (+ 10 miniaturas de 384 px en pantallas 2×), luego desde caché
  (HTTP 7 días + service worker). Tras la primera interacción se
  precarga en segundo plano el relleno del modo actual (no si `Save-Data`).
- Espera máxima por imágenes antes de girar: 250 ms (600 ms en instantánea). Lo que no llega a tiempo
  se pinta con el emblema y cambia al arte en cuanto se decodifica: nunca hay celdas vacías.

## Generación

2,0–12,6 ms por generación según modo (Node, ver `statistical-report.md`); catálogos > 100 Pokémon
probados (150: < 25 ms).

## Pendiente

Medición en dispositivos reales de gama media (Android/iOS), INP de campo (requiere RUM) y
prerender por idioma para evitar el re-render de visitantes no hispanohablantes.
