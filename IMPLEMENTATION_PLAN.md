# Plan de implementación y registro de decisiones

## Fases

| Fase                     | Contenido                                                                                                                                                                                        | Estado                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| 0 · Investigación y plan | Inspección del entorno (vacío; Node 24, npm 11, Chrome), versiones estables verificadas en npm, investigación de roster y datos competitivos con fuentes reales, arquitectura, sistema de diseño | ✅                          |
| 1 · MVP funcional        | Catálogo validado, 10 carretes, 2 equipos, VS, CTA, motor, Equilibrado, Caos, modos por rol, responsive                                                                                          | ✅                          |
| 2 · Experiencia premium  | Línea de tiempo cinematográfica, AnimationEngine, AudioEngine sintetizado, sincronía medida, velocidades, movimiento reducido                                                                    | ✅                          |
| 3 · Metajuego            | Meta, Anti-Meta, Tournament Picks, Forgotten Legends con snapshot `2026-10` versionado; validación estadística                                                                                   | ✅ (ver límites de datos)   |
| 4 · Personalización      | Bloqueos, reroll, exclusiones, swap, Personalizado, nombres, Mirror, Meta vs Anti, Protege al Carry                                                                                              | ✅                          |
| 5 · Social               | Compartir (enlace/texto/Discord/WhatsApp/imagen), historial, favoritos, enlaces reproducibles                                                                                                    | ✅                          |
| 6 · Expansión            | Desafío diario, streamer, pantalla completa, estadísticas personales, PWA, i18n ES/EN                                                                                                            | ✅ (PT/JA/FR pendientes)    |
| 7 · Auditoría            | 91 unitarias, simulación estadística, 20 e2e, auditoría visual ×2, Lighthouse, accesibilidad, seguridad (CSP), documentación                                                                     | ✅ (pendientes en TASKS.md) |

## Decisiones

1. **Stack**: React 19.3 + TypeScript **6.0** (no 7.0: typescript-eslint 8 exige < 6.1) + Vite 8.3 + Tailwind 4.3 + Zustand 5 + Motion 14 (solo en diálogos) + Zod 4 mini + Vitest 5 + Playwright 1.65. Versiones con ≥ 2 semanas de antigüedad para estabilidad.
2. **Sin arte oficial.** Los términos de pokemon.com y las guías de imagen de Pokémon UNITE prohíben extraer y redistribuir ilustraciones en apps derivadas. Emblemas originales tipo «tabla periódica» + pipeline de arte con licencia.
3. **Periodo `2026-10`.** No existe captura de clasificatorias de octubre; se usa UNITE API 2–9 nov 2026 (mismo parche activo del 13 al 31 oct) y Worlds 2026 (28–30 ago, último internacional completo). Se explica en la UI y en DATA_SOURCES. Los regionales del 1.er semestre se archivan (`2026-h1`) fuera del bundle.
4. **Duplicados entre equipos desactivados por defecto** (Draft Pick no los permite; «10 Pokémon» como promesa). Configurable; Mirror Match los fuerza y avisa.
5. **Equilibrio** = heurística de similitud con pesos renormalizados; nunca se muestra como porcentaje de victoria; etiqueta + medidor de 4 segmentos + explicación por criterio.
6. **Reels imperativos.** 3 celdas DOM recicladas por carrete, solo `transform` por frame; React solo cambia en transiciones de fase y revelaciones.
7. **Reloj único.** Posiciones calculadas desde `performance.now() − t0`; el audio se programa por adelantado en el reloj de AudioContext mapeado con `getOutputTimestamp()`; `t0` se fija después de que el audio esté listo.
8. **Precalentamiento.** El primer giro sufría tirones de 100–330 ms por compilación de shaders/primer rasterizado en GPU (medido con trazas). Se replica la animación en un clon casi transparente en reposo (solo escritorio; 1 % hasta el 27 nov 2026, 0,4 % desde el fondo pastel, donde el 1 % dejaba un rastro visible). Resultado: primer giro a 60 fps.
9. **CTA anclado.** En viewports reales (≈790 px en un portátil 1440×900) el CTA del wireframe queda bajo el pliegue; un CTA anclado aparece solo mientras el botón principal no está visible y desplaza a la máquina completa al pulsarlo. Las tarjetas se dimensionan para que máquina + CTA quepan juntos.
10. **Prerender + hidratación** (no reemplazo) para LCP de texto inmediato y evitar un segundo cálculo de estilos en móviles.
11. **Contraste**: `ink-3` del brief (#64748B, 4,0:1) no cumple AA en texto pequeño → #8593AA (≥ 4,6:1 en todas las superficies).
12. **Service worker propio** en lugar de vite-plugin-pwa: ~60 líneas, caché versionada por build, sin solicitudes de instalación.

## Decisión 2026-11-26 — equilibrio por roles funcionales

- **Problema**: el modo Equilibrado tomaba un Pokémon por rol oficial; Urshifu («Equilibrado») y
  Talonflame («Ágil») podían caer juntos aunque ambos son junglas que dependen del farmeo hasta el
  nivel 5 (primeras peleas de carril a las 8:50). Lo mismo con cualquier pseudo-rol.
- **Decisión**: aprender roles funcionales (jungla, tanque, apoyo, tirador/mago, luchador) de todas
  las partidas profesionales registradas desde 2022 (EM sobre composiciones), validarlos fuera de
  muestra con 2026 y usarlos en la plantilla de Equilibrado, en una regla de composición y en el
  balanceScore. Las guías solo informan el inicio de partida y el _prior_ de lanzamientos recientes
  (empeoraban la validación como _prior_ general).
- **Alternativas descartadas**: reglas manuales por Pokémon (no escalan, sesgo propio); solo
  estrellas de carril de Game8 (Urshifu 4/5 en carril inferior: no detecta el conflicto).
- **Datos diarios**: `npm run update:daily` + workflow; activar la programación requiere
  autorización del propietario (publica si hay un host conectado).

## Decisión 2026-11-27 — landing como «escenario de modos»

- **Petición**: un diseño más orientado al propósito, con mucho movimiento, sonido y efectos,
  tomando como referencia el diseño «Smoothie Slider» de MotionSites (colores pastel, minimalismo,
  cortina con paralaje).
- **Decisión**:
  - El primer pantallazo es un escenario a pantalla completa. Cada modo destacado es un «sabor»:
    un color pastel plano, su nombre gigante detrás de un Pokémon real y un elenco elegido por
    datos.
  - Cambiar de pestaña cambia el modo de verdad, con la cortina medida y sonido.
  - «Generar equipos» inicia la tirada y lleva la máquina a la vista.
  - La máquina conserva su diseño oscuro (rendimiento y contraste ya medidos) y se apoya sobre el
    color del modo.
- **Prioridad 1 intacta**: el CTA principal sigue en el primer viewport. La máquina queda debajo
  (antes asomaba en el primer viewport).
- **Descartado**:
  - Autoplay de modos (cambiaría un ajuste del usuario sin pedirlo). En su lugar, el barajado en
    reposo cambia solo una pieza decorativa.
  - Generar fondos o vídeo con IA: coste, y obras derivadas de personajes.
  - Una tercera familia tipográfica.
- **Accesibilidad**:
  - El texto pequeño es tinta sobre pastel (≥ 5,4:1); el blanco solo se usa en la palabra
    decorativa (`aria-hidden`).
  - Las flechas, pestañas y CTA son botones reales de ≥ 44 px.
  - ← / → solo funcionan con el escenario a la vista.
  - Movimiento reducido: cambios instantáneos, sin entrada, flotación, barajado ni paralaje.
