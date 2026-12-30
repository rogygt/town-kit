// The commands. Everything runs with Node, nothing has to be installed globally.
//   npm run picture -- <scene> <seconds>      one moment in full quality, plus close-ups of faces, hands and shoes
//   npm run sheet   -- <scene>                contact sheet: beginning, middle and end of every shot
//   npm run video   -- <scene>                the finished MP4   (--fast = small and quick, to check the movement)
//   npm run cast    -- [scene]                all people and all faces, alone and large
//   npm run voice   -- <recording>            when is something spoken? Gives the seconds for say()
//   npm run check   -- [scene]                type check without rendering
// <scene> is the name of a folder in scenes/ or the path of your own scene file. Without a scene you get the example.
// Results go to out/<scene>/ in the folder you are in.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const studio = path.dirname(fileURLToPath(import.meta.url));
const kit = path.resolve(studio, "../..");
const here = process.env.INIT_CWD ?? process.cwd();
const modules = [path.join(kit, "node_modules"), path.join(kit, "..", "..", "node_modules")].find((d) => fs.existsSync(path.join(d, "@remotion", "renderer")));
const stop = (text) => {
  console.error("\n" + text + "\n");
  process.exit(1);
};
if (!modules) stop(`Please run "npm install" in this folder first:\n${kit}`);

const args = process.argv.slice(2), command = args.shift(), options = {}, words = [];
for (const a of args) {
  const m = /^--([a-z]+)(?:=(.*))?$/.exec(a);
  if (m) options[m[1]] = m[2] ?? true;
  else words.push(a);
}
if (!["picture", "sheet", "video", "cast", "voice", "check"].includes(command)) stop(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(0, 10).join("\n").replace(/^\/\/ ?/gm, ""));

// ---- which scene? ----
const EXAMPLE = "whistle";
const isTime = (w) => /^[\d.,]+$/.test(w);
const wanted = words.find((w) => !isTime(w));
const findScene = () => {
  if (command === "voice" || (!wanted && command === "cast")) return path.join(studio, "none.ts");
  const w = wanted ?? EXAMPLE;
  const places = [path.resolve(here, w), path.resolve(here, w + ".ts"), path.resolve(here, w, "scene.ts"), path.join(kit, "scenes", w, "scene.ts")];
  return places.find((p) => fs.existsSync(p) && fs.statSync(p).isFile()) ?? stop(`I cannot find the scene "${w}". Looked here:\n${places.join("\n")}`);
};
const scene = findScene();
const recording = command === "voice" ? path.resolve(here, words[0] ?? "voice.mp3") : "";
if (recording && !fs.existsSync(recording)) stop(`I cannot find the recording ${recording}`);
const base = path.basename(scene).replace(/\.tsx?$/, "");
const name = base === "none" ? "people" : base === "scene" ? path.basename(path.dirname(scene)) : base;
const out = path.join(here, "out", name);
if (!recording) fs.mkdirSync(out, { recursive: true });

// ---- type check: finds most mistakes in seconds ----
const check = () => {
  const inside = scene.startsWith(kit + path.sep), config = path.join(out, "tsconfig.check.json");
  const slash = (p) => p.split(path.sep).join("/");
  if (!inside)
    fs.writeFileSync(
      config,
      JSON.stringify({
        extends: slash(path.join(studio, "tsconfig.json")),
        compilerOptions: { typeRoots: [slash(path.join(modules, "@types"))], paths: { "town-kit/*": [slash(kit) + "/*"], three: [slash(path.join(modules, "@types/three"))], "three/*": [slash(path.join(modules, "@types/three")) + "/*"] } },
        include: [],
        files: [slash(scene), slash(path.join(studio, "index.tsx")), slash(path.join(studio, "current-scene.d.ts"))],
      }),
    );
  try {
    execFileSync(process.execPath, [path.join(modules, "typescript/bin/tsc"), "-p", inside ? path.join(studio, "tsconfig.json") : config], { cwd: kit, stdio: "pipe" });
  } catch (e) {
    stop(`The code has a mistake:\n${e.stdout}`);
  } finally {
    if (!inside) fs.rmSync(config, { force: true });
  }
  console.log("Types are fine.");
};
if (!options.skipcheck && !recording) check();
if (command === "check") process.exit(0);

