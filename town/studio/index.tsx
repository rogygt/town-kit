// Entry point for Remotion. "current-scene" is the scene file you named on the command line, see make.mjs.
import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, Composition, continueRender, delayRender, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import scene from "current-scene";
import { PEOPLE } from "../../people";
import { FACES, type FaceName } from "../face";
import { type Film, film, lengthOf } from "../film";
import { STAND, WALK, WAVE, STRIDE } from "../person";
import { Stage } from "../stage";

const [W, H] = scene.size ?? [1080, 1920], FPS = scene.fps ?? 30;
const even = (x: number) => 2 * Math.round(x / 2);

/** Draws once per frame and tells Remotion when it is done. */
const Drawing: React.FC<{ draw: (box: HTMLDivElement, frame: number) => void }> = ({ draw }) => {
  const box = useRef<HTMLDivElement>(null), frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Building the town", { timeoutInMilliseconds: 180000 }));
  useLayoutEffect(() => {
    draw(box.current!, frame);
    continueRender(handle);
  }, [draw, frame, handle]);
  return <div ref={box} style={{ width: "100%", height: "100%", display: "flex" }} />;
};
const put = (box: HTMLDivElement, c: HTMLCanvasElement) => c.parentElement !== box && box.replaceChildren(c);
const board = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#17132b";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#ffffff";
  g.font = "600 20px Arial";
  g.imageSmoothingQuality = "high";
  return { c, g };
};

const FilmView: React.FC<{ size: number; samples: number }> = ({ samples }) => {
  const { width, height } = useVideoConfig(), stage = useRef<Stage | null>(null);
  const [draw] = useState(() => (box: HTMLDivElement, frame: number) => {
    stage.current ??= new Stage(scene, width, height);
    put(box, stage.current.canvas);
    stage.current.render(frame / FPS, { samples });
  });
  return (
    <AbsoluteFill>
      {scene.sound ? <Audio src={staticFile(scene.sound)} /> : null}
      <Drawing draw={draw} />
    </AbsoluteFill>
  );
};

/** One moment in full quality */
const Picture: React.FC<{ time: number }> = ({ time }) => {
  const [draw] = useState(() => (box: HTMLDivElement) => {
    const s = new Stage(scene, W, H);
    s.render(time);
    put(box, s.canvas);
  });
  return <Drawing draw={draw} />;
};

/** Faces, hands and shoes of the same moment, very large */
const CELL = 380;
const Closeups: React.FC<{ time: number }> = ({ time }) => {
  const [draw] = useState(() => (box: HTMLDivElement) => {
    const s = new Stage(scene, W, H), { c, g } = board(CELL * 5, (CELL + 30) * 3), order = ["face", "shoe", "hand"];
    s.render(time, { samples: 1 });
    const list = s.spots().sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name) || b.head - a.head), cut = Math.min(W, H);
    list.slice(0, 15).forEach((p, i) => {
      const x = (i % 5) * CELL, y = Math.floor(i / 5) * (CELL + 30);
      s.render(time, { samples: 4, crop: { x: p.x, y: p.y, zoom: Math.max(1, (cut * (p.name === "face" ? 0.6 : 0.8)) / p.head) } });
      g.drawImage(s.canvas, (W - cut) / 2, (H - cut) / 2, cut, cut, x, y, CELL - 4, CELL - 4);
      g.fillText(`${p.name}, head = ${Math.round(p.head)} pixels`, x + 10, y + CELL + 18);
    });
    put(box, c);
  });
  return <Drawing draw={draw} />;
};

/** Contact sheet: the first, the middle and the last picture of every shot */
const PER_ROW = W < H ? 3 : 1, CW = Math.floor(1920 / 3 / PER_ROW), CH = Math.round((CW * H) / W);
const rows = Math.ceil(Object.keys(scene.shots).length / PER_ROW);
const Sheet: React.FC = () => {
  const [draw] = useState(() => (box: HTMLDivElement) => {
    const { c, g } = board(1920, rows * (CH + 34)), s = new Stage(scene, even(CW * 2), even(CH * 2));
    let from = 0;
    Object.entries(scene.shots).forEach(([name, seconds], n) => {
      const left = (n % PER_ROW) * CW * 3, y = Math.floor(n / PER_ROW) * (CH + 34);
      for (let i = 0; i < 3; i++) {
        s.render(from + Math.min(seconds - 1 / FPS, (seconds * i) / 2), { samples: 4 });
        g.drawImage(s.canvas, left + i * CW, y, CW - (i === 2 ? 12 : 2), CH);
      }
      g.fillText(`${name}: ${+seconds.toFixed(2)} s, starts at ${+from.toFixed(2)} s`, left + 8, y + CH + 24);
      from += seconds;
    });
    put(box, c);
  });
  return <Drawing draw={draw} />;
};

