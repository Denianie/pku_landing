# Tareas

Actualizado: 26 nov 2026.

## Completadas

- [x] Investigación: roster (102, 5 fuentes), valoraciones oficiales, datos de clasificatorias (UNITE API) y torneos (Liquipedia), reglas de customs, términos de uso del arte, fin de servicio.
- [x] Proyecto React 19 + TS 6 + Vite 8 + Tailwind 4; ESLint, Prettier, Vitest, Playwright (Chrome local).
- [x] Catálogo versionado + validación + scripts de importación/validación (catálogo, stats, assets).
- [x] Motor de generación (20 modos), validador de restricciones, balanceScore con explicación.
- [x] AnimationEngine (máquina de estados, reloj maestro, omitir/cancelar/pestaña oculta) y línea de tiempo cinematográfica.
- [x] AudioEngine sintetizado y sincronizado; volumen, silencio, limitador.
- [x] UI completa (header, hero, modos, máquina, VS, CTA + CTA anclado, acciones, pie) y paneles (modos, ajustes, exclusiones, historial, favoritos, compartir, info, estadísticas, equilibrio, acciones de tarjeta).
- [x] Compartir: enlace con IDs, texto, Discord, WhatsApp, Web Share, PNG 1:1 y 1200×630.
- [x] i18n ES/EN, SEO (meta, OG, Twitter, JSON-LD, robots, sitemap con SITE_URL), prerender + hidratación, PWA, cabeceras de seguridad (Cloudflare/Netlify/Vercel).
- [x] Pruebas: 91 unitarias, simulación estadística (19 modos × 2 000), 20 e2e (flujo, persistencia, almacenamiento corrupto, idioma, movimiento reducido, desbordes, auditoría visual, sincronía A/V).
- [x] Auditoría visual ×2 (320/390/768/960/1440) con correcciones: contraste, objetivos táctiles, nombres largos, desborde del modal de compartir, CTA bajo el pliegue, etiqueta de equilibrio truncada.
- [x] Rendimiento: tirones del primer giro diagnosticados con trazas y resueltos (precalentamiento GPU); móvil 66 → 88.
- [x] Artwork de los 102 Pokémon (WikiDex 97 + pokemonunite.jp 5, banner recortado), WebP 640/384 px, precarga acotada con emblema de respaldo, imagen para compartir con arte, avisos de derechos (por decisión del propietario).
- [x] Corrección: «Omitir» pulsado durante la preparación ahora resuelve la tirada al instante.
- [x] **Equilibrio por roles funcionales** (26 nov 2026): histórico completo de torneos (2 975 partidas, 2022–2026, Liquipedia), roles reales aprendidos con EM y validados fuera de muestra (2026), 20 pseudo-roles detectados (Urshifu, Scizor, Pawmot… juegan de jungla; Vaporeon de apoyo; Mr. Mime y Wigglytuff de tanque; Greedent de luchador). Equilibrado usa jungla/tanque/apoyo/tirador/luchador reales; regla de composición (nunca dos junglas ni ninguna) con guarda durante el relleno; balanceScore con coherencia de composición, fuerza (clasificatorias + torneos), inicio de partida y tope a 45 si solo un equipo tiene un conflicto crítico; panel «Cómo juega cada equipo».
- [x] Investigación por Pokémon (102): inicio de partida, farmeo, picos, movilidad, si el rol engaña — `docs/research/pokemon-playstyle.md`.
- [x] Actualización diaria: `npm run update:daily` + workflow de GitHub Actions (inactivo hasta que exista el repositorio).

## Pendientes

- [x] Optimización del arte en giro (variante de 200 px, celdas ocultas al aterrizar, sombra sin filtro): giros 2–5 con 0–2 frames > 25 ms (antes 1–6).
- [ ] Primer giro tras cargar: 7–13 frames > 25 ms en la fase de revelado (rasterizado de GPU; causa exacta sin aislar).
- [ ] **Retirar el arte** si el titular lo solicita (procedimiento en ASSET_LICENSES.md); idealmente, normalizar el tamaño visual por Pokémon (`--art-scale`).
- [ ] **Revisar nombre y dominio** («UNITE» es parte de una marca registrada) antes de publicar.
- [ ] Despliegue (requiere autorización y cuenta): ver `docs/DEPLOYMENT.md`.
- [ ] Pruebas manuales con NVDA / VoiceOver / TalkBack.
- [ ] Pruebas en móviles físicos de gama media; INP de campo (RUM) si se activa analítica.
- [ ] Verificación acústica de la sincronía (micrófono + cámara rápida).
- [ ] Rendimiento móvil simulado ≥ 90 de forma estable (mediana actual 88): prerender por idioma (`/en/` con hreflang), aligerar la hidratación.
- [ ] Traducciones PT / JA / FR (la arquitectura las admite; los nombres JA del catálogo ya existen).
- [ ] Proveedor de analítica con consentimiento (la capa de eventos ya está instrumentada).
- [ ] Nuevos snapshots competitivos cuando se publiquen (UNITE API semanal; Aeos Crown 2027 desde el 5 dic 2026) — ahora automático con `npm run update:daily` una vez programado.
- [x] **Actualización diaria programada** (26 nov 2026): tarea local de Windows «UNITE Spin - actualizacion diaria», 08:00 cada día (`scripts/daily-update.cmd`, log en `logs/daily-update.log`). Solo actualiza y compila en local.
- [ ] Publicar los datos diarios en la web: requiere desplegar (y, si se quiere automático, el workflow de GitHub Actions); decisión pendiente del propietario.
- [ ] Las guías usadas (Game8, GameWith) son anteriores al parche del 12 nov 2026: repetir la investigación de guías cuando se actualicen (`docs/research/playstyle.research.json`).
- [ ] Revisar a mano los Pokémon con pocas partidas profesionales (Reshiram, Solgaleo, Morpeko, Toxtricity, Flareon, Jolteon): su rol funcional depende del _prior_ (kit + guías).

## Bloqueadas

- [ ] Captura de clasificatorias de **octubre exacto 2026**: no existe en UNITE API ni en Wayback (se usa 2–9 nov, mismo parche).
- [ ] Datos de regionales ago–oct 2026: Liquipedia no tiene picks/bans registrados.
- [ ] Licencia del arte oficial: no existe; se usa sin licencia por decisión del propietario (ver ASSET_LICENSES.md).
