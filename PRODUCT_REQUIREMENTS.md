# Requisitos de producto — UNITE Spin

## Visión

La herramienta que un grupo de amigos abre antes de una partida personalizada de Pokémon UNITE:
un clic, una secuencia audiovisual breve y memorable, dos equipos listos para jugar y compartir.
Tool-first: la herramienta es la landing.

## Usuarios

- **Grupos de amigos / comunidades** que organizan customs 5v5 (principal).
- **Streamers** que sortean equipos en directo (modo streamer, pantalla completa).
- **Jugadores curiosos** que quieren probar Pokémon que no suelen usar (Anti-Meta, Forgotten Legends, Draft Challenge).

## Flujo principal

Entrar → entender el propósito (hero de 3 líneas) → elegir modalidad (o dejar _Equilibrado_) →
**GENERAR EQUIPOS** → 4,5 s de giro → dos equipos con nombres, roles y equilibrio → compartir,
ajustar (bloquear/cambiar/intercambiar) o regenerar. Sin registro, formularios ni tutoriales.

## Requisitos funcionales (estado)

| #   | Requisito                                                                         | Estado                     |
| --- | --------------------------------------------------------------------------------- | -------------------------- |
| F1  | 10 carretes verticales (5 + 5), VS entre equipos                                  | ✅                         |
| F2  | Resultado calculado antes de animar; idéntico a cualquier velocidad/omisión       | ✅ (tests)                 |
| F3  | 20 modalidades con disponibilidad y motivo cuando faltan datos                    | ✅                         |
| F4  | Generación reproducible por semilla; enlaces con IDs explícitos                   | ✅                         |
| F5  | Bloqueo, cambio individual, intercambio, exclusiones                              | ✅                         |
| F6  | Historial (50) y favoritos (100) locales; estadísticas personales; borrar todo    | ✅                         |
| F7  | Compartir: enlace, texto, Discord, WhatsApp, Web Share, imagen PNG 1:1 y 1200×630 | ✅                         |
| F8  | Velocidades cinemática / rápida / instantánea; omitir con botón o Esc             | ✅                         |
| F9  | Audio original sincronizado, volumen, silencio, preferencias persistentes         | ✅                         |
| F10 | ES/EN con detección del navegador; arquitectura lista para PT/JA/FR               | ✅ (PT/JA/FR sin traducir) |
| F11 | Modo streamer y pantalla completa                                                 | ✅                         |
| F12 | Desafío diario sin rachas                                                         | ✅                         |
| F13 | PWA opcional, sin solicitudes de instalación                                      | ✅ (service worker propio) |
| F14 | Analítica independiente del proveedor, sin proveedor activo                       | ✅ (capa lista, sin envío) |

## Requisitos no funcionales

- Rendimiento: LCP ≤ 2,5 s, CLS ≤ 0,1, JS inicial < 200 KB gzip, animación ~60 fps. → ver `docs/reports/performance-report.md`.
- Accesibilidad WCAG 2.2 AA (aplicable), teclado, lector de pantalla, movimiento reducido. → `docs/reports/accessibility-report.md`.
- SEO: HTML semántico prerenderizado, metadatos, OG/Twitter, JSON-LD, robots, sitemap con dominio.
- Privacidad: sin cuentas, sin cookies de seguimiento, sin fingerprinting; todo en `localStorage`, borrable.

## No objetivos (v1)

Backend, cuentas, pagos, sincronización entre dispositivos, ranking público, monetización.

## Métricas (cuando se active un proveedor de analítica)

Métrica norte: **sesiones con una composición útil** (≥ 1 generación completada y compartida o
seguida de regeneraciones/ajustes). Secundarias: tiempo hasta la primera generación, % visitantes
que generan, tasa de finalización vs. omisión, generaciones/sesión, modos usados, compartidos,
retención D1/D7/D30, errores. La duración de sesión no se interpreta sola como éxito.
Eventos ya instrumentados: los 18 de la especificación (`src/features/analytics`).

## Retención saludable

Sin rachas, sin escasez falsa, sin casi-premios, sin sonidos de monedas, animación omitible y
corta, sin notificaciones. Motivos reales para volver: desafío diario, modos temáticos, favoritos.

## Riesgos

| Riesgo                                                                                                            | Impacto                                    | Mitigación                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Fin de servicio de Pokémon UNITE (23 mar 2027)**                                                                | Vida útil del producto limitada a ~4 meses | Aviso visible; arquitectura de catálogos/snapshots reutilizable para otro juego                                                                   |
| **Marca**: «UNITE» y «Pokémon» son marcas registradas; las guías de TPC prohíben usar su marca en nombres de apps | Reclamación / retirada                     | Proyecto no comercial, aviso de no afiliación, sin logotipos; **revisar el nombre antes de publicar**                                             |
| Arte oficial **sin licencia** (incluido por decisión del propietario, 26 nov 2026)                                | Reclamación / retirada                     | Uso no comercial, aviso de titulares y no afiliación, fuente registrada por imagen; retirada inmediata documentada (la app vuelve a los emblemas) |
| Datos de terceros (UNITE API, Liquipedia, Game8)                                                                  | Precisión / disponibilidad                 | Fuentes, fechas y limitaciones visibles; null cuando no hay dato; snapshots versionados                                                           |
| Rendimiento en móviles modestos                                                                                   | Primera impresión                          | Prerender + hidratación, código diferido, precalentamiento de GPU en escritorio                                                                   |
