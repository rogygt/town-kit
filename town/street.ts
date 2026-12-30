// One street with houses on both sides and a switch for day and night. Behind the houses there is nothing: nobody ever sees it.
import * as THREE from "three";
import { ease } from "./film";
import type { V3 } from "./film";
import { at, block, degrees, glue, group, paint, plain } from "./things";

/** Random numbers that are the same every time. Never use Math.random in a film, every frame would look different. */
export const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export type StreetPlan = {
  /** another number gives another street */
  seed?: number;
  /** houses on each side */
  houses?: number;
  walls?: string[];
  roofs?: string[];
  trees?: string[];
  meadow?: string;
  paving?: string[];
  /** the tower at the end of the street */
  tower?: boolean;
};

const WALLS = ["#ff8f6b", "#ffd15c", "#5cc8b0", "#7aa7ff", "#f58fb5", "#b795f0", "#8fd36a", "#ff6f61"];
const ROOFS = ["#c2473d", "#5b4b8a", "#2f7f79", "#a35a2c", "#3e5fa8"];
const LEAVES = ["#4fb545", "#63c94d", "#3fa257", "#f2a03d"];
const CREAM = "#fff8ea";
/** Middle of the road to the front of the houses, in meters */
export const HOUSE_FRONT = 5.7;

export type Door = { side: "left" | "right"; at: V3; heading: number };

export class Street {
  root = new THREE.Group();
  /** All front doors, from near to far. Left is x < 0. */
  doors: Door[] = [];
  private sky: THREE.ShaderMaterial;
  private stars: THREE.ShaderMaterial;
  private light = new THREE.DirectionalLight("#fff0cf", 3.4);
  private around = new THREE.HemisphereLight("#e4f0ff", "#d8cdb4", 1.7);
  private windows = new THREE.MeshStandardMaterial({ color: "#6fb4ea", roughness: 0.2, emissive: "#ffbe5c", emissiveIntensity: 0 });
  private bulbs = new THREE.MeshStandardMaterial({ color: "#fff3d0", emissive: "#ffc56a", emissiveIntensity: 0 });
  private clouds = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#dcecff", emissiveIntensity: 0.55 });
  private moon = new THREE.Mesh(new THREE.SphereGeometry(13, 40, 28), new THREE.MeshBasicMaterial({ color: "#fff4cf", fog: false, transparent: true }));
  private lamps: THREE.PointLight[] = [];

