import * as THREE from "three";
import { insideOf, type Junctions } from "./boxes.ts";
import type { World } from "./collide.ts";
import { GREEN, ROUND, YELLOW } from "../traffic.ts";
import type { Piece, Roads } from "./roads.ts";
import type { Post } from "./things.ts";

export type LampSpot = readonly [x: number, y: number, z: number, wide: number];
const REACH = 280, AGAIN = 70, MOST = 700, NAMED = 140;

/** Joins colored pieces into one shape, so all posts of a kind are drawn at once. */
export function join(list: [g: THREE.BufferGeometry, color: string, lens?: number][]) {
  const position: number[] = [], normal: number[] = [], color: number[] = [], lens: number[] = [];
  for (const [g, c, l = -1] of list) {
    const f = g.index ? g.toNonIndexed() : g, rgb = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace).toArray();
    position.push(...f.attributes.position.array); normal.push(...f.attributes.normal.array);
    for (let i = 0; i < f.attributes.position.count; i++) { color.push(...rgb); lens.push(l); }
    g.dispose(); f.dispose();
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a, n] of [["position", position, 3], ["normal", normal, 3], ["aColor", color, 3], ["aLens", lens, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
  return g;
}

const vertex = /* glsl */ `
  attribute vec3 aColor; attribute float aLens; attribute float aFirst;
  varying vec3 vColor; varying vec3 vOut; varying float vLens; varying float vFirst; varying float vDist;
  void main() {
    vColor = aColor; vLens = aLens; vFirst = aFirst; vOut = mat3(instanceMatrix) * normal;
    #ifdef USE_INSTANCING_COLOR
      if (aColor.r > 0.99) vColor = instanceColor;
    #endif
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const fragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uFar, uRound;
  varying vec3 vColor; varying vec3 vOut; varying float vLens; varying float vFirst; varying float vDist;
  void main() {
    vec3 c = vColor * (uShade * 0.8 + uBeam * 0.4 * max(dot(normalize(vOut), uSun), 0.0) * (1.0 - uStorm * 0.75));
    if (vLens > 2.5) c = mix(c, vec3(1.0, 0.90, 0.68), uNight);
    else if (vLens > -0.5) {
      // Red is 0, yellow is 1 and green is 2. One street waits while the other goes.
      float t = mod(uRound + (vFirst > 0.5 ? 0.0 : ${(ROUND / 2).toFixed(1)}), ${ROUND.toFixed(1)}), now = t < ${GREEN.toFixed(1)} ? 2.0 : t < ${YELLOW.toFixed(1)} ? 1.0 : 0.0;
      c = abs(vLens - now) < 0.5 ? (vLens < 0.5 ? vec3(1.0, 0.20, 0.14) : vLens < 1.5 ? vec3(1.0, 0.76, 0.18) : vec3(0.24, 0.98, 0.56)) : vColor * 0.35;
    }
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 1.0);
  }`;

/** How posts and postboxes are lit. `uRound` is the time that traffic lights follow. */
export const paintOf = (uniforms: Record<string, THREE.IUniform>, round: THREE.IUniform<number> = { value: 0 }) => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...uniforms, uRound: round } });

/** Where traffic lights stand: before each crossing of two main streets, on the side people drive on. `turn` faces the drivers. */
export function signalsNear(roads: Roads, x: number, z: number, far: number, left = false, inside: (x: number, z: number) => boolean = () => false) {
  const pieces = [...roads.near(x, z, far)], met = roads.crossings(pieces), out: { x: number; z: number; turn: number; first: boolean }[] = [];
  for (const p of pieces) for (const c of met.get(p.road) ?? []) for (const way of [-1, 1]) {
    const s = c.at - p.from + way * (c.half + 3);
    if (s < 0 || s > p.long) continue;
    const side = (left ? way : -way) * (p.width / 2 + 0.9), at = s - way * 0.6, px = p.ax + p.dx * at - p.dz * side, pz = p.az + p.dz * at + p.dx * side;
    // Never in the middle of a junction with a divided road.
    if (inside(p.ax + p.dx * s, p.az + p.dz * s)) continue;
    // Never in another street, and never two in one spot.
    if (Math.hypot(px - x, pz - z) > far || roads.edge(px, pz) < 0.4 || out.some((o) => Math.hypot(o.x - px, o.z - pz) < 2.5)) continue;
    out.push({ x: px, z: pz, turn: Math.atan2(p.dx * way, p.dz * way), first: c.first });
  }
  return out;
}
/** The street a lamp belongs to: the one whose edge it stands on. */
export function streetOf(roads: Roads, [x, , z, wide]: LampSpot) {
  let best: Piece | null = null, near = 0.6;
  for (const p of roads.near(x, z, wide / 2 + 1)) { const off = Math.abs(roads.away(p, x, z) - wide / 2); if (p.width === wide && off < near) { near = off; best = p; } }
  return best;
}

