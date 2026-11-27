# Rediseño de la landing — F.R.A.M.E. (27 nov 2026)

Aplicación de dos skills al proyecto existente:

- **Landing Builder F.R.A.M.E.** (Fundación, Render, Animación, Montaje, Entrega): identidad, copy y
  prompts de medios.
- **MotionSites Web Builder**: partir de **un** diseño de referencia real, hacerlo propio,
  construirlo **dentro** del proyecto y revisarlo con capturas.

Referencia elegida (aportada por el propietario): **Smoothie Slider** («Blendy»), diseño gratuito de
MotionSites — <https://motionsites.ai/?prompt=smoothie-slider>. De ella se conserva:

- la estructura: color plano a pantalla completa por «sabor», palabra gigante blanca detrás del
  sujeto y piezas flotantes a varias profundidades (dos desenfocadas en las esquinas);
- la firma: cortina medida de 970 ms con paralaje por capas.

No se usa ningún medio, texto ni marca de la referencia.

## 1. Brand identity (Fundación)

- **Nombre**: UNITE Spin (sin cambios; la revisión de marca sigue pendiente, ver TASKS.md).
- **Posicionamiento**: equipos 5 vs 5 al azar para partidas personalizadas de Pokémon UNITE, con
  roles reales (no etiquetas oficiales).
- **Voz y tono**: directo, de jugador a jugador; frases cortas y concretas, sin promesas que no
  se puedan comprobar.
- **Paleta**: un color pastel plano por modo y tinta oscura para el texto pequeño. El blanco solo
  se usa en la palabra decorativa gigante.

  | Uso                      | Hex     | Contraste de la tinta #1B1530 |
  | ------------------------ | ------- | ----------------------------- |
  | Equilibrado (lila)       | #C2B0DC | 8,8:1                         |
  | Caos (rosa)              | #F2AFC0 | 9,8:1                         |
  | Meta (mantequilla)       | #F3DA8A | 12,7:1                        |
  | Por rol / diario (menta) | #B4D58A | 10,7:1                        |
  | Reto / Espejo (cielo)    | #B3D2EC | 11,2:1                        |
  | Temáticos (melocotón)    | #F5C4A1 | 11,1:1                        |
  | Tinta / CTA              | #1B1530 | —                             |
  | Máquina (objeto oscuro)  | #0B0F19 | — (conserva sus tokens)       |

  Texto secundario #332A4B ≥ 6,7:1 y terciario #42395A ≥ 5,4:1 en todos los colores (calculado; test
  `tests/unit/stage.test.ts`). El blanco sobre pastel (1,4–2:1) solo se usa en la palabra
  decorativa. Blanco sobre el CTA de tinta: 17,6:1.
  Los acentos de equipo morado (#8B5CF6) y naranja (#F59E0B) viven solo dentro de la máquina.

- **Tipografía**: Space Grotesk 700 para la palabra gigante, los títulos y el CTA; Inter para el
  texto. No se añade ninguna familia más (no hay coste de carga).
- **Estética**: póster editorial a pantalla completa. Un color, una palabra y un Pokémon real en el
  centro, con aire generoso. La máquina oscura se apoya sobre el color como un objeto con sombra de
  suelo.

## 2. Copy

- **H1** (abajo a la izquierda): «Equipos al azar, roles reales.» / «Para tus partidas
  personalizadas de Pokémon UNITE.»
- **Palabra gigante**: el modo (Equilibrado, Caos, Meta, Espejo…); su descripción corta va sobre
  el CTA.
- **CTA**: «Generar equipos» (luego «Generar de nuevo»).
- **Navegación**: las pestañas son los modos destacados más «Más modos»; a la derecha, sonido,
  idioma y ajustes. Abajo a la derecha, «01 / 03» con flechas.
- **Omitido a propósito**:
  - Testimonios: serían inventados.
  - Precios: la herramienta es gratuita.
  - Sección de «problema/solución»: el escenario y la máquina ya lo muestran.

## 3–5. Medios (Render)

**Decisión**: no se generan imágenes ni vídeo. El sujeto de cada escena es el arte oficial ya
incluido por decisión del propietario: recortes WebP transparentes de 200, 384 y 640 px elegidos
con `srcset`. La rejilla de la referencia se sustituye por recortes individuales.

Generar personajes de Pokémon con IA crearía obras derivadas sin licencia, y además tendría coste.
Si en el futuro se quiere un fondo animado sin personajes, estos son los prompts (no ejecutados):

- **Imagen 1 (fotograma inicial, 16:9)**: _Flat pastel lilac (#C2B0DC) seamless studio void, soft
  overhead light, a faint circular arena floor in slightly darker lilac at the lower centre with a
  very soft contact shadow, a few out-of-focus pastel orbs drifting near the corners, large empty
  centre for a cut-out subject and a giant headline, no characters, no text, no logos, 2K, calm
  premium editorial look._
- **Imagen 2 (fotograma final, con Imagen 1 como referencia)**: _the same scene a moment later:
  identical palette, light and camera; the orbs have drifted a few percent clockwise and the light
  has shifted subtly to the right._
- **Transición (Seedance, 7 s, cámara fija, sin audio)**: _locked camera, only the soft orbs drift
  and the light breathes gently, nothing enters or leaves the frame, seamless and calm, designed to
  play as a ping-pong loop, 16:9._

## 6. Montaje (en el código, no en Claude Design)

Construido dentro del proyecto (React 19 + Tailwind 4), no como HTML suelto:

- `src/components/hero/HeroStage.tsx`
- `src/features/hero/stage.ts` (marco de diseño, paleta y curva de la cortina)
- `src/features/hero/cast.ts` (quién aparece en cada escena)
- `src/styles/stage.css`

Detalles en DESIGN_SYSTEM.md § Escenario.

- **Escena por modo**, con un elenco elegido por datos y nunca a mano:
  - Equilibrado: los Pokémon más jugados en torneos de cada rol funcional (un equipo real de jungla,
    tanque, apoyo, tirador y luchador).
  - Meta: por potencia competitiva.
  - Caos: sorteo fijo con semilla.
  - El resto de modos: su propio _pool_.
- **Movimiento**:
  - entrada coreografiada en CSS sobre el HTML prerenderizado;
  - cortina de 970 ms con paralaje por capas;
  - paralaje con el puntero;
  - flotación de cada pieza;
  - barajado en reposo: cada 2,9 s una pieza cambia por otra del mismo pool (la idea de la
    herramienta: el azar);
  - «boop» al tocar una pieza;
  - sin grano ni sombras con filtro: se probaron y se quitaron por coste de pintado en móviles.
- **Sonido** (sintetizado, original, sin idioma de casino):
  - barrido de aire que acompaña la cortina, en el sentido del cambio;
  - aterrizaje con campanilla pentatónica;
  - «pop» al tocar.

  Todo respeta el silencio y el desbloqueo por gesto.

- **Propósito**: el CTA del escenario inicia la tirada y lleva la máquina a la vista. Sobre la
  máquina, una barra con el modo activo permite cambiarlo sin volver arriba.

## 7. Entrega

Verificación y capturas: ver el resumen de la sesión y `docs/screenshots/` (auditoría visual
regenerada).
