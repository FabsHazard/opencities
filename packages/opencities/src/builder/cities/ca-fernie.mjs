import { valley } from "../valley.mjs";

// Fernie, British Columbia, in the Elk Valley among the Lizard Range and the Three Sisters. The national mosaic joins surveys of 2016, 2017 and 2023 here, and has gaps on the upper slopes, where the world's heights fill in.
// `moved` was measured on the walls of 1,589 buildings: the map lies this far east and north of the same roofs in the scan.
export default valley({
  box: [49.4, -115.2, 49.58, -114.94], moved: [0.25, 1.75], since: 420_000_000, tallest: 22, flown: "from surveys of 2016 to 2023",
  streets: [[49.504, -115.063, 1500], [49.515, -115.052, 1000], [49.488, -115.07, 900], [49.463, -115.087, 900]],
  day: ["S2C_MSIL2A_20250823T183941_R070_T11UPQ_20250824T000120", "S2C_MSIL2A_20250823T183941_R070_T11UPR_20250824T000120"], conifers: [0.5, 0.88],
});