// ---- render ----
process.chdir(kit); // Remotion looks for its browser from here, so it is downloaded once and not again for every project
const { bundle } = await import("@remotion/bundler");
const { ensureBrowser, openBrowser, renderMedia, renderStill, selectComposition } = await import("@remotion/renderer");
const started = Date.now(), took = () => `${((Date.now() - started) / 1000).toFixed(0)} s`;
await ensureBrowser({ onBrowserDownload: () => (console.log("First run: Remotion downloads its own browser (one time, about 200 MB)."), { onProgress: () => {}, version: null }) });
// only the sound file is handed over, never the whole folder of the user
const sound = recording ? path.basename(recording) : /\bsound:\s*["'`]([^"'`]+)["'`]/.exec(fs.readFileSync(scene, "utf8"))?.[1], pub = fs.mkdtempSync(path.join(os.tmpdir(), "town-"));
if (sound) {
  const from = recording || path.join(path.dirname(scene), sound);
  if (!fs.existsSync(from)) stop(`The scene wants the sound "${sound}", but it is not next to the scene file.`);
  fs.mkdirSync(path.dirname(path.join(pub, sound)), { recursive: true });
  fs.copyFileSync(from, path.join(pub, sound));
}
const serveUrl = await bundle({
  entryPoint: path.join(studio, "index.tsx"),
  rootDir: kit,
  publicDir: pub,
  rspack: true,
  rspackOverride: (c) => ({ ...c, resolve: { ...c.resolve, alias: { ...c.resolve?.alias, "current-scene$": scene, "town-kit": kit }, modules: [modules, "node_modules"] } }),
});
const chromiumOptions = { gl: options.gl ?? (process.platform === "linux" ? "swangle" : "angle") };
const browser = await openBrowser("chrome", { chromiumOptions, logLevel: "error" });
const errors = [], heard = [];
const common = { serveUrl, puppeteerInstance: browser, chromiumOptions, timeoutInMilliseconds: 180000, logLevel: "error", onBrowserLog: (l) => (l.type === "error" ? errors.push(l.text) : l.text.startsWith("VOICE") && heard.push(l.text.slice(5))) };
const still = async (id, inputProps, file) => {
  const composition = await selectComposition({ ...common, id, inputProps });
  await renderStill({ ...common, composition, inputProps, output: path.join(out, file), overwrite: true });
  console.log(path.join(out, file));
};
let failed = "";
try {
  if (command === "picture") {
    const times = words.filter(isTime).flatMap((w) => w.split(",")).map(Number);
    for (const time of times.length ? times : [1]) {
      await still("Picture", { time }, `picture ${time}.png`);
      if (!options.plain) await still("Closeups", { time }, `picture ${time} close-ups.png`);
    }
  }
  if (command === "sheet") await still("Sheet", {}, "sheet.png");
  if (command === "cast") await still("Cast", {}, "cast.png");
  if (command === "voice") {
    const inputProps = { file: sound }, composition = await selectComposition({ ...common, id: "Voice", inputProps });
    await renderStill({ ...common, composition, inputProps, output: path.join(pub, "voice.png") });
    const { seconds, parts } = JSON.parse(heard[0]);
    console.log(`${recording}\n${seconds} seconds long, ${parts.length} spoken parts between the pauses:`);
    for (const [a, b] of parts) console.log(`  ${a.toFixed(2)} to ${b.toFixed(2)}`);
  }
  if (command === "video") {
    const inputProps = options.fast ? { size: 0.5, samples: 2 } : { size: 1, samples: Number(options.samples ?? 8) };
    const composition = await selectComposition({ ...common, id: "Film", inputProps });
    const file = path.join(out, options.fast ? `${name} preview.mp4` : `${name}.mp4`);
    let shown = -1;
    await renderMedia({
      ...common,
      composition,
      inputProps,
      codec: "h264",
      crf: 16,
      imageFormat: "jpeg",
      jpegQuality: 96,
      colorSpace: "bt709", // without this, red turns orange in some players
      concurrency: Number(options.tabs ?? 1),
      outputLocation: file,
      overwrite: true,
      onProgress: ({ progress }) => {
        const p = Math.floor(progress * 10) * 10;
        if (p > shown) console.log(`${(shown = p)} %, ${took()}`);
      },
    });
    console.log(file);
  }
} catch (e) {
  failed = [...new Set(errors), String(e?.message ?? e)].join("\n");
} finally {
  await browser.close({ silent: true }).catch(() => {});
  for (const d of [serveUrl, pub]) fs.rmSync(d, { recursive: true, force: true });
}
if (failed) stop(failed);
console.log(`Done in ${took()}.`);
process.exit(0);
