# town-kit

**Free. MIT license.**

Make a block town story like the one in the video. You bring the rule of your town, Claude Code builds it: one colorful street, people made of blocks, a camera ride in every shot, a cut about every two seconds, one word at a time on the screen. The result is a finished upright video (1080 × 1920, MP4).

You get:
- **The street**, with houses, lamps, trees and a tower. Another number gives you another street.
- **The switch for day and night.** 0 is day, 0.5 is dusk, 1 is night with stars, a moon and lights in the windows.
- **Six people** with 14 faces. They walk, run, wave, cheer, sit, carry, nod, shrug and whistle. You change a color or a hair style and somebody new lives in your town.
- **Camera rides**, one per shot: where it starts, where it ends, done.
- **The words**, one after the other. Give it your recording and it finds out when you speak.
- **The four boxes** for the story, and a finished example with eight shots: *In this town, your shoes come when you whistle.*

Everything is code. No Blender, no image files, no account.

## Install
You need [Claude Code](https://claude.com/claude-code) and [Node.js](https://nodejs.org) 18 or newer. Made for Mac and Windows, tested on a Mac.

Open Claude Code in a new folder and paste this:

> https://github.com/rogygt/town-kit
> Install this for me.

Claude puts the kit into your skills folder, runs `npm install` once and shows you a first picture. The first picture takes longer, because Remotion downloads its own browser once (about 200 MB).

By hand: put the folder `town-kit` into `~/.claude/skills/` and run `npm install` inside it.

## Your story in four boxes
1. **A rule.** In this town, ...
2. **Everybody wants something from it.**
3. **Somebody pays the price.**
4. **One small change fixes it.**

Write one or two sentences into every box. Example from the kit:

| Box | Sentence |
|---|---|
| A rule | In this town, your shoes come when you whistle. |
| Everybody wants something from it | So nobody ever has to look for them. |
| Somebody pays the price | But Otis whistles in his sleep. So every night, all our shoes go to him. And every morning, we stand at his door. In socks. |
| One small change fixes it | Then he started making breakfast. Now nobody wants the shoes back. |

**Search your rule on YouTube before you build anything.** Really do it. The first three rules for the example in this kit were "you shrink when you say sorry", "there is only one yawn" and "you can only wave once a day". Then came the search (December 30, 2026): every one of them was already there, the first one more than ten times. If a rule comes to your mind in five seconds, it came to everybody's mind. So take something that only you have: your job, your street, your grandma, the thing that annoys you every morning.

## Then tell Claude
> In this town, the bus only comes if nobody is waiting for it. Here are my four boxes: ...

> Make my grandpa: white hair, green sweater, always carries a ladder.

> Here is my recording, voice.mp3. Put the words on the screen and cut the shots to it.

Claude first shows you the shots in words, then one picture, then all shots on one sheet, then the film. Say exactly what is wrong, one thing at a time. That works much better than "make it better".

## Commands
Inside the folder `town-kit`:
```
npm run picture -- whistle 6.9     one moment, plus close-ups of faces, shoes and hands
npm run sheet -- whistle           beginning, middle and end of every shot
npm run video -- whistle           the finished MP4   (add --fast for a small quick one)
npm run cast                       all people and all faces
npm run voice -- voice.mp3         when is something spoken?
```
`whistle` is the example. It is there so you can look inside and change things. `blank` has only two shots, start your own film from there.

## Good to know
- **This kit has nothing to do with Roblox.** It is not made by Roblox, not approved by Roblox and not connected to Roblox in any way. There is no Roblox logo, no Roblox model and no Roblox file in it. The people and the street are my own block drawings in code. Please do not put logos, game characters or characters of other channels into your film.
- The main character of my video is not in the kit. Make your own, it takes one message.
- The example is a story that is now taken. For your channel, bring your own.
- The kit has no voice, no music and no sounds. Record your own voice, it is worth it.
- `npm install` prints a few warnings about the tools behind Remotion. The kit runs fine with them. Do not run `npm audit fix --force`, it changes the versions and can break the kit.
- The code of this kit is free to use, also for videos that make money (MIT license, see `LICENSE`).
- The kit uses [Remotion](https://www.remotion.dev) to make the video. Remotion has its own license. It is free for individuals and small companies, please read the [Remotion license](https://www.remotion.dev/license) yourself.
