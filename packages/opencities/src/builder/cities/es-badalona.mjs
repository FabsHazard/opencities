import { catalonia, ICGC } from "../catalonia.mjs";

// Badalona, from its beaches to the monastery in the hills of the Serralada de Marina. The laser scan measures its roofs, bare ground, bridges and trees.
// The grid reaches 5% past the map, and 40 m more.
export const scan = catalonia({ area: { center: [41.4485, 2.2375], half: 3716 } });

export default {
  box: [41.4275, 2.19, 41.51, 2.3], ground: scan.ground, whole: true, hilly: true, roofs: scan.roofs, bridges: scan.decks,
  groundSource: { ...ICGC, used: "Bare ground, and heights, shapes and colors of roofs" },
  source: { ...ICGC, used: "Bare ground, and heights, shapes and colors of roofs" },
  // The map calls the Palau Olímpic a stadium and doesn't mention its roof.
  roofed: ["w236210974"],
  trees: { source: { ...ICGC, used: "Positions and heights of trees" }, read: scan.trees({ most: 70000 }), whole: true, every: true },
};
