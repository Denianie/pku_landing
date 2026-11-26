# Evaluación frente a los criterios de aceptación (26 nov 2026)

Autoevaluación basada en pruebas y mediciones de este repositorio; **no** hubo pruebas con usuarios
reales ni en dispositivos móviles físicos.

## Criterios

| Criterio                                          | Estado | Evidencia                                                                                                                           |
| ------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Respeta el concepto visual aprobado               | ✅     | Header · hero · modos · 5 carretes · VS · 5 carretes · CTA · acciones · pie (`docs/screenshots/`)                                   |
| Minimalista, con identidad propia                 | ✅     | Marca original, emblemas tipo tabla periódica, paleta del brief                                                                     |
| 10 carretes verticales                            | ✅     | `PokemonReel` + tests de cinemática                                                                                                 |
| Dos equipos diferenciados, 5 Pokémon cada uno     | ✅     | Tests unitarios + 0 violaciones en 38 000 generaciones                                                                              |
| Catálogo > 100 Pokémon                            | ✅     | 102 reales; probado con 150 sintéticos                                                                                              |
| Modos cumplen sus restricciones                   | ✅     | `ConstraintValidator` en tests y simulación                                                                                         |
| Arte consistente                                  | ✅     | Ilustraciones oficiales de los 102 (mismo estilo de render), recortadas y normalizadas; **sin licencia** (decisión del propietario) |
| Animaciones fluidas                               | ✅     | 60 fps medidos (p95 17,2 ms), también el primer giro tras reposo                                                                    |
| Sonidos sincronizados                             | ✅     | Mediana 9,2 ms, máx. 17,4 ms, 100 % ≤ 50 ms (programación; no medido acústicamente)                                                 |
| Audio silenciable, animación omitible             | ✅     | Cabecera / Ajustes; botón y Esc                                                                                                     |
| Estadísticas verificadas, faltantes identificadas | ✅     | DATA_SOURCES.md; `null` + avisos; modos se desactivan sin datos                                                                     |
| Preferencias persistentes                         | ✅     | e2e (recarga)                                                                                                                       |
| Resultados compartibles                           | ✅     | e2e: el enlace reproduce los 10 Pokémon exactos                                                                                     |
| Funciona desde 320 px, sin scroll horizontal      | ✅     | e2e en 10 anchos                                                                                                                    |
| Sin errores de consola relevantes                 | ✅     | e2e                                                                                                                                 |
| Sin problemas críticos de accesibilidad           | ✅     | axe 100; lectores de pantalla pendientes                                                                                            |
| Pruebas pasan, proyecto compila                   | ✅     | 91 unitarias, 22 estadísticas, 20 e2e; `npm run build`                                                                              |
| Limitaciones documentadas                         | ✅     | TASKS.md, informes                                                                                                                  |

## Las 15 preguntas

1. **¿Se entiende en cinco segundos?** Probablemente sí: titular, subtítulo «10 Pokémon. 2 equipos», máquina visible y un único CTA. Sin test con usuarios.
2. **¿El CTA destaca?** Sí: único botón sólido de color; si queda bajo el pliegue aparece anclado abajo.
3. **¿El arte de Pokémon es protagonista?** Sí desde el 26 nov 2026: cada tarjeta muestra el render oficial de Pokémon UNITE sobre una luz del color del equipo, con número de Pokédex e icono de rol. Riesgo: se usa sin licencia (ver ASSET_LICENSES.md).
4. **¿Parece un videojuego competitivo?** Sí: cabina oscura, paneles por equipo, hexágono VS, paradas escalonadas, revelación por equipo.
5. **¿Movimiento físico convincente?** Aceleración progresiva, crucero, frenado con ligero rebote mecánico, desenfoque proporcional a la velocidad y paradas en cascada.
6. **¿El sonido coincide?** Sí según la medición de programación; falta una verificación con micrófono/cámara.
7. **¿Agradable tras muchas generaciones?** 4,5 s, omitible, modo rápido e instantáneo; sonidos cortos y consonantes, limitador. Sin estudio con usuarios.
8. **¿Funciona en móviles?** Diseño específico (cuadrícula 2×2 de modos, hoja de acciones táctil, CTA anclado); rendimiento móvil simulado mediana 88. No probado en dispositivos físicos.
9. **¿Motivos reales para volver?** Desafío diario, 20 modos, favoritos, historial; sin rachas. El cierre del juego (23 mar 2027) limita el horizonte.
10. **¿Identidad propia?** Sí (marca, emblemas, sonido sintetizado propio).
11. **¿El usuario conserva el control?** Sí: modos, personalizado, bloqueos, cambio individual, intercambio, exclusiones, velocidad, sonido, movimiento, omitir.
12. **¿Rendimiento adecuado?** Escritorio 100; móvil 88 (mediana); JS inicial 130 KB gzip; LCP 0,8 s.
13. **¿Datos fiables?** Trazables y con limitaciones visibles. Débiles: no hay captura exacta de octubre; torneos = solo Worlds 2026; carriles y dificultad son de terceros.
14. **¿Fácil de mantener?** TypeScript estricto, motores sin DOM, scripts de importación/validación, 133 pruebas, documentación.
15. **¿Preparado para crecer?** Registro de modos, snapshots por periodo, i18n tipado, pipeline de arte, capa de analítica y almacenamiento desacopladas.
