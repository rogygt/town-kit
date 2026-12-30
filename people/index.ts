// Six neutral people. Change a color or a hair style and somebody new lives in your town.
import type { Look } from "../town/person";

export const MAYA: Look = { skin: "#f0b98f", top: "#ff6f61", trousers: "#34406b", shoes: "#ffd23f", socks: "#5cc8b0", hair: { style: "long", color: "#6a3520" }, lashes: true };
export const SAM: Look = { skin: "#8d5a3b", top: "#ffc94a", trousers: "#3e7d5a", shoes: "#ffffff", socks: "#ff6f61", hair: { style: "short", color: "#1f1a1d" }, stripe: "#fff6e0" };
export const OTIS: Look = { skin: "#f6cfae", top: "#6f9df2", trousers: "#5a4636", shoes: "#2f3550", socks: "#e9e6e0", beard: "#eeebe4", hat: { style: "straw", color: "#e8c67a" } };
export const NOOR: Look = { skin: "#c98a5f", top: "#b795f0", trousers: "#4b3f72", shoes: "#ff5d73", socks: "#ffd23f", hair: { style: "bun", color: "#3a2230" }, glasses: "#2b2230", lashes: true };
export const LEO: Look = { skin: "#f3c39c", top: "#4bbfa6", trousers: "#41435e", shoes: "#ff9a4d", socks: "#7aa7ff", hair: { style: "short", color: "#d98f2c" }, hat: { style: "cap", color: "#e8483f" }, size: 0.74 };
export const RUBY: Look = { skin: "#9c6442", top: "#ff9a4d", trousers: "#2f4f7f", shoes: "#8fd36a", socks: "#f58fb5", hair: { style: "curls", color: "#2a1a18" }, lashes: true };

export const PEOPLE = { MAYA, SAM, OTIS, NOOR, LEO, RUBY };
