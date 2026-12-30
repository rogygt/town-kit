// Simple things made of blocks: everything in the town is built from these few functions.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { V3 } from "./film";

export const degrees = THREE.MathUtils.degToRad;

/** A picture painted with code. All faces, signs and paving stones are made like this, there are no image files. */
export const paint = (width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 16;
  return picture;
};

const shared = new Map<string, THREE.MeshStandardMaterial>();
/** A plain matte color. The same color gives the same material, that keeps the town fast. */
export const plain = (color: string, rough = 0.7) => {
  const key = color + rough;
  if (!shared.has(key)) shared.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough }));
  return shared.get(key)!;
};

/** A block with soft edges: width, height, depth in meters. Its middle is the origin. */
export const block = (w: number, h: number, d: number, color: string | THREE.Material | THREE.Material[], round = 0.04) => {
  const edge = Math.min(round, w / 2.01, h / 2.01, d / 2.01);
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, edge), typeof color === "string" ? plain(color) : color);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

/** Puts something somewhere: at(chair(), [1, 0, -2], 90) */
export const at = <T extends THREE.Object3D>(thing: T, place: V3, turn = 0, size = 1) => {
  thing.position.set(...place);
  thing.rotation.y = degrees(turn);
  thing.scale.setScalar(size);
  return thing;
};

/** Several things as one */
export const group = (...parts: THREE.Object3D[]) => new THREE.Group().add(...parts);

/** Glues everything that never moves together, one piece per material. A street of 1,000 blocks becomes about 30 pieces. */
export const glue = (source: THREE.Object3D) => {
  source.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>(), result = new THREE.Group();
  source.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return;
    const g: THREE.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    byMaterial.set(o.material, [...(byMaterial.get(o.material) ?? []), g.applyMatrix4(o.matrixWorld)]);
  });
  for (const [material, list] of byMaterial) {
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.castShadow = mesh.receiveShadow = true;
    result.add(mesh);
  }
  return result;
};

// ---- a few finished things ----
export const chair = (color = "#d9763c") =>
  group(
    at(block(0.72, 0.09, 0.66, color), [0, 0.4, 0]),
    at(block(0.72, 0.8, 0.09, color), [0, 0.84, -0.33]),
    ...[-0.3, 0.3].flatMap((x) => [-0.26, 0.26].map((z) => at(block(0.08, 0.4, 0.08, "#8a4a26", 0.02), [x, 0.19, z]))),
  );
export const table = (length = 3, color = "#f4e3c4") =>
  group(
    at(block(length, 0.08, 1, color), [0, 0.72, 0]),
    ...[-1, 1].flatMap((x) => [-0.38, 0.38].map((z) => at(block(0.1, 0.7, 0.1, "#b88652", 0.02), [x * (length / 2 - 0.15), 0.35, z]))),
  );
export const cup = (color = "#ffffff") => group(at(block(0.13, 0.15, 0.13, color, 0.03), [0, 0.075, 0]), at(block(0.02, 0.08, 0.07, color, 0.01), [0.08, 0.08, 0]));
export const plate = (food?: string) =>
  group(at(block(0.32, 0.03, 0.32, "#ffffff", 0.014), [0, 0.015, 0]), ...(food ? [0, 1, 2].map((i) => at(block(0.22, 0.04, 0.22, food, 0.018), [0, 0.05 + i * 0.042, 0], i * 14)) : []));
export const box = (color = "#cf9a5c", size = 0.5) => group(at(block(size, size * 0.8, size, color, 0.03), [0, size * 0.4, 0]), at(block(size * 0.2, size * 0.81, size * 1.01, "#f1d9a8", 0.01), [0, size * 0.405, 0]));
/** A music note that glows a little, for example for somebody who whistles */
export const note = (color = "#ffffff") => {
  const paintIt = new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.35 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), paintIt), flag = block(0.12, 0.045, 0.04, paintIt, 0.02);
  head.scale.set(1.15, 0.8, 0.6);
  head.rotation.z = 0.35;
  flag.rotation.z = -0.7;
  flag.position.set(0.115, 0.26, 0);
  return group(head, at(block(0.024, 0.3, 0.03, paintIt, 0.01), [0.072, 0.15, 0]), flag);
};
/** A sign with your own words */
export const sign = (words: string, color = "#ffd15c", ink = "#2b2230", width = 1.3) => {
  const face = paint(1024, 512, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 1024, 512);
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "middle";
    let size = 230;
    do c.font = `900 ${(size -= 6)}px "Arial Black", Arial, sans-serif`;
    while (c.measureText(words).width > 880 && size > 40);
    c.fillText(words, 512, 270);
  });
  const front = new THREE.MeshStandardMaterial({ map: face, roughness: 0.7 }), side = plain(color);
  return group(at(block(0.1, 1.2, 0.1, "#8a5a34", 0.02), [0, 0.6, -0.06]), at(block(width, width / 2, 0.08, [side, side, side, side, front, side], 0.03), [0, 1.2 + width / 4, 0]));
};

/** One shoe. It stands on y = 0, the toe points to +z. */
export const shoe = (color: string) => {
  const c = new THREE.Color(color), light = c.r + c.g + c.b > 2.2, sole = light ? "#ff8a5c" : "#ffffff";
  return group(
    at(block(0.3, 0.045, 0.352, sole, 0.02), [0, 0.0225, 0.02]),
    at(block(0.284, 0.08, 0.17, color, 0.036), [0, 0.066, 0.104]), // toes
    at(block(0.264, 0.14, 0.2, color, 0.036), [0, 0.098, -0.042]), // heel
    at(block(0.19, 0.1, 0.13, "#3a2f3d", 0.045), [0, 0.123, -0.044]), // the hole for the foot
    ...[0.075, 0.115].map((z) => at(block(0.13, 0.014, 0.02, sole, 0.006), [0, 0.107, z])), // laces
  );
};

/** A pair of shoes that can go for a walk without anybody in them. */
export class Shoes {
  root = new THREE.Group();
  private pair: THREE.Object3D[];
  constructor(color: string, size = 1) {
    this.pair = [0.145, -0.145].map((x) => at(shoe(color), [x, 0, 0]));
    this.pair.forEach((one) => (one.scale.x = 0.84));
    this.root.add(...this.pair);
    this.root.scale.setScalar(size);
  }
  /** way = meters they have walked, stride = meters for left and right together. The shoe in the air hops, the one on the ground stands still. */
  show(o: { at: V3; heading?: number; way?: number; stride?: number }) {
    const stride = o.stride ?? 0.6;
    this.root.visible = true;
    this.root.position.set(...o.at);
    this.root.rotation.y = degrees(o.heading ?? 0);
    const turn = ((o.way ?? 0) / stride) * 2 * Math.PI;
    this.pair.forEach((one, i) => {
      const u = turn + i * Math.PI, up = o.way === undefined ? 0 : Math.max(0, Math.sin(u));
      one.position.y = (0.08 + 0.15 * stride) * up;
      one.position.z = -(o.way === undefined ? 0 : (stride / 4) * swing(u));
      one.rotation.x = -0.5 * up * Math.cos(u);
    });
    return this;
  }
  hide() {
    this.root.visible = false;
  }
}
/** Goes back at a steady speed while a foot is on the ground, and forward again while it is in the air: 1 to -1 to 1 */
export const swing = (u: number) => Math.asin(0.985 * Math.cos(u)) / Math.asin(0.985);
