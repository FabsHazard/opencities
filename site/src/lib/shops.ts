// The shops that the search finds. `site/scripts/place.mjs` packs them for every place, so this file imports nothing: whatever it imported would count as a part of every map, and every change to that would make all of them again.

/** A shop as the search knows it: its name, its kind, and every spot in the city with that name. */
export type ShopRow = { name: string; kind: string; spots: [lat: number, lon: number][] };
/** `shops.json`: a column for each, so it stays small. Spots are whole hundred-thousandths of a degree, each as the difference from the one before it. */
export type ShopList = { names: string[]; kinds: string[]; kind: number[]; spots: number[][] };
const FINE = 1e5;

/** Packs a place's shops for the search. Branches with the same name and kind share a line. */
export function shopList(shops: { name: string; kind: string; at: number[] }[]): ShopList {
  const rows = new Map<string, { name: string; kind: string; at: number[][] }>();
  for (const { name, kind, at } of shops) { const key = `${name}|${kind}`, row = rows.get(key); if (row) row.at.push(at); else rows.set(key, { name, kind, at: [at] }); }
  const sorted = [...rows.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)), kinds = [...new Set(sorted.map((r) => r.kind))];
  let was = [0, 0];
  return { names: sorted.map((r) => r.name), kinds, kind: sorted.map((r) => kinds.indexOf(r.kind)), spots: sorted.map((r) => r.at.flatMap((at) => { const now = at.map((v) => Math.round(v * FINE)), step = [now[0] - was[0], now[1] - was[1]]; was = now; return step; })) };
}
export function shopRows({ names, kinds, kind, spots }: ShopList): ShopRow[] {
  let lat = 0, lon = 0;
  return names.map((name, i) => ({ name, kind: kinds[kind[i]], spots: Array.from({ length: spots[i].length / 2 }, (_, k): [number, number] => [(lat += spots[i][k * 2]) / FINE, (lon += spots[i][k * 2 + 1]) / FINE]) }));
}