const IRON = "#2e3234", STONE = "#b8ab94", STONE_DARK = "#9a8c74", GLASS = "#d9d4c4";
const boxAt = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A straight iron bar between two points. Open-ended: its ends are buried in what it joins. */
const bar = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number) => {
  const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz), mid = a.clone().add(b).multiplyScalar(0.5);
  return new THREE.CylinderGeometry(r, r, a.distanceTo(b), 5, 1, true)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()))
    .translate(mid.x, mid.y, mid.z);
};
/** A hanging lantern: iron cap and foot, glass between that glows after dark (lens 3). */
const lantern = (x: number, y: number, z: number, s = 1): Part[] => [
  [new THREE.CylinderGeometry(0.03 * s, 0.24 * s, 0.2 * s, 6, 1, true).translate(x, y + 0.27 * s, z), IRON],
  [new THREE.CylinderGeometry(0.16 * s, 0.12 * s, 0.36 * s, 6, 1, true).translate(x, y, z), GLASS, 3],
  [new THREE.CylinderGeometry(0.12 * s, 0.03 * s, 0.16 * s, 6, 1, true).translate(x, y - 0.26 * s, z), IRON],
];

/** Pere Falqués' bench-lamp for Passeig de Lluís Companys (1906), low-poly: stone bench, volutes,
 * fluted column, two diagonal arms with hanging lanterns and a taller central mast. It stands on
 * 0,0, the bench runs along x (the street) and the seat faces +z (the street it lights).
 * Not the Passeig de Gràcia design: no trencadís, the bench is plain stone. Sizes are estimates. */
const falques = (): Part[] => {
  const parts: Part[] = [
    // Stone bench: plinth, two cheeks, seat and a low back the column rises through.
    [boxAt(2.3, 0.16, 0.74, 0, 0.08, -0.02), STONE_DARK],
    [boxAt(0.2, 0.34, 0.58, -0.88, 0.33, -0.02), STONE],
    [boxAt(0.2, 0.34, 0.58, 0.88, 0.33, -0.02), STONE],
    [boxAt(2.2, 0.12, 0.64, 0, 0.56, 0), STONE],
    [boxAt(2.2, 0.24, 0.12, 0, 0.74, -0.3), STONE],
    [boxAt(1.9, 0.34, 0.1, 0, 0.33, 0.22), STONE_DARK],
    [boxAt(0.62, 0.5, 0.5, 0, 0.41, -0.18), STONE_DARK],
    // Volutes: scrolls at the bench ends and the pair that separates bench from column.
    ...[-1, 1].map((s): Part => [new THREE.TorusGeometry(0.13, 0.035, 4, 7, 4.4).rotateY(Math.PI / 2).translate(s * 1.06, 0.78, -0.16), IRON]),
    ...[-1, 1].map((s): Part => [new THREE.TorusGeometry(0.17, 0.04, 4, 7, 4.4).translate(s * 0.36, 1.12, -0.18), IRON]),
    // Fluted column: a tapered drum with six ribs standing proud of it, collars top and bottom.
    [new THREE.CylinderGeometry(0.1, 0.15, 2.5, 10, 1, true).translate(0, 1.9, -0.18), IRON],
    ...Array.from({ length: 6 }, (_, i): Part => {
      const a = (i / 6) * Math.PI * 2;
      return [boxAt(0.03, 2.4, 0.03, Math.cos(a) * 0.135, 1.9, -0.18 + Math.sin(a) * 0.135), IRON];
    }),
    [new THREE.CylinderGeometry(0.19, 0.22, 0.16, 10, 1, true).translate(0, 0.72, -0.18), IRON],
    [new THREE.CylinderGeometry(0.16, 0.13, 0.18, 10, 1, true).translate(0, 3.2, -0.18), IRON],
    // Capital with a hint of the vegetal relief, then the central mast.
    [new THREE.CylinderGeometry(0.05, 0.2, 0.34, 8, 1, true).translate(0, 3.46, -0.18), IRON],
    ...[-1, 1].map((s): Part => [new THREE.CylinderGeometry(0.01, 0.07, 0.34, 5, 1, true).rotateZ(s * 0.7).translate(s * 0.16, 3.42, -0.18), IRON]),
    [bar(0, 3.55, -0.18, 0, 4.95, -0.18, 0.04), IRON],
    ...lantern(0, 5.18, -0.18, 1.15),
    [new THREE.CylinderGeometry(0.005, 0.05, 0.3, 5, 1, true).translate(0, 5.72, -0.18), IRON],
  ];
  // Two diagonal arms, each turning up at the end with a lantern hanging below the turn.
  for (const s of [-1, 1]) {
    parts.push(
      [bar(0, 3.35, -0.18, s * 1.08, 4.18, -0.18, 0.035), IRON],
      [bar(s * 1.08, 4.18, -0.18, s * 1.3, 4.42, -0.18, 0.03), IRON],
      [bar(0, 2.95, -0.18, s * 0.72, 3.82, -0.18, 0.022), IRON],
      [boxAt(0.035, 0.3, 0.035, s * 1.3, 4.28, -0.18), IRON],
      ...lantern(s * 1.3, 3.92, -0.18),
    );
  }
  return parts;
};

