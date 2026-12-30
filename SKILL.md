---
name: town-kit
description: Make an upright "In this town ..." story Short from one sentence. Block people with painted faces live in a colorful street that can switch between day and night, every shot has one camera ride, the words appear one after the other, and the result is a finished MP4 (1080 x 1920). All code, three.js and Remotion, no Blender, no image files, no Roblox. Use when the user wants an In This Town story, a block character story Short, a Roblox style story Short, a talking block town, or asks to put a new person, rule or shot into such a film.
---

# town-kit

The user brings the rule of a town and a recording or just the text. You write one scene file, look at pictures, fix what is wrong, then render the film. `KIT` below is the folder of this file.

## Set up (once)
```
cd KIT && npm install
node KIT/town/studio/make.mjs picture whistle 6.9
```
If the user pastes the GitHub link and says "install this": clone it to `~/.claude/skills/town-kit`, run the two lines above, show the picture, then ask for the rule of their town. The first picture downloads Remotion's own browser once, about 200 MB, tell the user. Do not install anything globally. `npm install` prints warnings (audit, blocked install scripts), that is normal and the kit works. Never run `npm audit fix --force` here, it changes the fixed versions.

## The commands
Run them in the user's folder. Results land there in `out/<scene>/`.
```
node KIT/town/studio/make.mjs cast    scene.ts            all people of the scene from four sides, plus all faces
node KIT/town/studio/make.mjs voice   voice.mp3           the seconds in which something is spoken
node KIT/town/studio/make.mjs picture scene.ts 1.2,3.4    these moments in full quality, plus "close-ups" of faces, shoes and hands
node KIT/town/studio/make.mjs sheet   scene.ts            beginning, middle and end of every shot
node KIT/town/studio/make.mjs video   scene.ts --fast     small quick film to check the movement
node KIT/town/studio/make.mjs video   scene.ts            the finished MP4
node KIT/town/studio/make.mjs check   scene.ts            finds typing mistakes in seconds
```
Give the scene file a good name (`bus-stop.ts`), the results are named after it. Render one thing at a time. The full film takes the longest, so it comes last.

# How to work

## 1. The rule belongs to the user
- **Never invent the rule yourself.** Everybody who asks an AI for a town gets the same ones: you shrink when you say sorry, there is only one yawn, gravity turns off at night. All of them exist many times already. If the user has no idea, ask about something only they have: a job, a neighbor, a grandparent, a habit, something that annoyed them this week.
- **Search YouTube for the rule before you build** ("in this town" plus the rule, in two or three wordings), or ask the user to. Tell them honestly how often it is already there. If it is, look together for the twist that only this user would tell, or for another rule.
- **Do not copy other people's work.** No characters, names, titles, logos, stories or voices of other channels, films or games. No Roblox logo, no Roblox models, and never say or write that the film comes from Roblox. If the user asks for a copy, offer the same feeling with something of their own.

## 2. Four boxes
Write this down with the user and show it before you code:
1. **A rule.** One sentence, "In this town, ...". You must be able to SEE it in the first two seconds.
2. **Everybody wants something from it.** Two or three people who use it, each for a different reason. The funny part.
3. **Somebody pays the price.** One person for whom the rule is bad. The quiet part.
4. **One small change fixes it.** Not a new magic rule, but something small that somebody does. It should come from the rule itself. The last picture is the answer.

Then read it aloud. Short sentences, easy words, about 3 words per second. 40 words are 15 seconds, 150 words are one minute. Cut every sentence that the picture already says.

## 3. Shots
- A new shot about every 2 seconds, with a new distance or angle: wide, half, face, from above, low at the ground. A quiet moment may be longer.
- **One ride per shot.** Closer, sideways, up or backward, never two things at once, never shaking. Short way: half a meter to a meter and a half in two seconds.
- Shot 1 shows the rule happening, not somebody who stands and talks.
- Day and night tell something. Change them when the story turns, not for decoration.
- It should work without sound: if the rule cannot be seen, find a thing that shows it (music notes for whistling, a sign, a pile of shoes).

## 4. People alone
Write the people first and look at them with `cast`. Everybody needs an own color for the shirt and an own outline (hat, bun, curls, size), then you know them when they are tiny.