  constructor(private scene: THREE.Scene, plan: StreetPlan = {}) {
    const { seed = 7, houses = 9, walls = WALLS, roofs = ROOFS, trees = LEAVES, meadow = "#6fcb4a", paving = ["#e7d9c0", "#dfcfb3", "#eee2cb", "#d8c6a6"], tower = true } = plan;
    const r = random(seed * 7919 + 13), still = new THREE.Group();
    r();

    // ---- sky: three colors for day, dusk and night, mixed by the switch ----
    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { n: { value: 0 } },
      vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform float n; varying vec3 p;
        void main(){
          float h = clamp(p.y * 1.5 + .04, 0., 1.);
          vec3 day = mix(vec3(.62, .86, 1.), vec3(.10, .42, .93), pow(h, .6));
          vec3 dusk = mix(vec3(1., .50, .36), vec3(.24, .16, .46), pow(h, .5));
          vec3 night = mix(vec3(.10, .13, .38), vec3(.012, .016, .085), pow(h, .55));
          gl_FragColor = vec4(n < .5 ? mix(day, dusk, n * 2.) : mix(dusk, night, n * 2. - 1.), 1.);
          #include <colorspace_fragment>
        }`,
    });
    const place = new Float32Array(2600 * 3), size = new Float32Array(2600), s = random(9);
    for (let i = 0; i < 2600; i++) {
      const a = s() * 2 * Math.PI, h = 0.05 + 0.95 * s(), q = Math.sqrt(1 - h * h * 0.98);
      place.set([Math.cos(a) * q * 380, h * 372, Math.sin(a) * q * 380], i * 3);
      size[i] = 4 + 15 * s() ** 6;
    }
    const dots = new THREE.BufferGeometry();
    dots.setAttribute("position", new THREE.BufferAttribute(place, 3));
    dots.setAttribute("size", new THREE.BufferAttribute(size, 1));
    this.stars = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: { n: { value: 0 }, scale: { value: 1 } },
      vertexShader: "attribute float size; uniform float scale; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = max(1.5, size * scale); }",
      fragmentShader: "uniform float n; void main(){ float a = smoothstep(1., 0., length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(1., .96, .86, a * a * n); }",
    });
    this.moon.position.set(36, 118, -300);
    const cloudBlocks = new THREE.Group();
    for (const [x, y, k] of [[-23, 47, 0.52], [7, 66, 0.34], [-15, 58, 0.36], [34, 40, 0.5], [-44, 60, 0.6]]) {
      const one = new THREE.Group(), count = 4 + Math.floor(r() * 2);
      for (let j = 0; j < count; j++) one.add(at(block(7 + r() * 6, 3.4 + r() * 2.6, 6, this.clouds, 1.6), [(j - count / 2) * 5, r() * 2.4, r() * 4]));
      cloudBlocks.add(at(one, [x, y, -150], 0, k));
    }
    const farClouds = glue(cloudBlocks);
    farClouds.traverse((o) => (o.castShadow = false));
    this.root.add(new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), this.sky), new THREE.Points(dots, this.stars), this.moon, farClouds);
    scene.fog = new THREE.Fog("#bfe3ff", 45, 190);

    // ---- light: one lamp in the sky, sun by day and moon by night ----
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(4096, 4096);
    Object.assign(this.light.shadow.camera, { left: -26, right: 26, top: 30, bottom: -20, near: 1, far: 140 });
    this.light.shadow.bias = -0.0003;
    this.light.shadow.normalBias = 0.03;
    this.light.shadow.radius = 4;
    this.root.add(this.light, this.light.target, this.around);

    // ---- ground and road. The top of the road is y = 0. ----
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), plain(meadow, 1));
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.03;
    grass.receiveShadow = true;
    const stones = paint(512, 512, (c) => {
      const q = random(5);
      c.fillStyle = "#d2c1a4";
      c.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 8; y++)
        for (let x = -1; x < 8; x++) {
          c.fillStyle = paving[Math.floor(q() * paving.length)];
          c.beginPath();
          c.roundRect(x * 64 + (y % 2) * 32 + 3, y * 64 + 3, 58, 58, 12);
          c.fill();
        }
    });
    stones.wrapS = stones.wrapT = THREE.RepeatWrapping;
    stones.repeat.set(4, 40);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 100), new THREE.MeshStandardMaterial({ map: stones, roughness: 0.9 }));
    road.rotation.x = -Math.PI / 2;
    road.position.z = -30;
    road.receiveShadow = true;
    this.root.add(grass, road);
    for (const q of [-1, 1]) still.add(at(block(0.34, 0.24, 100, "#fff6e6", 0.07), [q * 4.66, 0, -30]));

    // ---- houses ----
    for (let i = 0; i < houses; i++)
      for (const q of [-1, 1] as const) {
        const wide = 5.4 + r() * 1.2, x = q * (HOUSE_FRONT + 3 + r() * 0.5), z = -4 - i * 7.6 - r(), turn = -q * 90;
        const wall = walls[(i * 3 + (q > 0 ? 1 : 5) + Math.floor(r() * 2)) % walls.length], floors = r() > 0.5 ? 2 : 3;
        still.add(at(this.house(wide, floors, wall, roofs[Math.floor(r() * roofs.length)], r), [x, 0, z], turn));
        const d = new THREE.Vector3(-wide * 0.25, 0, 3.14).applyAxisAngle(new THREE.Vector3(0, 1, 0), degrees(turn));
        this.doors.push({ side: q < 0 ? "left" : "right", at: [x + d.x, 0, z + d.z], heading: turn });
      }
    if (tower) still.add(at(this.townHall(), [0, 0, -8 - houses * 7.6]));
    for (let i = 0; i < 26; i++) still.add(at(this.tree(trees[Math.floor(r() * trees.length)], r), [(r() > 0.5 ? 1 : -1) * (15 + r() * 26), 0, 4 - r() * 90], r() * 90, 0.9 + r() * 0.7));
    for (let i = 0; i < 16; i++) {
      const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(20 + r() * 22, 3), plain("#58b04a", 1));
      hill.scale.y = 0.55;
      hill.position.set(-150 + i * 20, -4, -120 - r() * 30);
      still.add(hill);
    }
    for (let i = 0; i < 6; i++) for (const q of [-1, 1]) still.add(at(this.lamp(i < 3, q * 4.1, 1 - i * 11), [q * 4.1, 0, 1 - i * 11]));
    this.root.add(glue(still));
    scene.add(this.root);
    this.night(0);
  }

  /** A point in front of a door: meters out of the house, meters to the side */
  before(door: Door, out = 1, side = 0): V3 {
    const a = degrees(door.heading);
    return [door.at[0] + Math.sin(a) * out + Math.cos(a) * side, 0, door.at[2] + Math.cos(a) * out - Math.sin(a) * side];
  }

  private house(wide: number, floors: number, wall: string, roof: string, r: () => number) {
    const g = new THREE.Group(), high = floors * 2.7, dark = plain("#4c6fa8", 0.3);
    const add = (w: number, h: number, d: number, color: string | THREE.Material, x: number, y: number, z: number, round = 0.06) => g.add(at(block(w, h, d, color, round), [x, y, z]));
    add(wide, high, 6, wall, 0, high / 2, 0, 0.12);
    add(wide + 0.16, 0.3, 6.16, CREAM, 0, 0.15, 0);
    for (let f = 1; f < floors; f++) add(wide + 0.12, 0.16, 6.12, CREAM, 0, f * 2.7, 0);
    for (let f = 0; f < floors; f++)
      for (const q of f ? [-1, 1] : [1]) {
        const x = q * wide * 0.25, y = f * 2.7 + 1.55;
        add(1.36, 1.5, 0.16, CREAM, x, y, 3.02);
        add(1.08, 1.22, 0.12, r() > 0.25 ? this.windows : dark, x, y, 3.08, 0.02);
        add(0.09, 1.22, 0.16, CREAM, x, y, 3.1, 0.02);
        add(1.08, 0.09, 0.16, CREAM, x, y, 3.1, 0.02);
        if (f) {
          add(1.4, 0.3, 0.42, "#a8643a", x, y - 0.94, 3.2);
          for (let i = 0; i < 4; i++) add(0.28, 0.28, 0.28, ["#ff5d73", "#ffd23f", "#ffffff"][Math.floor(r() * 3)], x - 0.5 + i * 0.33, y - 0.7, 3.24, 0.1);
        }
      }
    const x = -wide * 0.25;
    add(1.3, 2.15, 0.16, CREAM, x, 1.1, 3.03);
    add(1.06, 1.95, 0.14, roof, x, 1.0, 3.09, 0.05);
    add(0.13, 0.13, 0.13, "#ffd23f", x + 0.36, 1.0, 3.2, 0.05);
    const gable = new THREE.Shape(), half = wide / 2 + 0.45, rise = wide * 0.46;
    gable.moveTo(-half, 0);
    gable.lineTo(half, 0);
    gable.lineTo(0, rise);
    gable.closePath();
    const top = new THREE.ExtrudeGeometry(gable, { depth: 6.7, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 2 });
    g.add(at(new THREE.Mesh(top, plain(roof, 0.6)), [0, high, -3.35]));
    add(0.8, 1.7, 0.8, "#e9dcc4", wide * 0.24, high + rise * 0.62, -1.2);
    return g;
  }
  private townHall() {
    const roof = "#3e5fa8", wall = "#fff1d6", g = new THREE.Group();
    const add = (w: number, h: number, d: number, color: string | THREE.Material, x: number, y: number, z: number) => g.add(at(block(w, h, d, color, 0.15), [x, y, z]));
    add(20, 10, 8, wall, 0, 5, 0);
    add(21, 0.8, 9, roof, 0, 10.3, 0);
    add(5.6, 20, 5.6, wall, 0, 10, 1.5);
    for (const x of [-3, -2, 2, 3]) for (const y of [3, 7]) add(1.5, 2.2, 0.3, this.windows, x * 2.7, y, 4.05);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(4.6, 8, 4), plain(roof));
    tip.rotation.y = Math.PI / 4;
    tip.position.set(0, 24, 1.5);
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.3, 40), plain("#ffffff"));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(0, 16.4, 4.4);
    g.add(tip, clock);
    add(0.24, 1.4, 0.2, roof, 0, 17, 4.65);
    add(1.0, 0.24, 0.2, roof, 0.4, 16.4, 4.65);
    return g;
  }
  private tree(leaves: string, r: () => number) {
    const g = group(at(block(0.5, 2, 0.5, "#9a6236", 0.1), [0, 1, 0]));
    for (const [w, y] of [[2.6, 2.6], [2, 3.9], [1.2, 4.9]]) g.add(at(block(w, 1.5, w, plain(leaves, 0.9), 0.35), [0, y, 0], r() * 60));
    return g;
  }
  private lamp(shines: boolean, x: number, z: number) {
    if (shines) {
      const light = new THREE.PointLight("#ffb45c", 0, 13, 1.7);
      light.position.set(x, 3.5, z);
      this.lamps.push(light);
      this.root.add(light);
    }
    return group(
      ...[[0.5, 0.3, 0.12], [0.16, 3.2, 1.72], [0.66, 0.12, 3.87], [0.5, 0.12, 3.28]].map(([w, h, y]) => at(block(w, h, w, "#2f3550"), [0, y, 0])),
      at(block(0.4, 0.5, 0.4, this.bulbs, 0.08), [0, 3.58, 0]),
    );
  }

  /** The switch: 0 = day, 0.5 = dusk, 1 = night, and everything between */
  night(n: number) {
    const k = (a: number, b: number) => ease(a, b, n), blend = (a: string, b: string, q: number) => new THREE.Color(a).lerp(new THREE.Color(b), q);
    const sun = n < 0.6, off: V3 = sun ? [-26, 38, 30] : [-12, 34, 34];
    this.light.position.set(...off).add(this.light.target.position);
    this.light.intensity = sun ? 3.4 * (1 - k(0.1, 0.6)) + 0.5 * k(0.2, 0.45) * (1 - k(0.5, 0.6)) : 2.3 * k(0.6, 1);
    this.light.color = sun ? blend("#fff0cf", "#ff8a4a", k(0.1, 0.5)) : new THREE.Color("#8fb0ff");
    this.around.intensity = 1.7 - 0.7 * k(0.1, 1);
    this.around.color = blend("#e4f0ff", "#5b74d6", k(0.2, 1));
    this.around.groundColor = blend("#d8cdb4", "#2b2f63", k(0.2, 1));
    this.sky.uniforms.n.value = n;
    this.stars.uniforms.n.value = k(0.55, 1);
    this.windows.emissiveIntensity = 2.4 * k(0.35, 0.9);
    this.bulbs.emissiveIntensity = 5 * k(0.35, 0.8);
    for (const l of this.lamps) l.intensity = 34 * k(0.35, 0.9);
    this.clouds.emissiveIntensity = 0.55 - 0.5 * k(0.1, 0.9);
    (this.moon.material as THREE.MeshBasicMaterial).opacity = k(0.55, 1);
    this.moon.visible = n > 0.56;
    (this.scene.fog as THREE.Fog).color.copy(blend("#bfe3ff", "#ff9d7a", k(0, 0.5))).lerp(new THREE.Color("#1a2358"), k(0.5, 1));
  }
  /** Used by the stage: middle of the sharp shadows, and how large one pixel of the 1920 picture is */
  prepare(center: V3, scale: number) {
    this.light.target.position.set(Math.round(center[0]), 0, Math.round(center[2]));
    this.stars.uniforms.scale.value = scale;
  }
}
