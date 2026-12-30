# Fernie

- **The national scan covers 78% of the map,** and nearly every building. It joins surveys of 2016, 2017 and 2023. The upper slopes are missing, so the world's heights fill them in.
- **The map lies 0.25 m east and 1.75 m north of the scan,** measured on the walls of 1,589 buildings. `moved` in `builder/cities/ca-fernie.mjs` corrects it.
- **OpenStreetMap has only half the houses.** The rest come from Microsoft's outlines, where the scan sees something standing. Outlines smaller than 45 square meters are left out.
- **Trees lean over the houses,** and a spruce over a cabin first came out as a thin tower. `withoutCrowns` in `builder/valley.mjs` takes the uneven spots off a roof. Squamish and Whistler use it too.
- **Trees beyond the scan are typical ones,** planted where a satellite sees forest. Grass on a ski run is brighter in infrared than needles, so the runs stay open.
- **Mount Fernie's clickable shape is on its southeast slope,** not on the summit. A shape can't stand higher than 900 m above the map's lowest ground, and the summit is about 1,240 m above it.
- **Fernie Alpine Resort's Day Lodge has no shape of its own.** It keeps the roof that the builder made from the scan.
- **Some homes were on the map under the names of the people in them.** Their ids are under `private`.

The landmarks are in `buildings/`, so they stay when the map is built again:

```sh
npm run new -- "Fernie, British Columbia" --at "49.49,-115.07" --reach 6000
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of trees are estimated.