/** What each kind of street lamp looks like. It stands on 0, 0 and faces +z, toward its street.
 * `wide` runs along the street, `deep` across it. A kind that isn't here looks generic. */
export const LAMP_LOOKS: Record<string, { wide: number; deep: number; tall: number; make: () => Part[] }> = {
  // The ordinary lamp: a pole with an arm over the road. The shape is by zhou-boxuan.
  generic: { wide: 0.4, deep: 2.1, tall: 8.2, make: () => {
    const pole = (h: number, r: number) => new THREE.CylinderGeometry(r * 0.7, r, h + 0.5, 7).translate(0, h / 2 - 0.25, 0);
    return [[pole(8.1, 0.09), "#3d4346"], [new THREE.CylinderGeometry(0.17, 0.2, 1.2, 8).translate(0, 0.1, 0), "#33383b"], [boxAt(0.08, 0.08, 1.5, 0, 8.08, 0.7), "#3d4346"], [boxAt(0.28, 0.12, 0.7, 0, 8.06, 1.5), "#4b5256"], [boxAt(0.2, 0.03, 0.55, 0, 7.98, 1.5), GLASS, 3]];
  } },
  "falques-lluis-companys": { wide: 3.1, deep: 0.85, tall: 5.9, make: falques },
};
/** One lamp of a kind as a single shape, ready to instance. An unknown kind is generic. */
export const lampGeometry = (kind: string) => join((LAMP_LOOKS[kind] ?? LAMP_LOOKS.generic).make());
/** What people bump into: a bench-lamp is three low posts along its bench and one at its column. */
export function lampBody(kind: string, x: number, z: number, turn: number): Post[] {
  if (kind !== "falques-lluis-companys") return [{ x, z, r: 0.18, tall: 8 }];
  const at = (lx: number, lz: number) => ({ x: x + Math.cos(turn) * lx + Math.sin(turn) * lz, z: z - Math.sin(turn) * lx + Math.cos(turn) * lz });
  return [...[-0.8, 0, 0.8].map((lx) => ({ ...at(lx, -0.02), r: 0.34, tall: 0.95 })), { ...at(0, -0.18), r: 0.2, tall: 5.9 }];
}

/** Street lamps, each of the kind its street is known for (see lamp-kinds.mjs), and traffic lights
 * that change. Lights that would hang over a crossing go out through `dim`.
 * `namedRoads` is the same streets as `roads` but in the order street names are listed in, which
 * `roads` is not: it is main streets first. Kinds are looked up by that order, so a lamp is never
 * given the design of a different street that happens to share its place in the other list. */
