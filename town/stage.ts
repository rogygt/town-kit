// Turns a scene file into pictures. render(T) draws the moment T of the film, always the same picture for the same T.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { type Film, type Shot, betweenPoints, shotAt } from "./film";
import { drawWord } from "./words";
import { World } from "./world";

export type Quality = { samples?: number; words?: boolean; crop?: { x: number; y: number; zoom: number } };

export class Stage {
  readonly canvas = document.createElement("canvas");
  private flat: CanvasRenderingContext2D;
  private renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: "high-performance" });
  private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 900);
  private composers = new Map<number, { composer: EffectComposer; bloom: UnrealBloomPass }>();
  private world: World;
  private shots: Record<string, Shot>;

  constructor(private film: Film, private width: number, private height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.flat = this.canvas.getContext("2d")!;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.camera.aspect = width / height;
    this.world = new World(film);
    this.shots = film.build(this.world);
    for (const name of Object.keys(film.shots)) if (!this.shots[name]) throw new Error(`The cut list has a shot "${name}", but build() does not return it.`);
  }
  private passes(samples: number) {
    if (!this.composers.has(samples)) {
      const { width: w, height: h, camera } = this, { scene } = this.world;
      const composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }));
      composer.addPass(new RenderPass(scene, camera));
      const corners = new GTAOPass(scene, camera, w, h); // soft dark where two things touch
      corners.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 16, screenSpaceRadius: false });
      corners.blendIntensity = 0.75;
      const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.08, 0.6, 0.92); // light that glows, mostly at night
      composer.addPass(corners);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composers.set(samples, { composer, bloom });
    }
    return this.composers.get(samples)!;
  }
  /** Everybody at the moment T, without drawing */
  private set(T: number) {
    const { name, seconds, t } = shotAt(this.film, T), shot = this.shots[name], k = seconds ? t / seconds : 0;
    const view = (q: number) => {
      if (typeof shot.camera === "function") return shot.camera(q * seconds, q);
      const [a, b] = shot.camera, lens = a.lens ?? 38;
      return { from: betweenPoints(a.from, b.from, q), to: betweenPoints(a.to, b.to, q), lens: lens + ((b.lens ?? lens) - lens) * q };
    };
    const night = typeof shot.night === "function" ? shot.night(t, k) : (shot.night ?? 0), now = view(k), { street, people } = this.world;
    this.world.time = T;
    people.forEach((p) => p.hide());
    street.prepare(view(0.5).to, this.height / 1920);
    street.night(night);
    shot.play?.(t, k);
    this.camera.fov = now.lens ?? 38;
    this.camera.position.set(...now.from);
    this.camera.lookAt(...now.to);
    return night;
  }
  render(T: number, { samples = 8, words = true, crop }: Quality = {}) {
    const night = this.set(T), { width: w, height: h, camera } = this, { composer, bloom } = this.passes(samples);
    if (crop) camera.setViewOffset(w, h, crop.x - w / 2 / crop.zoom, crop.y - h / 2 / crop.zoom, w / crop.zoom, h / crop.zoom);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    bloom.strength = 0.08 + 0.34 * night;
    composer.render();
    this.flat.drawImage(this.renderer.domElement, 0, 0);
    if (words && !crop) drawWord(this.flat, this.film, T, w, h);
  }
  /** Gives the graphics card its memory back */
  close() {
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
  /** Faces, hands and shoes in the last picture, in pixels */
  spots() {
    const { width: w, height: h, camera } = this, out: { person: number; name: string; x: number; y: number; head: number }[] = [];
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.world.people.forEach((p, person) => {
      if (!p.root.visible) return;
      for (const { name, place } of p.spots()) {
        const v = new THREE.Vector3(...place), far = v.distanceTo(camera.position);
        v.project(camera);
        const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h, head = (0.5 * p.root.scale.x * h) / (2 * far * Math.tan((camera.fov * Math.PI) / 360));
        if (v.z < 1 && x > 0 && x < w && y > 0 && y < h) out.push({ person, name, x, y, head });
      }
    });
    return out;
  }
}
