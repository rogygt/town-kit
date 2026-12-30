// A block person: rounded boxes and a painted face. The origin is between the shoes, the person looks toward +z.
import * as THREE from "three";
import type { V3 } from "./film";
import { type Face, faceOf } from "./face";
import { at, block, degrees, plain, shoe, swing } from "./things";

/** One part of the body in meters. A grown-up is a bit over 1.6 m tall. */
export const UNIT = 0.3;
const U = UNIT;

export type Look = {
  skin: string;
  top: string;
  trousers: string;
  shoes: string;
  /** seen when somebody takes the shoes off */
  socks?: string;
  hair?: { style: "short" | "long" | "bun" | "curls"; color: string };
  hat?: { style: "cap" | "straw"; color: string };
  beard?: string;
  glasses?: string;
  apron?: string;
  /** a band across the shirt */
  stripe?: string;
  lashes?: boolean;
  cheeks?: string;
  /** 1 = grown-up, 0.7 = child */
  size?: number;
};

/**
 * All angles in degrees, 0 = hanging or straight.
 * armL, armR: 90 points forward, 170 straight up. outL, outR: away from the body.
 * legL, legR: 90 = sitting. nod: + looks down. turn: + looks to the own left. tilt: head to the shoulder.
 * lean: whole body forward. sway: whole body sideways. jump: meters above the ground.
 */
export type Pose = Partial<Record<"armL" | "armR" | "outL" | "outR" | "legL" | "legR" | "liftL" | "liftR" | "nod" | "turn" | "tilt" | "lean" | "sway" | "jump", number>>;

// ---- poses. t = seconds, way = meters walked ----
export const STAND = (t = 0): Pose => ({ armL: 3 + 2 * Math.sin(t * 2.1), armR: 3 - 2 * Math.sin(t * 2.1 + 0.6), outL: 6, outR: 6, tilt: 1.5 * Math.sin(t * 1.3), nod: Math.sin(t * 1.7) });
const LEG = 1.8 * U, STEP = 0.3; // half a step in meters
/** Meters for one full walking cycle, two steps. The shoes do not slide, because the way decides where the legs are. */
export const STRIDE = 4 * STEP;
export const WALK = (way: number): Pose => {
  const u = (way / STRIDE) * 2 * Math.PI, leg = (q: number) => THREE.MathUtils.radToDeg(Math.asin((-STEP * swing(q)) / LEG)), up = (q: number) => 0.1 * Math.max(0, Math.sin(q));
  return { legL: leg(u), legR: leg(u + Math.PI), liftL: up(u), liftR: up(u + Math.PI), armL: 30 * Math.cos(u), armR: -30 * Math.cos(u), outL: 7, outR: 7, lean: 3, tilt: 2.5 * Math.sin(u) };
};
/** A run has longer arms and more lean, and a hop in every step. Move the person about 3 to 4 meters per second. */
export const RUN = (way: number): Pose => {
  const u = (way / (STRIDE * 1.5)) * 2 * Math.PI;
  return { legL: -52 * Math.cos(u), legR: 52 * Math.cos(u), armL: 25 + 60 * Math.cos(u), armR: 25 - 60 * Math.cos(u), outL: 10, outR: 10, lean: 10, jump: 0.09 * Math.abs(Math.sin(u)) };
};
/** hand = 1 waves with the left hand, -1 with the right */
export const WAVE = (t: number, hand: 1 | -1 = -1): Pose => {
  const p = STAND(t), out = 16 + 16 * Math.sin(t * 11);
  return hand === 1 ? { ...p, armL: 168, outL: out, tilt: 5 } : { ...p, armR: 168, outR: out, tilt: -5 };
};
export const CHEER = (t: number): Pose => {
  const hop = Math.abs(Math.sin(t * 7));
  return { armL: 160 + 12 * hop, armR: 160 + 12 * hop, outL: 14 + 12 * hop, outR: 14 + 12 * hop, nod: -8, jump: 0.16 * hop };
};
/** height = 90 straight ahead, 150 to the sky */
export const POINT = (height = 90, hand: 1 | -1 = -1): Pose => (hand === 1 ? { ...STAND(), armL: height } : { ...STAND(), armR: height });
/** Both hands in front, for something that is carried */
export const CARRY = (t = 0): Pose => ({ ...STAND(t), armL: 62, armR: 62, outL: -8, outR: -8 });
export const SHRUG = (t = 0): Pose => ({ ...STAND(t), armL: 42, armR: 42, outL: 38, outR: 38, tilt: 9 });
export const LOOK_UP = (t = 0): Pose => ({ ...STAND(t), nod: -26 });
export const LOOK_DOWN = (t = 0): Pose => ({ ...STAND(t), nod: 24 });
export const NOD = (t: number): Pose => ({ ...STAND(t), nod: 11 + 13 * Math.sin(t * 9) });
export const SHAKE = (t: number): Pose => ({ ...STAND(t), turn: 24 * Math.sin(t * 10) });
/** Small gestures while talking */
export const TALK = (t: number): Pose => ({ ...STAND(t), armL: 34 + 16 * Math.sin(t * 5.2), armR: 26 + 14 * Math.sin(t * 4.1 + 1), outL: 12, outR: 12, tilt: 4 * Math.sin(t * 3.1), nod: 3 * Math.sin(t * 6.3) });
/** Stand it at the height of the seat: at: [x, 0.45, z] */
export const SIT = (t = 0): Pose => ({ ...STAND(t), legL: 88, legR: 88, armL: 26, armR: 26 });
/** Between two poses, k from 0 to 1 */
export const mix = (a: Pose, b: Pose, k: number): Pose => {
  const out: Pose = {};
  for (const j of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Pose>) out[j] = (a[j] ?? 0) * (1 - k) + (b[j] ?? 0) * k;
  return out;
};

