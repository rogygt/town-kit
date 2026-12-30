// One word at a time on the screen.
import { type Film, shotAt } from "./film";

export type Word = { text: string; from: number; to: number; accent: boolean };
/**
 * One sentence, spoken from the second `from` to the second `to` of the whole film. Every word gets its share of the time, long words more.
 * Put the most important word between stars: say("Your *shoes* come when you whistle.", 0.1, 2.3)
 * You know the exact time of every word? Then give a list: say("I like it.", [58.18, 58.3, 58.44], 58.6)
 */
export const say = (sentence: string, from: number | number[], to: number): Word[] => {
  const raw = sentence.trim().split(/\s+/), bare = raw.map((w) => w.replaceAll("*", ""));
  const weight = bare.map((w) => 1.6 + w.replace(/[^\p{L}\p{N}]/gu, "").length + (/[,;:]$/.test(w) ? 2.5 : 0)), sum = weight.reduce((a, b) => a + b, 0);
  let time = Array.isArray(from) ? from[0] : from;
  const start = bare.map((_, i) => {
    if (Array.isArray(from)) return from[i] ?? to;
    const now = time;
    time += ((to - from) * weight[i]) / sum;
    return now;
  });
  return bare.map((text, i) => ({ text, from: start[i], to: start[i + 1] ?? to, accent: raw[i].includes("*") }));
};

/** The word that is spoken at the time T */
export const wordAt = (f: Film, T: number) => (f.words ?? []).flat().find((w) => T >= w.from && T < w.to);

/** Draws the word of the moment T. The last word of a sentence stays a little, but never over the next cut. */
export const drawWord = (c: CanvasRenderingContext2D, f: Film, T: number, width: number, height: number) => {
  const all = (f.words ?? []).flat(), w = [...all].reverse().find((q) => T >= q.from - 1e-6);
  if (!w || T > w.to + 0.25 || (T >= w.to - 1e-6 && shotAt(f, T).from > w.from)) return;
  const { color = "#ffffff", accent = "#ffd93b", height: y = 0.67 } = f.wordStyle ?? {}, text = w.text.replace(/[.,;:]+$/, "");
  const unit = Math.min(width, height) / 1080, font = (px: number) => `900 ${px}px "Arial Black", "Arial Rounded MT Bold", Arial, sans-serif`;
  let px = 138 * unit;
  c.save();
  c.font = font(px);
  px *= Math.min(1, (width * 0.84) / c.measureText(text).width);
  c.font = font(px);
  c.translate(width / 2, height * y);
  const pop = Math.min(1, (T - w.from) / 0.1);
  c.scale(0.82 + 0.18 * pop, 0.82 + 0.18 * pop);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = px * 0.24;
  c.strokeStyle = "#17121f";
  c.strokeText(text, 0, px * 0.035);
  c.fillStyle = w.accent ? accent : color;
  c.fillText(text, 0, 0);
  c.restore();
};
