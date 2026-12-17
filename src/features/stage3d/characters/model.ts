import {
  BufferAttribute,
  BufferGeometry,
  Euler,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  Texture,
  Vector3,
} from 'three';
import { decodeFigure } from './figure-format';
import type { CharacterRig } from './relief';

/**
 * A full 3D figure (2026-12-16, the owner wanted to play with Psyduck and see its back): a shape
 * generated from the official UNITE render, painted by `scripts/build-figure3d.ts` — the render
 * itself where the render's camera saw the surface, each part's colour (yellow body, cream bill and
 * feet, black hair) everywhere else. It turns all the way round. Worker-side (fetch +
 * createImageBitmap); the render is the same `<id>.webp` the 2D stage shows.
 */

export interface ModelSpec {
  id: string;
  /** Height in design px (the 2D centre piece's box, CENTER.w). */
  box: number;
}

export interface Model {
  rig: CharacterRig;
  material: MeshStandardMaterial;
  /** Where its origin falls on the render (UV), to line it up with the relief. */
  anchor: [number, number];
  dispose(): void;
}

/**
 * The part colour and the official render, mixed by the per-vertex art weight (colour alpha); the
 * render keeps its own light (it glows at 0.8, as the reliefs do) and the plain colour glows a
 * little less, so the lights shape the sides and the back. Vertex colours are stored in sRGB.
 */
function figureMaterial(art: Texture): MeshStandardMaterial {
  // matte, like the render (a shinier surface read as plastic)
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.artMap = { value: art };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vArtUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvArtUv = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D artMap;\nvarying vec2 vArtUv;\nfloat artW = 0.0;',
      )
      .replace(
        '#include <color_fragment>',
        `vec4 artC = texture2D(artMap, vArtUv);
        artW = vColor.a * smoothstep(0.85, 1.0, artC.a);
        diffuseColor.rgb = mix(pow(vColor.rgb, vec3(2.2)), artC.rgb, artW);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance = diffuseColor.rgb * mix(0.62, 0.8, artW);',
      );
  };
  m.customProgramCacheKey = () => 'figure3d';
  return m;
}

/** Loads `figUrl` (the painted shape) and `artUrl` (the official render) into a figure. */
export async function loadModel(figUrl: string, artUrl: string, spec: ModelSpec): Promise<Model> {
  const [figBuf, artBlob] = await Promise.all([
    fetch(figUrl).then((r) => {
      if (!r.ok) throw new Error(`${figUrl}: ${r.status}`);
      return r.arrayBuffer();
    }),
    fetch(artUrl).then((r) => r.blob()),
  ]);
  const fig = decodeFigure(figBuf);
  const bitmap = await createImageBitmap(artBlob, { premultiplyAlpha: 'none' });

  const geometry = new BufferGeometry();
  // the file is in units of the figure's height, feet on y = 0, facing the viewer as in the render
  const k = spec.box;
  for (let i = 0; i < fig.position.length; i++) fig.position[i] = fig.position[i]! * k;
  geometry.setAttribute('position', new BufferAttribute(fig.position, 3));
  geometry.setAttribute('color', new BufferAttribute(fig.color, 4, true));
  geometry.setAttribute('uv', new BufferAttribute(fig.uv, 2, true));
  geometry.setIndex(new BufferAttribute(fig.index, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  const texture = new Texture(bitmap);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  const material = figureMaterial(texture);
  const body = new Mesh(geometry, material);
  // it stands at the render's angle (seen from above and a little aside, like the official art), so
  // at rest the stage shows what the render shows — not the underside of the bill — and the
  // visitor's turn spins it on its own turntable inside that tilt
  const tilt = new Group();
  tilt.rotation.copy(new Euler((fig.header.pitch * Math.PI) / 180, 0, (fig.header.roll * Math.PI) / 180, 'ZXY'));
  const turntable = new Group();
  turntable.add(body);
  tilt.add(turntable);
  // tilted, its lowest point would sink into the podium: lift it until it touches
  tilt.updateMatrix();
  const m4 = new Matrix4().copy(tilt.matrix);
  const p = new Vector3();
  let low = 0;
  for (let i = 0; i < fig.position.length; i += 3) {
    p.set(fig.position[i]!, fig.position[i + 1]!, fig.position[i + 2]!).applyMatrix4(m4);
    low = Math.min(low, p.y);
  }
  tilt.position.y = -low;
  const root = new Group();
  root.add(tilt);
  return {
    rig: { root, body, turns: true, turntable },
    material,
    anchor: fig.header.anchor ?? [0.5, 1],
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
      bitmap.close();
    },
  };
}