## 5. One picture, very large
Build one shot, render ONE `picture` and open both files. Check in the close-ups:
- **Face:** free, no hand, hat or word in front of it. Does it show the right feeling?
- **Shoes:** on the ground, not in it and not above it, with a shadow.
- **Hands:** they do not go through the body, a table or another person. A thing that is carried lies on the hands: use `hand()`.
- **Nobody stands inside something:** two people need 1 meter from middle to middle.
- **Edges:** nothing important near the left and right edge, nothing important in the lowest fifth, there the app shows its buttons.

## 6. Sheet, movement, film
All shots, then `sheet`: does something change in every shot? Is somebody cut off? Then `video --fast` and look at three moments of every fast movement, 0.1 seconds apart. Show the user the sheet. Only when they are happy, render the film and look at a few pictures of the finished file.

# The scene file
Start from `KIT/scenes/blank/scene.ts` (two shots). Read `KIT/scenes/whistle/scene.ts` once before you build: eight shots with a chase, a jump, a sleeper, a crowd, a ride at the ground, a tray in two hands and a table full of people. The example is for learning. If the user wants to publish it, say that this story is taken and help them find their own.

```ts
import { MAYA } from "town-kit/people";
import { WALK, STAND, film, say, walk, type Look } from "town-kit/town";

const GRANDPA: Look = { skin: "#f6cfae", top: "#4f9d69", trousers: "#5a4636", shoes: "#2f3550", socks: "#ffffff", beard: "#eeebe4", glasses: "#2b2230" };

export default film({
  title: "In this town ...",
  cast: { MAYA, GRANDPA },                    // for the command cast
  street: { seed: 12 },                       // another number, another street
  sound: "voice.mp3",                         // optional, lies next to this file
  shots: { rule: 2.1, night: 2 },             // the cut list, seconds
  words: [say("In this town, the *night* waits for you.", 0.1, 2)],
  build: (w) => {                             // runs once: make people and things
    const maya = w.person(MAYA);
    return {                                  // one entry per shot
      rule: {
        camera: [{ from: [1, 1.3, 5], to: [0, 1.1, 0] }, { from: [0.4, 1.3, 4], to: [0, 1.1, 0] }],
        play: (t, k) => {                     // t = seconds in this shot, k = 0 to 1
          const m = walk([0, 0, -3], [0, 0, 0], t, 0, 1.6);
          maya.show({ at: m.at, heading: m.there ? 0 : m.heading, pose: m.there ? STAND(t) : WALK(m.way), face: "smile" });
        },
      },
      night: { camera: ..., night: (t) => Math.min(1, t / 0.4), play: ... },
    };
  },
});
```
- **Places:** x goes right, y up, z toward the camera, in meters. The road is 9 m wide around x = 0 and goes from z = 20 to z = -80, its top is y = 0. House fronts are at x = -5.7 and 5.7, lamps at x = -4.1 and 4.1, z = 1, -10, -21. A grown-up is 1.6 m tall, a face is at y = 1.33.
- **Camera:** `[start, end]`, both with `from` (where it stands) and `to` (what it looks at), `lens` is optional (38 normal, 30 near, 50 for a group). An upright picture is narrow: at 5 meters and lens 38 you see 1.9 m from left to right. For a group stack people in depth, small ones in front, or use lens 46 to 50. For a camera that walks along, give a function of (t, k).
- **Night:** `night` is 0 for day, 0.5 for dusk, 1 for night, or a function. `w.lamp([x, y, z])` is an extra warm light, set its `intensity` in `play` (0 is off).
- **play() must only depend on t.** It is called in any order. No counters, no `Math.random` (use `random(seed)`), no state from the picture before.
- People are hidden until `show()` is called, in every shot again. Other things stay where you put them: set `visible` in every shot, see `clear()` in the example.
- `film({ size: [1920, 1080] })` makes a wide film.

## The words
`say("Your *shoes* come when you whistle.", from, to)`: from and to are seconds of the whole film, every word gets its share, the word in stars gets the accent color. With a recording: run `voice`, it lists the spoken parts. Match them with the sentences by their order and length, then use exactly these seconds. Cut the shots about 0.1 seconds before a sentence begins. If you know the start of every word, give a list instead of `from`.
Style: `wordStyle: { color, accent, height }`. Height 0.67 is the default, keep it between 0.55 and 0.78 and move it if a word covers a face.