/** All people from four sides, and below them all faces */
const cast = Object.entries(scene.cast ?? PEOPLE), PERSON = 240, TALL = 400, names = Object.keys(FACES) as FaceName[];
const castRows = Math.ceil(cast.length / 2), faceRows = Math.ceil(names.length / 8);
const Cast: React.FC = () => {
  const [draw] = useState(() => (box: HTMLDivElement) => {
    const { c, g } = board(PERSON * 8, castRows * (TALL + 34) + faceRows * (PERSON + 34));
    const show = (who: number, moment: number, face: FaceName, near: boolean) =>
      film({
        title: "Cast",
        shots: { one: 1 },
        street: { houses: 0, tower: false },
        build: (w) => {
          const p = w.person(cast[who][1]), s = cast[who][1].size ?? 1;
          return {
            one: {
              camera: () => (near ? { from: [0, 1.36 * s, 5], to: [0, 1.33 * s, 0], lens: 7.6 * s } : { from: [0, 1.3, 7], to: [0, 0.83, 0], lens: 16 }),
              play: () => p.show({ at: [0, 0, 0], heading: near ? 0 : [0, 38, 90, 180][moment], pose: [STAND(0), WAVE(0.2), WALK(STRIDE * 0.05), STAND(0)][moment], face }),
            },
          };
        },
      }) as Film;
    cast.forEach(([name], n) => {
      const x = (n % 2) * PERSON * 4, y = Math.floor(n / 2) * (TALL + 34);
      for (let i = 0; i < 4; i++) {
        const s = new Stage(show(n, i, (["smile", "laugh", "calm", "smile"] as const)[i], false), PERSON * 2, TALL * 2);
        s.render(0, { samples: 4 });
        g.drawImage(s.canvas, x + i * PERSON, y, PERSON - 2, TALL);
        s.close();
      }
      g.fillText(name, x + 10, y + TALL + 24);
    });
    names.forEach((name, n) => {
      const s = new Stage(show(n % cast.length, 0, name, true), PERSON * 2, PERSON * 2), x = (n % 8) * PERSON, y = castRows * (TALL + 34) + Math.floor(n / 8) * (PERSON + 34);
      s.render(0, { samples: 4 });
      g.drawImage(s.canvas, x, y, PERSON - 2, PERSON);
      g.fillText(name, x + 10, y + PERSON + 24);
      s.close();
    });
    put(box, c);
  });
  return <Drawing draw={draw} />;
};

/** Listens to a recording and finds the spoken parts between the pauses. Everything stays on this computer. */
const Voice: React.FC<{ file: string }> = ({ file }) => {
  const [handle] = useState(() => delayRender("Listening", { timeoutInMilliseconds: 180000 }));
  useLayoutEffect(() => {
    void (async () => {
      if (!file) return continueRender(handle);
      const data = await (await fetch(staticFile(file))).arrayBuffer(), audio = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(data);
      const x = audio.getChannelData(0), step = 480, loud: number[] = [];
      for (let i = 0; i + step <= x.length; i += step) {
        let sum = 0;
        for (let j = i; j < i + step; j++) sum += x[j] * x[j];
        loud.push(Math.sqrt(sum / step));
      }
      const limit = Math.max(0.004, [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.95)] * 0.09), parts: [number, number][] = [];
      loud.forEach((v, i) => {
        if (v < limit) return;
        const last = parts[parts.length - 1];
        if (last && i - last[1] <= 16) last[1] = i + 1;
        else parts.push([i, i + 1]);
      });
      console.debug("VOICE" + JSON.stringify({ seconds: +audio.duration.toFixed(2), parts: parts.filter(([a, b]) => b - a >= 6).map(([a, b]) => [+(a / 100).toFixed(2), +(b / 100).toFixed(2)]) }));
      continueRender(handle);
    })();
  }, [file, handle]);
  return <AbsoluteFill style={{ background: "#17132b" }} />;
};

const Root: React.FC = () => {
  const one = { fps: FPS, durationInFrames: 1 };
  return (
    <>
      <Composition
        id="Film"
        component={FilmView}
        fps={FPS}
        width={W}
        height={H}
        durationInFrames={Math.max(1, Math.round(lengthOf(scene) * FPS))}
        defaultProps={{ size: 1, samples: 8 }}
        calculateMetadata={({ props }) => ({ width: even(W * props.size), height: even(H * props.size) })}
      />
      <Composition id="Picture" component={Picture} {...one} width={W} height={H} defaultProps={{ time: 0 }} />
      <Composition id="Closeups" component={Closeups} {...one} width={CELL * 5} height={(CELL + 30) * 3} defaultProps={{ time: 0 }} />
      <Composition id="Sheet" component={Sheet} {...one} width={1920} height={rows * (CH + 34)} />
      <Composition id="Cast" component={Cast} {...one} width={PERSON * 8} height={castRows * (TALL + 34) + faceRows * (PERSON + 34)} />
      <Composition id="Voice" component={Voice} {...one} width={64} height={64} defaultProps={{ file: "" }} />
    </>
  );
};
registerRoot(Root);
