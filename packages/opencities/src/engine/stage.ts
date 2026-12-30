import * as THREE from "three";

/**
 * Where things wait that are new in a city, such as the streets and signs around someone who starts to walk.
 * Whatever is added stays out of sight until `ready` says that the graphics chip can draw it. Drawn at once, the page would freeze until the chip has its programs.
 * Its parts can be shown, hidden and removed as in any other scene.
 */
export class Stage extends THREE.Scene {
  private ready: (what: THREE.Object3D) => Promise<unknown>;
  private waiting = new Set<Promise<void>>();
  constructor(ready: (what: THREE.Object3D) => Promise<unknown>) { super(); this.ready = ready; }

  add(...parts: THREE.Object3D[]) {
    const wait = new THREE.Group();
    wait.visible = false;
    wait.add(...parts);
    // A shape that is still empty gets its corners later. Without a position, three.js would prepare a program that nothing uses.
    wait.traverse((o) => { const shape = (o as THREE.Mesh).geometry; if (shape && !shape.attributes.position) shape.setAttribute("position", new THREE.Float32BufferAttribute([], 3)); });
    super.add(wait);
    // Whoever adds something may still be giving it its picture, which changes the program.
    const done: Promise<void> = Promise.resolve().then(() => (wait.children.length ? this.ready(wait) : undefined)).catch(() => {}).then(() => { wait.visible = true; this.waiting.delete(done); });
    this.waiting.add(done);
    return this;
  }

  remove(...parts: THREE.Object3D[]) {
    for (const part of parts) if (part.parent === this) super.remove(part); else if (part.parent?.parent === this) part.removeFromParent();
    return this;
  }

  /** Waits until everything added so far can be drawn, or for `most` milliseconds. What isn't ready by then appears later. */
  async settled(most = 2000) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([Promise.all(this.waiting), new Promise((done) => { timer = setTimeout(done, most); })]);
    clearTimeout(timer);
  }
}
