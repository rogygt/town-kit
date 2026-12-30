// The example: seven sentences, eight shots, 15 seconds. The four boxes are marked below.
// Learn from it, then write your own story. This one is taken now.
import { LEO, MAYA, NOOR, OTIS, RUBY, SAM } from "town-kit/people";
import { CARRY, CHEER, LOOK_DOWN, SIT, STAND, WALK, at, block, chair, change, cup, ease, film, group, hop, note, plate, say, table, walk, type V3 } from "town-kit/town";

const COOK = { ...OTIS, apron: "#ffffff" };
const NEIGHBORS = [MAYA, SAM, NOOR, LEO, RUBY];

export default film({
  title: "In this town, your shoes come when you whistle",
  cast: { MAYA, SAM, NOOR, LEO, RUBY, OTIS, COOK },
  shots: { rule: 2.2, easy: 1.7, asleep: 1.9, march: 1.9, morning: 1.9, socks: 1.0, breakfast: 1.9, end: 2.4 },
  words: [
    say("In this town, your *shoes* come when you whistle.", 0.1, 2.1), //  1. a rule
    say("So nobody ever has to look for them.", 2.3, 3.8), //               2. everybody wants something from it
    say("But Otis whistles in his *sleep*.", 4.0, 5.6), //                  3. somebody pays the price
    say("So every night, all our shoes go to *him*.", 5.9, 7.6),
    say("And every morning, we stand at his door.", 7.8, 9.5),
    say("In *socks*.", 9.72, 10.4),
    say("Then he started making *breakfast*.", 10.75, 12.3), //             4. one small change fixes it
    say("Now nobody wants the shoes back.", 12.7, 14.5),
  ],
  build: (w) => {
    const door = w.street.doors[0], out = (o: number, side: number): V3 => w.street.before(door, o, side);
    const [maya, sam, noor, leo, ruby] = NEIGHBORS.map((look) => w.person(look));
    const otis = w.person(OTIS), cook = w.person(COOK);
    const pairs = [...NEIGHBORS.map((look) => w.shoes(look.shoes, look.size)), w.shoes("#7aa7ff"), w.shoes("#b795f0")];
    const notes = [0, 1, 2].map((i) => w.add(note(["#ffffff", "#ffd93b", "#ff8fb0"][i])));

    // things that never move
    const seat = out(0.75, 1.35);
    w.add(at(chair(), seat, door.heading));
    const breakfast = w.add(group(at(table(4.2), [0, 0, -2.2], 90), ...[-1, 1].map((q) => at(block(0.42, 0.36, 4, "#d9763c"), [q * 1.02, 0.18, -2.2]))));
    for (const [x, z, food] of [[-0.24, -0.75, "#e8a04c"], [0.24, -1.55, "#e8a04c"], [-0.24, -2.4, "#e8a04c"], [0.24, -3.1, "#e8a04c"]] as const) breakfast.add(at(plate(food), [x, 0.76, z]));
    for (const [x, z, color] of [[0.3, -0.72, "#5cc8b0"], [-0.28, -1.5, "#ff6f61"], [0.3, -2.45, "#7aa7ff"], [-0.3, -3.15, "#ffd23f"]] as const) breakfast.add(at(cup(color), [x, 0.76, z]));
    const porch = w.lamp([seat[0] + 1.7, 2.1, seat[2] + 0.7]);
    const tray = w.add(group(at(plate("#e8a04c"), [0, 0, 0], 0, 1.5)));

    /** Music notes that rise from a mouth, one after the other */
    const music = (from: V3, t: number, dx: number, dz: number, turn = 0) =>
      notes.forEach((n, i) => {
        const u = (t * 0.75 + i / 3) % 1;
        at(n, [from[0] + dx * (0.1 + 0.6 * u), from[1] + 0.02 + 0.8 * u + 0.04 * Math.sin(u * 12), from[2] + dz * (0.1 + 0.6 * u)], turn, 0.8 * ease(0, 0.15, u) * (1 - ease(0.8, 1, u)));
        n.visible = true;
      });
    /** Everything that is only there in some shots starts hidden. */
    const clear = () => {
      for (const o of [...notes, breakfast, tray]) o.visible = false;
      pairs.forEach((p) => p.hide());
      porch.intensity = 0;
    };

    return {
      // Maya whistles, her shoes come running down the street.
      rule: {
        camera: [
          { from: [-0.5, 0.75, 4.7], to: [0, 0.95, 0] },
          { from: [-0.75, 0.75, 3.9], to: [0, 0.88, 0] },
        ],
        play: (t) => {
          clear();
          const s = walk([-0.85, 0, -6.4], [-0.42, 0, 0.62], t, 0, 3.6);
          maya.show({ at: [0.24, 0, 0], heading: -8, shoes: false, pose: { ...STAND(t), turn: -14 * ease(1.1, 1.6, t), nod: 14 * ease(1.3, 1.7, t) }, face: t < 1.75 ? "whistle" : "happy" });
          pairs[0].show({ at: s.at, heading: s.heading, way: s.there ? undefined : s.way, stride: 1.3 });
          if (t < 1.8) music(maya.mouth(), t, 1, 0.1);
        },
      },
      // Three neighbors at once: whistle, hop, done.
      easy: {
        camera: [
          { from: [0.9, 1.25, 4.9], to: [0, 0.85, -0.4], lens: 47 },
          { from: [0.3, 1.25, 4.5], to: [0, 0.85, -0.4], lens: 47 },
        ],
        play: (t) => {
          clear();
          const places: V3[] = [[-0.72, 0, -1.05], [0.72, 0, -1.25], [0.02, 0, 0]];
          [sam, noor, leo].forEach((p, i) => {
            const go = 0.62 + i * 0.13, on = t > go + 0.33, [x, , z] = places[i], front = z + 0.42;
            const s = walk([x + (i === 1 ? 2.2 : -2.2), 0, front], [x, 0, front], t, go - 0.62, 3.7);
            if (!on) pairs[i + 1].show({ at: s.at, heading: s.there ? 0 : s.heading, way: s.there ? undefined : s.way, stride: 1.2 });
            const jump = hop(go, go + 0.36, 0.42, t); // out of the socks, into the shoes
            p.show({ at: [x, 0, z + 0.42 * ease(go, go + 0.36, t)], shoes: on, pose: jump > 0 ? { ...CHEER(0), jump } : { ...STAND(t), nod: on ? 0 : 10 }, face: on ? "laugh" : "whistle" });
          });
        },
      },
      // Night. Otis sleeps in front of his door and whistles.
      asleep: {
        camera: [
          { from: out(4.6, 0.2), to: [seat[0], 0.95, seat[2]] },
          { from: out(3.5, 0.5), to: [seat[0], 1.05, seat[2]] },
        ].map((v) => ({ ...v, from: [v.from[0], 1.25, v.from[2]] as V3 })) as [{ from: V3; to: V3 }, { from: V3; to: V3 }],
        night: 1,
        play: (t) => {
          clear();
          otis.show({ at: [seat[0], 0.45, seat[2]], heading: door.heading, pose: { ...SIT(t), nod: 12 + 3 * Math.sin(t * 2.4), tilt: 14, armL: 40, armR: 40, outL: -4, outR: -4 }, face: change("asleep", { mouth: "whistle" }) });
          music(otis.mouth(), t, 0.15, -1, 90);
          porch.intensity = 4;
        },
      },
      // All shoes of the town walk to him.
      march: {
        camera: [
          { from: [0.75, 0.4, 2.4], to: [-0.1, 0.62, -4] },
          { from: [-0.75, 0.45, 2.4], to: [0, 0.62, -4] },
        ],
        night: 1,
        play: (t) => {
          clear();
          pairs.forEach((p, i) => {
            const z = -9.2 + i * 1.05 + 2.3 * t, x = i % 2 ? 0.28 : -0.42;
            p.show({ at: [x, 0, z], way: z + 10 + i * 0.21, stride: 0.95 });
          });
        },
      },
      // Morning, seen with the eyes of Otis. Heading -90 = they look at him.
      morning: {
        camera: [
          { from: [seat[0] - 0.4, 1.25, seat[2]], to: [1, 0.95, seat[2]], lens: 48 },
          { from: [seat[0] + 0.5, 1.25, seat[2]], to: [1, 0.95, seat[2]], lens: 48 },
        ],
        play: (t) => {
          clear();
          const spots: [number, number][] = [[-0.98, 0.7], [0.55, 1.75], [-0.52, 1.9], [0.06, 0.35], [1.06, 0.75]];
          [maya, sam, noor, leo, ruby].forEach((p, i) => {
            const [side, back] = spots[i];
            p.show({ at: [0.2 + back, 0, seat[2] + side], heading: -90, shoes: false, pose: i === 3 ? { ...STAND(t), tilt: 10 } : { ...STAND(t + i), armL: i === 0 ? 0 : 4, nod: 4 }, face: (["bored", "angry", "bored", "sad", "angry"] as const)[i] });
          });
          pairs.forEach((p, i) => p.show({ at: [-2.6 + 0.5 * Math.floor(i / 4), 0, seat[2] - 0.98 + 0.62 * (i % 4) + 0.25 * Math.floor(i / 4)], heading: 90 + [12, -20, 30, -8, 5, -32, 18][i] }));
        },
      },
      // One low ride along the socks.
      socks: {
        camera: [
          { from: [-2.5, 0.6, seat[2] - 0.8], to: [0.4, 0.02, seat[2] - 0.7], lens: 34 },
          { from: [-2.5, 0.6, seat[2] + 0.8], to: [0.4, 0.02, seat[2] + 0.7], lens: 34 },
        ],
        play: (t) => {
          clear();
          [maya, noor, leo, ruby, sam].forEach((p, i) => p.show({ at: [0.4, 0, seat[2] - 1.7 + i * 0.86], heading: -90 + [6, -5, 8, -6, 4][i], shoes: false, pose: { ...LOOK_DOWN(t), legL: 9 * Math.max(0, Math.sin(t * 11 + i * 2)) }, face: "bored" }));
        },
      },
      // The small change: he brings pancakes.
      breakfast: {
        camera: (t, k) => {
          const z = 1.4 * t; // the camera walks backward in front of him
          return { from: [0.9 - 0.5 * k, 1.3, -1.2 + z], to: [0, 1.0, -5.2 + z] };
        },
        play: (t) => {
          clear();
          const way = 1.4 * t, step = Math.sin((way / 0.6) * Math.PI);
          cook.show({ at: [0, 0, -5.2 + way], pose: { ...WALK(way), ...{ armL: 54 + step, armR: 54 + step, outL: -7, outR: -7 } }, face: t < 0.5 ? "smile" : "laugh" });
          const l = cook.hand(1), r = cook.hand(-1);
          at(tray, [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + 0.07, (l[2] + r[2]) / 2 + 0.06]);
          tray.visible = true;
        },
      },
      // Everybody eats. The shoes stand alone in the front.
      end: {
        camera: [
          { from: [0.7, 2.5, 4.3], to: [0, 0.7, -1.4], lens: 45 },
          { from: [0.2, 1.35, 5.2], to: [0, 0.7, -1.4], lens: 45 },
        ],
        play: (t) => {
          clear();
          breakfast.visible = true;
          const eat = (side: 1 | -1, z: number, size = 1) => ({ at: [side * 1.02, size < 1 ? 0.44 : 0.36, z] as V3, heading: side * -90 + side * 26, shoes: false });
          maya.show({ ...eat(-1, -1.05), pose: { ...SIT(t), armL: 60, armR: 66 + 8 * Math.sin(t * 6) }, face: "laugh" });
          leo.show({ ...eat(1, -1.0, 0.7), pose: { ...SIT(t), armL: 58, armR: 160, outR: 14 + 14 * Math.sin(t * 10) }, face: "laugh" });
          noor.show({ ...eat(-1, -2.5), pose: { ...SIT(t + 1), armL: 62, armR: 62, tilt: 5 }, face: "happy" });
          sam.show({ ...eat(1, -2.3), pose: { ...SIT(t + 2), armL: 64 + 7 * Math.sin(t * 5), armR: 60 }, face: "happy" });
          ruby.show({ ...eat(1, -3.6), pose: { ...SIT(t), armL: 60, armR: 60 }, face: "laugh" });
          cook.show({ at: [-0.1, 0, -4.9], pose: CARRY(t), face: "happy" });
          const l = cook.hand(1), r = cook.hand(-1);
          at(tray, [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + 0.07, (l[2] + r[2]) / 2 + 0.06]);
          tray.visible = true;
          pairs.slice(0, 5).forEach((p, i) => p.show({ at: i < 3 ? [-0.46 + i * 0.57, 0, 1.4] : [-0.18 + (i - 3) * 0.57, 0, 0.92], heading: 180, way: i === 3 && t > 1.2 && t < 2 ? t * 0.6 : undefined, stride: 0.3 }));
        },
      },
    };
  },
});
