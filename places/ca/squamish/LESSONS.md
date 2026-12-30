# Squamish

- **The national scan covers half of the map.** It misses 1,755 buildings, mostly in Garibaldi Highlands. Their heights are estimated from the ones nearby. British Columbia's own scan (LidarBC) can't fill the gap: its list of tiles covers these streets, but the points inside stop at the same edges. That was checked in its surveys of 2016 to 2020 on December 28, 2026.
- **The map lies 0.9 m west and 0.4 m north of the scan.** `moved` in `builder/cities/ca-squamish.mjs` corrects it.
- **The builder lives in `builder/valley.mjs`,** which Fernie explains in its own `LESSONS.md`.
- **Shannon Falls is drawn as falling water.** Only parks had waterfalls, so `falls: true` in a city's file now asks for them. A fall needs a name and a height of 20 m or more on the map, which leaves out the smaller ones around town.
- **The Stawamus Chief needs ground heights 12 m apart.** With the usual spacing its walls became a smooth hill. Its three summits are three clickable blocks.
- **Roads were compared with the scan,** because steep ground beside a valley road can lift it. At 98% of 3,129 points the road is between 0.9 m below and 1.2 m above the scan. The 17 spots off by more than 3 m are few and scattered.

The landmarks are in `buildings/`, so they stay when the map is built again:

```sh
npm run new -- "Squamish, British Columbia" --at "49.715,-123.145" --reach 6000
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of trees are estimated.
