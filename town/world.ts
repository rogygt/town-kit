// The world of one film: the street, the people and the things.
import * as THREE from "three";
import { type Face, change } from "./face";
import type { Film } from "./film";
import { type Look, Person } from "./person";
import { Street } from "./street";
import { Shoes, block } from "./things";
import { wordAt } from "./words";

export class World {
  scene = new THREE.Scene();
  street: Street;
  people: Person[] = [];
  /** set by the stage before every picture: seconds since the film began */
  time = 0;
  constructor(private film: Film) {
    this.street = new Street(this.scene, film.street);
  }
  /** Makes a person. They are invisible until show() is called, and hidden again in every new shot. */
  person(look: Look) {
    const p = new Person(look);
    this.people.push(p);
    this.scene.add(p.root);
    return p;
  }
  /** Puts things into the world: w.add(at(chair(), [1, 0, -2], 90)) */
  add<T extends THREE.Object3D>(thing: T): T {
    this.scene.add(thing);
    return thing;
  }
  /** A small warm light. Change its intensity in play(): 0 = off, 8 = a lamp next to a door. */
  lamp(place: [number, number, number], color = "#ffb45c") {
    const l = new THREE.PointLight(color, 0, 9, 1.6);
    l.position.set(...place);
    return this.add(l);
  }
  /** Shoes without anybody in them */
  shoes(color: string, size = 1) {
    const s = new Shoes(color, size);
    this.scene.add(s.root);
    return s;
  }
  block(w: number, h: number, d: number, color: string, round?: number) {
    return this.add(block(w, h, d, color, round));
  }
  /** The face of somebody who speaks the words on the screen: the mouth opens with every word and is closed in every pause. */
  speaks(face: Face = "calm"): Face {
    const word = wordAt(this.film, this.time);
    if (!word) return face;
    const t = this.time - word.from, rest = word.to - this.time;
    return t % 0.24 < 0.14 && (rest > 0.04 || word.to - word.from < 0.15) ? change(face, { mouth: "talk" }) : change(face, { mouth: "line" });
  }
}
