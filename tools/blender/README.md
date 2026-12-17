# Modelar a Psyduck en Blender (kit de UNITE Spin)

Objetivo: un Psyduck en 3D que se parezca al de Pokémon UNITE **desde todos los lados**. Solo
existe una imagen oficial, el render frontal, así que la espalda y los lados tiene que decidirlos
una persona. La web ya está lista para recibirlo: en reposo muestra el render oficial y, al girarlo,
tu modelo.

## 1. Instalar Blender

- Blender es gratis y open source (GPL): <https://www.blender.org/download/>. Sirve la versión
  4.2 LTS o una más nueva.
- La licencia GPL cubre el programa, no lo que tú hagas con él: tu modelo es tuyo.
- Psyduck sigue siendo un personaje de Nintendo / Creatures / GAME FREAK / The Pokémon Company:
  el modelo es una obra derivada, igual que el arte (ver `ASSET_LICENSES.md`).

## 2. Preparar las referencias (ya hecho)

```
npm run build:figure3d -- --id psyduck
```

Genera en `assets-src/pokemon/3d/` (carpeta fuera de git):

- `psyduck-guide.glb`: la figura generada por IA, en color, de pie y mirando al frente.
- `psyduck-camera.json`: la cámara con la que se hizo el render oficial, ajustada por el script.
  Comprobado: a través de ella, la guía coincide con el render en un 97 %.

**La guía es solo referencia local.** Viene de Hunyuan3D-2, cuya licencia prohíbe mostrar sus
resultados en la UE, el Reino Unido y Corea del Sur. No la publiques ni la subas a ningún sitio.
Si copias su forma vértice a vértice, tu modelo hereda esa restricción. Úsala como lo que es: una
guía de proporciones sobre la que modelas a mano.

## 3. Abrir la escena

En Blender: espacio de trabajo **Scripting** → **Open** → `tools/blender/psyduck_setup.py` →
**Run Script**. O desde una terminal:

```
blender --python tools/blender/psyduck_setup.py
```

La escena se guarda en `assets-src/pokemon/3d/psyduck.blend`. Contiene:

| Colección     | Qué hay                                                                                             |
| ------------- | --------------------------------------------------------------------------------------------------- |
| `Referencias` | **Guía IA**: no seleccionable, para no moverla sin querer. **Cámara del render oficial**: con el render de fondo al 50 %. |
| `Modelo`      | Un cuerpo de partida (esfera con **Espejo** en X y **Suavizado**). Aquí va tu Psyduck.              |

Materiales listos para asignar, con los colores del render: **Amarillo**, **Crema**, **Negro** y
**Blanco ojo**.

Unidades: 1 metro = la altura de Psyduck. Los pies están en z = 0 y mira hacia −Y (la vista
frontal).

## 4. Modelar

Teclas útiles:

- `Numpad 1`: frente. `Numpad 3`: lado. `Ctrl+Numpad 1`: espalda. `Numpad 7`: arriba.
- `Numpad 0`: **la cámara del render**. Ahí tu modelo debe coincidir con el arte oficial que se
  ve de fondo.
- `Alt+Z`: vista translúcida, para ver la guía a través de tu modelo.
- En las propiedades de la guía puedes pasarla a **Wire** (alambre) para que moleste menos.

Las partes de Psyduck, según el render oficial y
[Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Psyduck_(Pok%C3%A9mon)):

- **Cuerpo**: con forma de pera. La barriga es ancha y baja; amarillo.
- **Cabeza**: grande y redonda, unida al cuerpo sin cuello marcado.
- **Pico**: ancho, plano y redondeado en la punta; crema. Sale del centro de la cara hacia
  delante.
- **Ojos**: grandes, blancos, con un contorno fino oscuro y pupilas pequeñas negras. Se pueden
  modelar como discos ligeramente hundidos o pintarlos en la textura.
- **Pelo**: tres mechones negros, gruesos y cortos, en la coronilla.
- **Brazos**: cortos, con las manos de tres dedos redondeados apoyadas en la cabeza. Es la pose
  del render: mantenla, así el paso del arte oficial a tu modelo en la web se nota menos.
- **Patas**: cortas, con pies palmeados de tres dedos; crema.
- **Cola**: corta y rechoncha, en la parte baja de la espalda; amarilla.

Método recomendado para empezar: modelado por subdivisión.

1. Parte de la esfera y ve sacando las formas con extrusiones y bucles. El **Espejo** hace las dos
   mitades a la vez.
2. Haz las partes sueltas (pico, mechones, patas) como objetos aparte dentro de `Modelo`.
3. Comprueba a menudo con `Numpad 0` contra el arte.

Para la web, unos 10.000–30.000 triángulos son suficientes.

## 5. Exportar

Cuando esté listo, abre y ejecuta `tools/blender/psyduck_export.py`. Exporta lo que haya en la
colección `Modelo` a `assets-src/pokemon/3d/psyduck-blender.glb`, con los modificadores aplicados y
+Y hacia arriba. Avisa a Claude y lo pondrá en el podio de la web con el giro, el salto y la vuelta
al frente que ya tiene.

## Estado (16 dic 2026, probado en Blender 4.2.16 LTS)

- `psyduck_setup.py` funciona y crea la escena con:
  - las colecciones;
  - la guía con sus colores, no seleccionable, con los pies en z = 0 y altura 1;
  - la cámara con el render de fondo;
  - el cuerpo con Espejo y Suavizado;
  - los cuatro materiales.
- Renderizada por Blender a través de su cámara, la guía coincide con el render oficial al
  **97,1 %**, igual que en three.js.
- `psyduck_export.py` exporta la colección `Modelo`: aplica el suavizado, conserva el material y
  sale con Y hacia arriba, legible por three.js.
