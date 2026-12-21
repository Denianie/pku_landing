import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  Vector3,
} from 'three';
import { mix } from './layout';

/**
 * The snow on the podium's rim (Christmas, features/hero/xmas.ts): one continuous mantle, modelled —
 * it lies wider at the back, swells and thins as it goes round, hangs over the edge in soft lobes of
 * uneven length — with the light and the outline of the sculpted figures. (Owner, 2026-12-19: the
 * earlier flattened white balls looked like solid shapes, and the snow «también debe tener el mismo
 * arte que los Pokémon».)
 */

const AROUND = 420;
const ACROSS = 26;

/** Smooth noise around a circle, −1…1, that closes on itself. */
const ringNoise = (seed: number, waves: number) => {
  const v = Array.from({ length: waves }, (_, i) => {
    const s = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  });
  return (a: number) => {
    const t = (((a / (Math.PI * 2)) % 1) + 1) % 1;
    const p = t * waves;
    const i = Math.floor(p);
    const f = p - i;
    const u = f * f * (3 - 2 * f);
    return v[i % waves]! * (1 - u) + v[(i + 1) % waves]! * u;
  };
};

export interface RimShape {
  /** How far the snow reaches in over the podium's top, its crest, its overhang and its lobes. */
  width(a: number): number;
  height(a: number): number;
  over(a: number): number;
  hang(a: number): number;
}
/** Angles: 0 to the visitor's right, π/2 towards the visitor. */
export function rimShape(): RimShape {
  const w1 = ringNoise(1, 9);
  const w2 = ringNoise(2, 23);
  const h1 = ringNoise(3, 13);
  const h2 = ringNoise(4, 31);
  const o1 = ringNoise(5, 17);
  const d1 = ringNoise(6, 27);
  const d2 = ringNoise(7, 11);
  return {
    width: (a) => 36 - 15 * Math.sin(a) + 17 * w1(a) + 7 * w2(a),
    height: (a) => 10.5 - 2 * Math.sin(a) + 4 * h1(a) + 2 * h2(a),
    over: (a) => 5.2 + 2 * o1(a),
    hang: (a) => 4.5 + 10.5 * Math.pow(Math.max(0, 0.5 + 0.5 * d1(a)), 1.8) + 1.8 * d2(a),
  };
}

