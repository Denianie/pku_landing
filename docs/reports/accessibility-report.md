# Informe de accesibilidad (WCAG 2.2 AA, criterios aplicables)

Verificado el 26 nov 2026. Automático: Lighthouse/axe **100** en las 13 ejecuciones (móvil y
escritorio); pruebas Playwright de teclado, movimiento reducido, tamaño de objetivos y desbordes.
**No verificado aún**: sesión manual con lectores de pantalla (NVDA, VoiceOver, TalkBack).

| Criterio                                              | Implementación                                                                                                                                     | Verificación            |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1.1.1 Contenido no textual                            | Emblemas decorativos `aria-hidden`; cada tarjeta es un botón con nombre «Acciones para X. Rol. Equipo, posición»; iconos con `aria-hidden` y texto | axe ✅                  |
| 1.3.1 Información y relaciones                        | `header`/`main`/`footer`, `h1`, `h2` por equipo, `section` etiquetadas, grupos de botones, `role=switch/radiogroup/checkbox/tab`                   | axe ✅                  |
| 1.4.1 Uso del color                                   | Rol = icono + texto; equipos = nombre + posición; equilibrio = etiqueta + segmentos                                                                | revisión ✅             |
| 1.4.3 Contraste                                       | Texto ≥ 4,6:1 en todas las superficies (se corrigió `ink-3` #64748B → #8593AA, que daba 4,0:1/3,0:1); blanco sobre CTA 5,7:1                       | cálculo + axe ✅        |
| 1.4.4 / 1.4.10 Redimensionado y reflujo               | Sin scroll horizontal de 320 a 1920 px; nombres largos con guiones suaves silábicos                                                                | Playwright ✅           |
| 1.4.11 Contraste no textual                           | Bordes de tarjetas/controles y foco (3 px #C4B5FD)                                                                                                 | revisión ✅             |
| 1.4.13 Contenido en hover                             | Acciones rápidas aparecen también con `:focus-within`; no ocultan contenido esencial                                                               | revisión ✅             |
| 2.1.1 Teclado                                         | Todo operable; Espacio/Enter genera, Esc omite; diálogos con trampa de foco, Esc y retorno de foco                                                 | Playwright ✅ (parcial) |
| 2.2.2 Pausar/detener                                  | Animación de 4,5 s omitible (botón y Esc); nada se mueve en reposo                                                                                 | Playwright ✅           |
| 2.3.1 Destellos                                       | Un único destello suave de 420 ms (pico 0,55) por tarjeta, escalonado; sin estroboscopia                                                           | revisión ✅             |
| 2.3.3 Animación por interacción                       | `prefers-reduced-motion` + ajuste propio → solo fundidos                                                                                           | Playwright ✅           |
| 2.4.1 Saltar bloques                                  | Enlace «saltar a la máquina»                                                                                                                       | revisión ✅             |
| 2.4.3 / 2.4.7 Orden y foco visible                    | Orden DOM lógico; foco visible en todo; el CTA conserva el foco durante el giro (`aria-disabled`)                                                  | revisión ✅             |
| 2.5.3 Etiqueta en el nombre                           | Corregido el botón de idioma (Lighthouse lo detectó)                                                                                               | axe ✅                  |
| 2.5.8 Tamaño del objetivo                             | ≥ 24 px en todo (enlaces del pie subidos a 32 px; acciones rápidas ocultas en móvil, que usa la hoja de acciones de 52 px)                         | Playwright ✅           |
| 3.1.1 / 3.1.2 Idioma                                  | `<html lang>` sincronizado; nombres de Pokémon marcados `lang`                                                                                     | Playwright ✅           |
| 3.3.1 Identificación de errores                       | Banner `role=alert` con causa y acciones sugeridas                                                                                                 | revisión ✅             |
| 4.1.2 / 4.1.3 Nombre, rol, valor y mensajes de estado | `aria-pressed`, `aria-checked`, `aria-busy`; regiones `aria-live` para estado del giro y resumen final de ambos equipos; toasts `role=status`      | axe ✅                  |

Alternativas visuales al sonido: cada sonido corresponde a un cambio visual (giro, parada,
revelación, contador n/5, toasts de bloqueo/compartir). El audio nunca suena sin interacción y
puede silenciarse desde la cabecera.
