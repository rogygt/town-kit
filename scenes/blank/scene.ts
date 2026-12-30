// Start here: two shots, one person, day and night. Copy this file, give it a good name and make it yours.
import { MAYA } from "town-kit/people";
import { LOOK_UP, TALK, WALK, WAVE, film, say, walk } from "town-kit/town";

export default film({
  title: "My town",
  cast: { MAYA },
  street: { seed: 3 }, // another number is another street
  shots: { hello: 2, night: 2 },
  words: [say("In this town, something is *different*.", 0.2, 2), say("Only I know what.", 2.3, 3.5)],
  build: (w) => {
    const maya = w.person(MAYA);
    return {
      hello: {
        camera: [
          { from: [1.2, 1.4, 5.2], to: [0, 1.15, 0] },
          { from: [0.5, 1.4, 3.9], to: [0, 1.15, 0] },
        ],
        play: (t) => {
          const m = walk([0, 0, -1.4], [0, 0, 0], t, 0, 1.6);
          maya.show({ at: m.at, heading: 10, pose: m.there ? TALK(t) : WALK(m.way), face: w.speaks("smile") });
        },
      },
      night: {
        camera: [
          { from: [-0.4, 1.1, 4.8], to: [0, 1.25, 0], lens: 46 },
          { from: [-0.9, 0.9, 4.3], to: [0, 1.45, 0], lens: 46 },
        ],
        night: (t) => Math.min(1, t / 0.5), // the switch
        play: (t) => maya.show({ at: [0, 0, 0], heading: -10, pose: t < 1.3 ? LOOK_UP(t) : WAVE(t), face: t < 1.3 ? "surprised" : "wink" }),
      },
    };
  },
});
