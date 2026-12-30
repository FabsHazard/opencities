import { valley } from "../valley.mjs";

// Squamish, British Columbia, at the head of Howe Sound under the Stawamus Chief. The national mosaic joins surveys of 2016 to 2020 here, and has gaps on the upper slopes, where the world's heights fill in.
// `moved` was measured on the walls of 5,141 buildings: the map lies this far east and north of the same roofs in the scan. By neighborhood it runs from 0 to 1.75 m west.
// The scan leaves out the Garibaldi Highlands, about 1,100 houses on the slope northeast of town, whose heights are estimates.
export default valley({
  box: [49.63, -123.28, 49.8, -123.01], moved: [-0.9, 0.4], since: 420_000_000, tallest: 20, flown: "from surveys of 2016 to 2020",
  streets: [[49.7, -123.155, 1100], [49.702, -123.13, 900], [49.735, -123.13, 1500], [49.745, -123.115, 1200], [49.765, -123.15, 1300], [49.79, -123.15, 900]],
  day: ["S2C_MSIL2A_20250812T190931_R056_T10UDA_20250813T002416", "S2C_MSIL2A_20250812T190931_R056_T10UEA_20250813T002416"], conifers: [0.6, 0.9],
});
