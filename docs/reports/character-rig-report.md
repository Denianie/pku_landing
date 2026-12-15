# Rig de personajes — informe de rendimiento (14 dic 2026)

¿Frena el rig a la máquina? Se comparó la compilación de producción con el rig (por defecto) y sin
él (`?rig=0`).

## Método

- `npm run build` + `vite preview`, Google Chrome automático sin interfaz, ventana de 1440 × 900.
  Usa la GPU integrada del portátil (Intel UHD 620, ANGLE; composición y rasterizado por hardware
  según `chrome://gpu`): un equipo modesto.
- Movimiento completo, sin sonido, modo Equilibrado, velocidad cinemática.
- Por ronda: navegador nuevo; carga, 3,5 s de espera (el héroe toma el relevo), máquina a la vista,
  **dos giros** (el primero de la visita y uno posterior).
- Se miden los cuadros que dibuja la máquina (`AnimationEngine.lastFrameTimes`, con `?debug`):
  número de cuadros, cuadros de más de 50 ms, peor hueco y percentil 95.
- Rondas alternas (con, sin, sin, con…), para que la deriva del equipo afecte a las dos por igual.
- Script: `scratchpad/rig/perf.mjs` (fuera del repositorio). Se repite así:
  `node perf.mjs http://localhost:4173 <rondas> <freno de CPU>`.

## Resultado final

La versión final incluye: aparición bajo el vaso, precalentamiento, regulador por mediana, nada
de cálculo mientras está tapado y personajes en reposo a 30 Hz.

### Sin freno de CPU (4 rondas por lado; medianas)

|                             | Cuadros | Cuadros > 50 ms (por ronda) | Peor hueco (mediana) | p95   | JS del rig por cuadro |
| --------------------------- | ------- | --------------------------- | -------------------- | ----- | --------------------- |
| **Primer giro, con rig**    | 241     | 2, 8, 6, 5                  | 175 ms               | 35 ms | 0,6–1,2 ms            |
| Primer giro, sin rig        | 233     | 8, 7, 7, 7                  | 178 ms               | 29 ms | —                     |
| **Giro posterior, con rig** | 269     | 0, 0, 0, 1                  | 40 ms                | 17 ms | 0,5–1,2 ms            |
| Giro posterior, sin rig     | 270     | 0, 1, 0, 0                  | 41 ms                | 17 ms | —                     |

**A la par**: la diferencia queda dentro de la variación entre rondas de una misma versión. El
regulador no intervino: el presupuesto siguió en `full` en las 8 rondas con rig.

Dos rondas más por lado (con la versión final): primer giro con rig 227 cuadros, p95 de 46 ms;
sin rig 241 cuadros, p95 de 33 ms. Giro posterior: 273 frente a 271 cuadros, p95 de 18 ms en los
dos. El primer giro varía mucho entre tandas: en una sale mejor con rig y en otra peor. La
diferencia es del orden de esa variación, sin una tendencia clara.

### CPU frenada 4× (3 rondas por lado; un equipo muy lento)

Sin rig, la máquina ya cae a 6–9 fps.

|                             | Cuadros | Peor hueco (mediana) | p95    | Presupuesto del rig                                    |
| --------------------------- | ------- | -------------------- | ------ | ------------------------------------------------------ |
| **Primer giro, con rig**    | 35      | 371 ms               | 364 ms | `off` en las 3 rondas (se aparta en la primera parada) |
| Primer giro, sin rig        | 35      | 382 ms               | 307 ms | —                                                      |
| **Giro posterior, con rig** | 107     | 295 ms               | 137 ms | `off`                                                  |
| Giro posterior, sin rig     | 41      | 306 ms               | 278 ms | —                                                      |

En un equipo así, el rig se retira antes de que aparezca el primer personaje y la máquina queda como
sin él. Antes de la comprobación a mitad de giro (exigía 12 cuadros y a ~6 fps no llegaban), el
primer giro bajaba de 28 a 19 cuadros.

