// What a scene file contains: a cut list, the words, and one function that says what happens in every shot.
import type { Look } from "./person";
import type { StreetPlan } from "./street";
import type { Word } from "./words";
import type { World } from "./world";

export type V3 = [number, number, number];
/** Where the camera stands and which point it looks at, in meters. lens = opening angle in degrees, 38 is normal, 55 is wide. */
export type View = { from: V3; to: V3; lens?: number };
export type Shot = {
  /**
   * One ride per shot: [where it starts, where it ends]. The camera goes from one to the other during the shot.
   * For anything else a function of t (seconds since the shot began) and k (0 to 1 over the shot).
   */
  camera: [View, View] | ((t: number, k: number) => View);
  /** The switch: 0 = day, 0.5 = dusk, 1 = night. A number, or a function if it changes during the shot. */
  night?: number | ((t: number, k: number) => number);
  /** Puts everybody in place for the moment t. It must only depend on t: no counters, no Math.random. */
  play?: (t: number, k: number) => void;
};
export type Film<Name extends string = string> = {
  title: string;
  /** cut list: name and length in seconds of every shot, in the order of the film. About 2 seconds each. */
  shots: Record<Name, number>;
  /** the words on the screen, one after the other, written with say() */
  words?: Word[][];
  /** color of the words marked with *stars*, and height of the words: 0 = top, 1 = bottom. Keep them above 0.8. */
  wordStyle?: { color?: string; accent?: string; height?: number };
  /** your voice, a file next to the scene file, for example "voice.mp3" */
  sound?: string;
  /** another seed or other colors make another street */
  street?: StreetPlan;
  /** Runs once: make the people and things. Returns one entry per shot. */
  build: (w: World) => Record<Name, Shot>;
  /** who plays in this film, for the command cast */
  cast?: Record<string, Look>;
  /** default [1080, 1920], an upright Short */
  size?: [number, number];
  fps?: number;
};
export const film = <Name extends string>(f: Film<Name>): Film<Name> => f;

/** Which shot runs at the time T of the whole film? */
export const shotAt = (f: Film, T: number) => {
  const list = Object.entries(f.shots);
  let from = 0;
  for (const [i, [name, seconds]] of list.entries()) {
    if (T < from + seconds - 1e-6 || i === list.length - 1) return { name, from, seconds, t: Math.min(T - from, seconds) };
    from += seconds;
  }
  throw new Error("This film has no shots.");
};
export const lengthOf = (f: Film) => Object.values(f.shots).reduce((a, b) => a + b, 0);

// ---- small helpers for timing ----
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 0 before a, 1 after b, a soft curve between them */
export const ease = (a: number, b: number, t: number) => {
  const q = clamp((t - a) / (b - a));
  return q * q * (3 - 2 * q);
};
export const between = (a: number, b: number, k: number) => a + (b - a) * k;
export const betweenPoints = (a: V3, b: V3, k: number): V3 => [between(a[0], b[0], k), between(a[1], b[1], k), between(a[2], b[2], k)];
/** A walk from a to b that starts at the second `start` with this speed in meters per second. Gives place, direction and the meters for WALK. */
export const walk = (a: V3, b: V3, t: number, start = 0, speed = 1.5) => {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), way = clamp((t - start) * speed, 0, long);
  return { at: betweenPoints(a, b, long ? way / long : 1), heading: (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI, way, there: way >= long, walking: way > 0 && way < long };
};
/** Height of a jump over the time from a to b, 0 at both ends */
export const hop = (a: number, b: number, height: number, t: number) => {
  const q = clamp((t - a) / (b - a));
  return 4 * height * q * (1 - q);
};