export type Show = {
  /** the point between the shoes */
  at: V3;
  /** 0 looks toward the camera (+z), 90 to the right, 180 away, -90 left */
  heading?: number;
  pose?: Pose;
  face?: Face;
  /** false = socks */
  shoes?: boolean;
  size?: number;
};

export class Person {
  root = new THREE.Group();
  head = new THREE.Group();
  private body = new THREE.Group();
  private arms = [new THREE.Group(), new THREE.Group()];
  private legs = [new THREE.Group(), new THREE.Group()];
  private hands: THREE.Object3D[] = [];
  private shoes: THREE.Object3D[] = [];
  private socks: THREE.Object3D[] = [];
  private front = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  constructor(readonly look: Look) {
    const { skin, top, trousers } = look, b = (w: number, h: number, d: number, color: string, round = 0.13) => block(w * U, h * U, d * U, color, round * U);
    const put = (to: THREE.Object3D, thing: THREE.Object3D, x: number, y: number, z: number) => to.add(at(thing, [x * U, y * U, z * U]));
    this.root.add(this.body);
    this.legs.forEach((leg, i) => {
      const x = i ? -0.5 : 0.5, boot = shoe(look.shoes), sock = b(0.84, 0.42, 1.0, look.socks ?? "#ffffff", 0.16);
      put(this.body, leg, x, 1.8, 0);
      put(leg, b(0.94, 1.5, 0.94, trousers, 0.08), 0, -0.75, 0);
      put(leg, boot, 0, -1.8, 0);
      put(leg, sock, 0, -1.59, 0.04);
      this.shoes.push(boot);
      this.socks.push(sock);
    });
    put(this.body, b(1.96, 1.9, 1.02, top), 0, 2.74, 0);
    if (look.stripe) put(this.body, b(2.0, 0.34, 1.06, look.stripe, 0.1), 0, 2.86, 0);
    if (look.apron) {
      put(this.body, b(1.5, 1.24, 0.12, look.apron, 0.05), 0, 2.36, 0.52);
      put(this.body, b(1.98, 0.14, 1.05, look.apron, 0.05), 0, 2.72, 0);
    }
    this.arms.forEach((arm, i) => {
      const hand = b(0.8, 0.56, 0.82, skin, 0.17);
      put(this.body, arm, i ? -1.44 : 1.44, 3.5, 0);
      put(arm, b(0.86, 1.36, 0.88, top, 0.14), 0, -0.5, 0);
      put(arm, hand, 0, -1.42, 0);
      this.hands.push(hand);
    });
    put(this.body, this.head, 0, 3.7, 0);
    const s = plain(skin, 0.55), skull = new THREE.Mesh(block(1.66 * U, 1.46 * U, 1.44 * U, skin, 0.32 * U).geometry, [s, s, s, s, this.front, s]);
    skull.castShadow = skull.receiveShadow = true;
    put(this.head, skull, 0, 0.75, 0);
    this.hairAndMore(put, b);
    this.root.scale.setScalar(look.size ?? 1);
    this.face("smile");
    this.hide();
  }
  private hairAndMore(put: (to: THREE.Object3D, o: THREE.Object3D, x: number, y: number, z: number) => void, b: (w: number, h: number, d: number, c: string, r?: number) => THREE.Object3D) {
    const { hair, hat, beard, glasses } = this.look, add = (o: THREE.Object3D, x: number, y: number, z: number) => put(this.head, o, x, y, z);
    if (hair) {
      const c = hair.color, long = hair.style === "long";
      if (hair.style === "curls") {
        for (const [x, y, z, s] of [[-0.62, 1.42, 0.42, 0.62], [0, 1.52, 0.5, 0.66], [0.62, 1.42, 0.42, 0.62], [-0.66, 1.46, -0.2, 0.72], [0, 1.66, -0.12, 0.86], [0.66, 1.46, -0.2, 0.72], [-0.84, 1.0, -0.2, 0.52], [0.84, 1.0, -0.2, 0.52], [-0.5, 1.2, -0.66, 0.8], [0.5, 1.2, -0.66, 0.8], [0, 0.8, -0.66, 0.8], [-0.62, 0.62, -0.6, 0.6], [0.62, 0.62, -0.6, 0.6]])
          add(b(s, s, s, c, s * 0.34), x, y, z);
      } else {
        add(b(1.78, 0.42, 1.56, c, 0.18), 0, 1.44, -0.03);
        add(b(1.76, long ? 1.9 : 1.0, 0.34, c, 0.14), 0, long ? 0.55 : 0.98, -0.66);
        for (const q of [-1, 1]) add(b(0.2, long ? 1.5 : 0.7, 1.2, c, 0.09), q * 0.84, long ? 0.72 : 1.12, -0.12);
        [-0.6, -0.2, 0.2, 0.6].forEach((x, i) => add(b(0.46, 0.34 + 0.08 * (i % 2), 0.24, c, 0.1), x, 1.3, 0.7));
        if (hair.style === "bun") add(b(0.7, 0.62, 0.7, c, 0.3), 0, 1.86, -0.3);
      }
    }
    if (hat?.style === "cap") {
      add(b(1.86, 0.56, 1.64, hat.color, 0.24), 0, 1.5, -0.02);
      add(b(1.5, 0.12, 0.7, hat.color, 0.05), 0, 1.3, 1.02);
    }
    if (hat?.style === "straw") {
      add(b(2.7, 0.14, 2.6, hat.color, 0.06), 0, 1.42, 0);
      add(b(1.6, 0.62, 1.5, hat.color, 0.2), 0, 1.7, 0);
    }
    if (beard) {
      add(b(1.4, 0.4, 0.3, beard, 0.14), 0, 0.12, 0.66);
      for (const q of [-1, 1]) add(b(0.18, 0.7, 0.5, beard, 0.08), q * 0.82, 0.42, 0.42);
    }
    if (glasses)
      for (const q of [-1, 1]) {
        for (const [w, h, x, y] of [[0.58, 0.06, 0, 0.2], [0.58, 0.06, 0, -0.2], [0.06, 0.46, 0.27, 0], [0.06, 0.46, -0.27, 0]]) add(b(w, h, 0.07, glasses, 0.03), q * 0.29 + x, 0.77 + y, 0.76);
        add(b(0.05, 0.07, 0.8, glasses, 0.02), q * 0.86, 0.86, 0.4);
      }
  }
  face(face: Face) {
    const map = faceOf(this.look.skin, face, this.look);
    if (this.front.map !== map) {
      this.front.map = map;
      this.front.needsUpdate = true;
    }
  }
  show({ at: [x, y, z], heading = 0, pose = STAND(), face = "smile", shoes = true, size }: Show) {
    const p = pose, L = 1.8;
    this.root.visible = true;
    this.root.scale.setScalar(size ?? this.look.size ?? 1);
    this.root.position.set(x, y, z);
    this.root.rotation.y = degrees(heading);
    this.arms[0].rotation.set(-degrees(p.armL ?? 0), 0, degrees(p.outL ?? 6));
    this.arms[1].rotation.set(-degrees(p.armR ?? 0), 0, -degrees(p.outR ?? 6));
    this.head.rotation.set(degrees(p.nod ?? 0), degrees(p.turn ?? 0), degrees(p.tilt ?? 0));
    // The lowest corner of both legs is the ground. So the shoes never sink in and never float, whatever the legs do.
    let low = Infinity;
    [p.legL ?? 0, p.legR ?? 0].forEach((angle, i) => {
      const a = degrees(angle), up = (i ? p.liftR : p.liftL) ?? 0;
      this.legs[i].rotation.x = -a;
      this.legs[i].position.y = (L + up / U) * U;
      for (const [cy, cz] of [[-1.8, -0.5], [-1.8, 0.64], [0, -0.47]]) low = Math.min(low, cy * Math.cos(a) + cz * Math.sin(a) + up / U);
      this.shoes[i].visible = shoes;
      this.socks[i].visible = !shoes;
    });
    this.body.position.y = -(L + low) * U + (p.jump ?? 0);
    this.body.rotation.set(degrees(p.lean ?? 0), 0, degrees(p.sway ?? 0));
    this.face(face);
    return this;
  }
  hide() {
    this.root.visible = false;
  }
  /** Where a hand is right now: 1 = left, -1 = right. Call it after show() to put a thing there. */
  hand(side: 1 | -1): V3 {
    return this.point(this.hands[side === 1 ? 0 : 1], 0, 0, 0);
  }
  /** Where the mouth is, for example for music notes or a speech bubble */
  mouth(): V3 {
    return this.point(this.head, 0, 0.42 * U, 0.8 * U);
  }
  private point(o: THREE.Object3D, x: number, y: number, z: number): V3 {
    this.root.updateWorldMatrix(true, true);
    return o.localToWorld(new THREE.Vector3(x, y, z)).toArray();
  }
  /** Points for the close-ups */
  spots(): { name: "face" | "hand" | "shoe"; place: V3 }[] {
    return [{ name: "face", place: this.point(this.head, 0, 0.75 * U, 0) }, ...([1, -1] as const).map((s) => ({ name: "hand" as const, place: this.hand(s) })), { name: "shoe", place: this.point(this.root, 0, 0.2 * U, 0) }];
  }
}