## show()
`at` point between the shoes. `heading` where they look: 0 to the camera, 90 right, 180 away, -90 left. `pose`, `face`, `shoes: false` (socks), `size`.

**Faces:** calm, smile, happy, laugh, surprised, sad, worried, angry, bored, asleep, smirk, wink, whistle, talk. Change one part with `change("asleep", { mouth: "whistle" })`. Eyes: open, wide, closed, happy, half, small. Mouths: smile, laugh, line, oh, sad, smirk, talk, whistle, teeth. Brows: none, normal, up, angry, worried.
**Somebody who speaks moves the mouth:** `face: w.speaks("smile")` opens it with every word on the screen. Everybody else keeps the mouth closed.
**Poses:** `STAND(t) WALK(way) RUN(way) WAVE(t, 1 or -1) CHEER(t) POINT(height) CARRY(t) SHRUG(t) LOOK_UP(t) LOOK_DOWN(t) NOD(t) SHAKE(t) TALK(t) SIT(t)`. Change one number: `{ ...STAND(t), turn: 30, nod: 10 }`. Blend with `mix(a, b, 0 to 1)`.
**Walking:** the legs follow the way, not the time, then no shoe slides. `walk(from, to, t, start, speed)` gives `at`, `heading`, `way`, `there`. Walking is 1.4 to 1.7 meters per second, running 3 to 4.
**Sitting:** `at` is the height of the seat: 0.45 on `chair()`, 0.36 on a low bench at `table()`. The legs go straight forward, so leave half a meter.
**Holding:** after `show()`, `p.hand(1)` (left) and `p.hand(-1)` (right) say where the hands are, `p.mouth()` where the mouth is. Put the thing there in the same `play`.
**Look:** skin, top, trousers, shoes, socks, hair (style short, long, bun, curls and a color), hat (style cap or straw), beard, glasses, apron, stripe, lashes, cheeks, size (0.7 is a child).

## Street and things
`street: { seed, houses, walls, roofs, trees, meadow, paving, tower }`: change seed and colors, then it is the user's own town and not the one of everybody else. `w.street.doors` lists all front doors from near to far (left, right, left, ...), `w.street.before(door, out, side)` gives a point in front of one, `door.heading` looks out of the house.
Things: `block(w, h, d, color, round)`, `at(thing, [x, y, z], turn, size)`, `group(...)`, `chair() table(length) plate(food) cup(color) box() note() sign("words")`, `w.shoes(color)`. Add them with `w.add()`. Build everything else from blocks: a bed is three, a bus is ten. Two or three clear shapes in full colors, no textures from the internet. For anything special use three.js directly.
A second place (a room, a classroom): build floor, back wall and three things far away, for example around x = 60, and put the camera there. Nobody will ever see the rest.

# Real traps
- **A word covers the thing it talks about.** Look at the sheet: "socks" and no socks to see. Move the thing up with the camera, not the word down.
- **Somebody is cut off.** An upright picture is very narrow. Go further back or stack in depth.
- **A hand in front of a face.** With raised arms, raise the one that is further away from the camera, or give `outL` and `outR` more.
- **Things go through legs.** Whatever comes to a person stops in front, z + 0.4.
- **Something large in front of the camera.** Whatever runs toward the camera has to end 1.5 meters before it.
- **Everybody moves the same way.** Give each person another start: `STAND(t + i)`.
- **Too dark at night.** Put a `w.lamp()` in front of the face, a bit above, 1.5 meters away.
- **The last word hangs over the cut.** It disappears by itself. If the sentence is longer than the shot, the shot is too short.
- **Colors are different after cutting with ffmpeg.** Keep bt709.

# When something fails
- The commands print the mistake. Fix the first one first.
- "Cannot find module": `npm install` was not run in KIT.
- Black picture or no WebGL: try `--gl=angle`, `--gl=egl` or `--gl=swangle` (slow, but works without a graphics card).
- Computer gets slow: close other programs, use `--fast` first.

# License
The kit is MIT, by rogygt. It has nothing to do with Roblox and contains nothing from Roblox. Remotion, which makes the video, has its own license: free for individuals and small companies, details at remotion.dev/license. Tell the user once if they work for a company.
