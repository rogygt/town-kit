// Painted faces: two eyes, brows and a mouth on the front of the head.
import type * as THREE from "three";
import { paint } from "./things";

export type Eye = "open" | "wide" | "closed" | "happy" | "half" | "small";
export type Mouth = "smile" | "laugh" | "line" | "oh" | "sad" | "smirk" | "talk" | "whistle" | "teeth";
export type Brow = "none" | "normal" | "up" | "angry" | "worried";
export type FaceParts = { left: Eye; right: Eye; mouth: Mouth; brow?: Brow };

/** Left and right are the person's own left and right. */
export const FACES = {
  calm: { left: "open", right: "open", mouth: "line", brow: "normal" },
  smile: { left: "open", right: "open", mouth: "smile", brow: "normal" },
  happy: { left: "happy", right: "happy", mouth: "smile", brow: "up" },
  laugh: { left: "happy", right: "happy", mouth: "laugh", brow: "up" },
  surprised: { left: "wide", right: "wide", mouth: "oh", brow: "up" },
  sad: { left: "open", right: "open", mouth: "sad", brow: "worried" },
  worried: { left: "wide", right: "wide", mouth: "teeth", brow: "worried" },
  angry: { left: "half", right: "half", mouth: "sad", brow: "angry" },
  bored: { left: "half", right: "half", mouth: "line", brow: "normal" },
  asleep: { left: "closed", right: "closed", mouth: "line", brow: "none" },
  smirk: { left: "half", right: "half", mouth: "smirk", brow: "up" },
  wink: { left: "open", right: "closed", mouth: "smirk", brow: "normal" },
  whistle: { left: "open", right: "open", mouth: "whistle", brow: "up" },
  talk: { left: "open", right: "open", mouth: "talk", brow: "normal" },
} satisfies Record<string, FaceParts>;
export type FaceName = keyof typeof FACES;
export type Face = FaceName | FaceParts;
/** The same face with one thing changed: change("asleep", { mouth: "whistle" }) */
export const change = (face: Face, other: Partial<FaceParts>): FaceParts => ({ ...(typeof face === "string" ? FACES[face] : face), ...other });

const W = 1024, H = 900, INK = "#2a1d22";
const cache = new Map<string, THREE.CanvasTexture>();
export const faceOf = (skin: string, face: Face, extra: { cheeks?: string; lashes?: boolean }) => {
  const f: FaceParts = typeof face === "string" ? FACES[face] : face;
  const key = [skin, extra.cheeks, extra.lashes, f.left, f.right, f.mouth, f.brow].join();
  if (!cache.has(key)) cache.set(key, paint(W, H, (c) => draw(c, skin, f, extra)));
  return cache.get(key)!;
};

const draw = (c: CanvasRenderingContext2D, skin: string, f: FaceParts, { cheeks = "#f0697a", lashes }: { cheeks?: string; lashes?: boolean }) => {
  c.fillStyle = skin;
  c.fillRect(0, 0, W, H);
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = c.fillStyle = INK;
  const line = (width: number, ...p: number[]) => {
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    if (p.length === 4) c.lineTo(p[2], p[3]);
    else c.quadraticCurveTo(p[2], p[3], p[4], p[5]);
    c.stroke();
  };
  const oval = (x: number, y: number, rx: number, ry: number, color = INK) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
    c.fillStyle = INK;
  };
  // the person's left side is on the right of the picture
  for (const [side, eye] of [[1, f.left], [-1, f.right]] as const) {
    const x = 512 + side * 176, y = 440;
    c.globalAlpha = 0.32;
    oval(512 + side * 292, 588, 66, 40, cheeks);
    c.globalAlpha = 1;
    if (eye === "closed") line(24, x - 62, y + 14, x, y + 56, x + 62, y + 14);
    else if (eye === "happy") line(26, x - 56, y + 34, x, y - 58, x + 56, y + 34);
    else {
      const [rx, ry] = eye === "wide" ? [60, 84] : eye === "small" ? [28, 36] : [47, 66];
      oval(x, y, rx, ry);
      oval(x + rx * 0.32, y - ry * 0.38, rx * 0.34, rx * 0.38, "#ffffff");
      if (eye === "half") {
        c.fillStyle = skin;
        c.fillRect(x - 70, y - 90, 140, 78);
        c.fillStyle = INK;
        line(22, x - 60, y - 12, x + 60, y - 12);
      }
      if (lashes) for (const a of [0, 1]) line(13, x + side * (rx - 8 + a * 4), y - ry * (0.62 - a * 0.36), x + side * (rx + 26), y - ry * (0.86 - a * 0.44));
    }
    const brow = f.brow ?? "normal", top = y - (brow === "up" ? 164 : 128), tilt = brow === "angry" ? 34 : brow === "worried" ? -30 : 0;
    if (brow !== "none") line(20, x - side * 58, top + tilt, x, top - 16, x + side * 58, top - tilt + (brow === "up" ? 10 : 4));
  }
  const y = 652;
  if (f.mouth === "line") line(20, 440, y, 584, y);
  if (f.mouth === "smile") line(21, 420, y - 22, 512, y + 66, 604, y - 22);
  if (f.mouth === "smirk") line(21, 436, y + 12, 540, y + 30, 604, y - 26);
  if (f.mouth === "sad") line(21, 432, y + 38, 512, y - 34, 592, y + 38);
  if (f.mouth === "oh") oval(512, y + 14, 46, 62, "#7a2130");
  if (f.mouth === "talk") oval(512, y + 6, 62, 38, "#7a2130");
  if (f.mouth === "whistle") {
    oval(512, y + 4, 42, 44, "#e0707c");
    oval(512, y + 4, 20, 22, "#5a1420");
  }
  if (f.mouth === "laugh" || f.mouth === "teeth") {
    const open = () => {
      c.beginPath();
      if (f.mouth === "teeth") c.roundRect(414, y - 26, 196, 66, 26);
      else {
        c.moveTo(396, y - 40);
        c.lineTo(628, y - 40);
        c.quadraticCurveTo(616, y + 100, 512, y + 100);
        c.quadraticCurveTo(408, y + 100, 396, y - 40);
        c.closePath();
      }
    };
    open();
    c.fillStyle = f.mouth === "teeth" ? "#ffffff" : "#7a2130";
    c.fill();
    if (f.mouth === "laugh") {
      c.save();
      c.clip();
      c.fillStyle = "#ffffff";
      c.fillRect(380, y - 44, 264, 42);
      oval(512, y + 98, 78, 42, "#f07c8a");
      c.restore();
    } else line(10, 420, y + 7, 604, y + 7);
    c.lineWidth = 15;
    open();
    c.stroke();
  }
};