/** The mantle's cross-section at an angle: from its inner edge, over the crest, to under the lobe. */
export function rimSection(s: RimShape, R: number, a: number): [r: number, y: number][] {
  const w = s.width(a);
  const h = s.height(a);
  const o = s.over(a);
  const d = s.hang(a);
  const key: [number, number][] = [
    [R - w, -0.6],
    [R - w * 0.86, h * 0.3],
    [R - w * 0.58, h * 0.68],
    [R - w * 0.26, h * 0.97],
    [R + 1, h * 0.92],
    [R + o * 0.8, h * 0.42],
    [R + o, -d * 0.38],
    [R + o * 0.86, -d * 0.86],
    [R + o * 0.3, -d],
    [R - 2.5, -d * 0.6],
  ];
  // Catmull-Rom through the key points
  const at = (i: number) => key[Math.max(0, Math.min(key.length - 1, i))]!;
  return Array.from({ length: ACROSS }, (_, j) => {
    const p = (j / (ACROSS - 1)) * (key.length - 1);
    const i = Math.min(key.length - 2, Math.floor(p));
    const t = p - i;
    const f = (k: 0 | 1) => {
      const [a0, a1, a2, a3] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
      return (
        0.5 *
        (2 * a1 +
          (a2 - a0) * t +
          (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t +
          (3 * a1 - a0 - 3 * a2 + a3) * t * t * t)
      );
    };
    return [f(0), f(1)];
  });
}

const VERTEX = /* glsl */ `
attribute float shade;
varying vec3 vN;
varying float vShade;
void main() {
  vN = normalMatrix * normal;
  vShade = shade;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
/* The figures' light (scripts/xmas-sculpt/render.ts), so the podium's snow is made of the same stuff:
   a broad gradient into cool shade, light from the floor, a wide cream rim inside the silhouette. */
const FRAGMENT = /* glsl */ `
uniform vec3 sun;
varying vec3 vN;
varying float vShade;
const vec3 SNOW = vec3(0.85, 0.885, 0.97);
const vec3 SHADE = vec3(0.36, 0.36, 0.56);
const vec3 LIGHT = vec3(0.98, 0.94, 0.9);
const vec3 BOUNCE = vec3(0.16, 0.14, 0.22);
const vec3 RIM = vec3(1.0, 0.94, 0.82);
const vec3 BACK = vec3(0.6502, 0.6921, -0.3146);
void main() {
  vec3 n = normalize(vN);
  float ao = vShade;
  float wrapped = max(0.0, (dot(n, sun) + 0.38) / 1.38);
  float lit = smoothstep(0.06, 0.86, wrapped * (0.4 + 0.6 * ao));
  float up = 0.5 + 0.5 * n.y;
  vec3 dark = pow(SNOW, vec3(1.22)) * SHADE * 1.28;
  vec3 c = mix(dark, SNOW * LIGHT, lit) * (0.72 + 0.28 * ao);
  c += SNOW * (1.0 - up) * BOUNCE * ao;
  float rim = smoothstep(0.42, 0.9, 1.0 - max(0.0, n.z))
    * (0.2 + 0.8 * smoothstep(-0.1, 0.62, dot(n, BACK)))
    * (0.15 + 0.85 * ao * ao) * (0.25 + 0.75 * smoothstep(0.1, 0.5, up));
  // (seen almost edge-on, the flat top would be all rim)
  c = mix(c, RIM, min(0.95, rim) * 0.32);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
/**
 * The thin ochre-to-brown outline: the mantle's back faces, pushed out a little. Only around the
 * outside, and it fades at the front, where the snow meets the floor and the mode's text.
 */
const LINE_VERTEX = /* glsl */ `
varying float vFront;
varying float vOut;
void main() {
  vFront = position.z;
  vOut = dot(normalize(position.xz), normal.xz) + 0.6 * max(0.0, normal.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * 1.5, 1.0);
}`;
const LINE_FRAGMENT = /* glsl */ `
varying float vFront;
varying float vOut;
void main() {
  if (vOut < 0.05) discard;
  vec3 ochre = vec3(0.584, 0.254, 0.027);
  vec3 brown = vec3(0.138, 0.042, 0.016);
  gl_FragColor = vec4(mix(ochre, brown, smoothstep(-160.0, 150.0, vFront)), 1.0 - smoothstep(70.0, 150.0, vFront));
  #include <colorspace_fragment>
}`;

export interface SnowRim {
  group: Group;
  /** The mode's colour: the contact shadow takes its deep tone. */
  setColor(slide: string): void;
  dispose(): void;
}

/** `R`: the podium's top radius; y = 0 is its top surface. `sun`: the decor's light direction. */
export function createSnowRim(R: number, sun: Vector3): SnowRim {
  const shape = rimShape();
  const position = new Float32Array(AROUND * ACROSS * 3);
  const shade = new Float32Array(AROUND * ACROSS);
  const index: number[] = [];
  const bump1 = ringNoise(11, 47);
  const bump2 = ringNoise(12, 83);
  const contact: number[] = [];
  const contactColor: number[] = [];
  for (let i = 0; i < AROUND; i++) {
    const a = (i / AROUND) * Math.PI * 2;
    const section = rimSection(shape, R, a);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    section.forEach(([r, y], j) => {
      const s = j / (ACROSS - 1);
      // small lumps, none at the edges
      const lump = Math.sin(Math.PI * s);
      const dy = lump * (0.9 * bump1(a + s * 0.21) + 0.55 * bump2(a - s * 0.13));
      const k = (i * ACROSS + j) * 3;
      position[k] = cos * r;
      position[k + 1] = y + dy;
      position[k + 2] = sin * r;
      // open sky on the crest, less light at the inner edge and under the lobes
      shade[i * ACROSS + j] =
        Math.min(1, 0.45 + s * 4) * (s < 0.62 ? 1 : 1 - 0.75 * ((s - 0.62) / 0.38));
      if (j < ACROSS - 1) {
        const p = i * ACROSS + j;
        const q = ((i + 1) % AROUND) * ACROSS + j;
        index.push(p, q, p + 1, q, q + 1, p + 1);
      }
    });
    const r = R - shape.width(a);
    contact.push(cos * (r + 3), 0.35, sin * (r + 3), cos * (r - 9), 0.35, sin * (r - 9));
    contactColor.push(1, 1, 1, 0.42, 1, 1, 1, 0);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('shade', new BufferAttribute(shade, 1));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { sun: { value: sun.clone().normalize() } },
  });
  const line = new ShaderMaterial({
    vertexShader: LINE_VERTEX,
    fragmentShader: LINE_FRAGMENT,
    side: BackSide,
    transparent: true,
    depthWrite: false,
  });

  // a soft contact shadow where the snow ends on the podium's top
  const ring = new BufferGeometry();
  ring.setAttribute('position', new BufferAttribute(new Float32Array(contact), 3));
  ring.setAttribute('color', new BufferAttribute(new Float32Array(contactColor), 4));
  const ringIndex: number[] = [];
  for (let i = 0; i < AROUND; i++) {
    const p = i * 2;
    const q = ((i + 1) % AROUND) * 2;
    ringIndex.push(p, p + 1, q, q, p + 1, q + 1);
  }
  ring.setIndex(ringIndex);
  const soft = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });

  const group = new Group();
  const shadow = new Mesh(ring, soft);
  shadow.renderOrder = 1;
  group.add(new Mesh(geometry, line), new Mesh(geometry, material), shadow);
  return {
    group,
    setColor(slide) {
      soft.color.set(mix(slide, '#2A1B44', 0.5));
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      line.dispose();
      ring.dispose();
      soft.dispose();
    },
  };
}