export function postsOf(scene: THREE.Scene, roads: Roads, world: World, uniforms: Record<string, THREE.IUniform>, spots: LampSpot[], dim: (which: Set<number>) => void, left: boolean, stand: (list: Post[]) => void, country = false, junctions?: (x: number, z: number) => Junctions, namedRoads?: Roads) {
  const box = boxAt, pole = (h: number, r: number) => new THREE.CylinderGeometry(r * 0.7, r, h + 0.5, 7).translate(0, h / 2 - 0.25, 0);
  const lens = (y: number, c: string, n: number): [THREE.BufferGeometry, string, number] => [new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12).rotateX(Math.PI / 2).translate(0, y, 0.19), c, n];
  const signal = join([[pole(4.4, 0.08), "#3a3f42"], [box(0.36, 1.08, 0.28, 0, 3.8, 0.02), "#24282a"], lens(4.14, "#8a2d26", 0), lens(3.8, "#8a6c24", 1), lens(3.46, "#1f7a4c", 2)]);
  const name = join([[pole(3.2, 0.045), "#7d8486"]]);
  const round = { value: 0 }, material = paintOf(uniforms, round);
  type Mesh = { m: THREE.InstancedMesh; first: THREE.InstancedBufferAttribute };
  const mesh = (g: THREE.BufferGeometry): Mesh => {
    const first = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1), m = new THREE.InstancedMesh(g.setAttribute("aFirst", first), material, MOST);
    m.frustumCulled = false; m.renderOrder = 10; m.count = 0;
    scene.add(m);
    return { m, first };
  };
  const fixed = [signal, name].map(mesh);
  // One instanced mesh per lamp kind, made when the first lamp of that kind comes near, so a place
  // with no lamp of its own only ever pays for the generic one.
  const lamps = new Map<string, Mesh & { kind: string }>();
  const lampMesh = (kind: string) => {
    const own = LAMP_LOOKS[kind] ? kind : "generic";
    let found = lamps.get(own);
    if (!found) { found = { ...mesh(lampGeometry(own)), kind: own }; lamps.set(own, found); }
    return found;
  };
  const all = () => [...lamps.values(), ...fixed];
  const seat = new THREE.Object3D(), indoors = (x: number, z: number) => world.floor(x, world.ground(x, z) + 0.5, z) > world.ground(x, z) + 0.45 || world.push({ x, y: world.ground(x, z), z }, 0.1, 2);
  let paths: Roads | undefined, names: ((x: number, z: number, far: number) => { x: number; z: number }[]) | undefined;
  let kindOfRoad: (road: number) => string = () => "generic";
  let cx = Infinity, cz = Infinity;
  const put = ({ m, first }: Mesh, x: number, z: number, turn: number, one: boolean) => {
    if (m.count >= MOST) return;
    seat.position.set(x, world.ground(x, z), z); seat.rotation.y = turn; seat.updateMatrix();
    first.setX(m.count, Number(one)); m.setMatrixAt(m.count++, seat.matrix);
  };
  return {
    round,
    keepClear(net: Roads) { paths = net; cx = Infinity; },
    /** Posts with the names of streets, where a city has them. */
    named(near: NonNullable<typeof names>) { names = near; cx = Infinity; },
    /** Which kind of lamp stands on each road, by its place in `namedRoads`. Until this is called,
     * and wherever it says nothing, lamps are generic. */
    lampKinds(kind: (road: number) => string) { kindOfRoad = kind; cx = Infinity; },
    follow(x: number, z: number, dt: number) {
      round.value = (round.value + dt) % ROUND;
      if (Math.hypot(x - cx, z - cz) < AGAIN) return;
      cx = x; cz = z;
      const out = new Set<number>(), solid: Post[] = [], own = namedRoads ?? roads;
      for (const k of all()) k.m.count = 0;
      spots.forEach((s, i) => {
        if (Math.hypot(s[0] - x, s[2] - z) > REACH) return;
        const p = streetOf(own, s);
        // From the lamp toward the middle of its street.
        const t = p ? (s[0] - p.ax) * p.dx + (s[2] - p.az) * p.dz : 0, ix = p ? p.ax + p.dx * t - s[0] : 0, iz = p ? p.az + p.dz * t - s[2] : 0, d = Math.hypot(ix, iz) || 1, px = s[0] - (ix / d) * 1.5, pz = s[2] - (iz / d) * 1.5;
        if (!p || (paths && paths.edge(px, pz) < 0.3) || own.edge(px, pz, p.road) < 0.3 || indoors(px, pz)) out.add(i);
        else {
          const turn = Math.atan2(ix, iz), lamp = lampMesh(kindOfRoad(p.road));
          put(lamp, px, pz, turn, false); solid.push(...lampBody(lamp.kind, px, pz, turn));
        }
      });
      for (const s of country ? [] : signalsNear(roads, x, z, REACH, left, junctions && insideOf(junctions(x, z).boxes))) if ((!paths || paths.edge(s.x, s.z) >= 0.3) && !indoors(s.x, s.z)) { put(fixed[0], s.x, s.z, s.turn, s.first); solid.push({ x: s.x, z: s.z, r: 0.1, tall: 4.4 }); }
      for (const p of names?.(x, z, NAMED) ?? []) { put(fixed[1], p.x, p.z, 0, false); solid.push({ x: p.x, z: p.z, r: 0.06, tall: 3.2 }); }
      for (const { m, first } of all()) { m.instanceMatrix.needsUpdate = true; first.needsUpdate = true; }
      dim(out);
      stand(solid);
    },
    dispose() { for (const { m } of all()) { m.removeFromParent(); m.dispose(); m.geometry.dispose(); } lamps.clear(); material.dispose(); dim(new Set()); },
  };
}