### Móvil emulado (Pixel 7, toques, CPU frenada 4×; 15 dic 2026)

|                          | Primer giro: cuadros / p95 | Segundo giro: cuadros / p95 | Presupuesto del rig al final  |
| ------------------------ | -------------------------- | --------------------------- | ----------------------------- |
| Primera versión, con rig | 24 / 406 ms                | 41 / 278 ms                 | `off`                         |
| Sin rig                  | 38 / 382 ms                | 40 / 335 ms                 | —                             |
| **Final, con rig**       | 72 / 272 ms                | 87 / 171 ms                 | `off` en el 2.º giro (3 de 3) |
| Sin rig (misma tanda)    | 51 / 261 ms                | 86 / 242 ms                 | —                             |

En la primera versión, la puesta en marcha del rig (cargar el código, crear teselas y decodificar)
coincidía con el primer giro y le quitaba cuadros, aunque el rig ya estuviera apagado. Por eso, en
móviles y equipos de pocos núcleos (`lowPower`):

- El rig de la máquina arranca **al terminar el primer giro**; antes no hay personajes que mostrar.
- El del escenario espera a que la página quede libre, como mucho 6 s.
- El rig juzga los cuadros de la propia máquina (mediana) al arrancar, en la primera parada y al
  final de cada giro. Si el giro anterior fue lento, no llega a activarse.

En escritorio, sin freno de CPU (2 rondas por lado), sigue activo y a la par: 262 frente a 238
cuadros en el primer giro y 268 frente a 270 en el segundo, con un p95 de 17 frente a 18 ms.

## Cómo se llegó (mismo método; peor hueco mediano / p95, con rig frente a sin rig)

| Versión                                        | Primer giro                     | Giro posterior    |
| ---------------------------------------------- | ------------------------------- | ----------------- |
| Primera: personaje creado al revelarse         | 243 / 46 ms (sin rig: 149 / 30) | 57 / 18 (51 / 17) |
| + precalentamiento en reposo                   | 102 / 22 (127 / 21)             | 28 / 17 (32 / 17) |
| + aparición bajo el vaso, sin calcular tapados | 177 / 19 (164 / 17)             | 29 / 18 (22 / 17) |
| Regulador por media móvil (*)                  | —                               | —                 |
| + regulador por mediana, ritmo completo        | 194 / 47 (174 / 27)             | 61 / 31 (33 / 18) |
| + personajes en reposo a 30 Hz (final)         | 175 / 35 (178 / 29)             | 40 / 17 (41 / 17) |

(*) La media móvil se disparaba con los tirones sueltos de la carga de la página: a veces bajaba
el rig a 30 Hz sin avisar (eso explica la paridad de la fila anterior) y otras lo apagaba del todo
en un equipo normal. Se cambió por la mediana de los últimos 30 cuadros, sin contar los 5 primeros
segundos de la página.

**Dónde estaban los cuadros largos.** Con y sin rig, el primer giro ya tenía cuadros largos en la
ventana de revelado (3,3–4,4 s). La primera versión del rig añadía trabajo justo ahí: creaba y
rasterizaba las teselas de cada personaje en el cuadro de su revelado. Ese trabajo se adelantó al
reposo (precalentamiento) y a la parada de cada rodillo, cuando el vaso todavía lo tapa.

## Coste propio

- JS del rig en producción: 0,5–1,2 ms por cuadro (media móvil de `RigDirector.stats.jsMs`, con
  `?debug`) para 11 personajes: los 10 rodillos y el héroe.
- Código: fragmentos aparte que se cargan después de la hidratación, ~10 kB comprimidos. El paquete
  principal solo gana `flags.ts` y el canal de eventos.

## Límites

- Sin móvil real.
- Nadie lo ha visto todavía con movimiento completo en este equipo, que tiene el movimiento
  reducido del sistema activado.
