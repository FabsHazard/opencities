# San Miguel de Tucumán

To rebuild, run

    npm run new -- "San Miguel de Tucumán, Tucumán, Argentina" --at="-26.83046,-65.20387" --reach 6000

- **OpenStreetMap has few of its buildings:** about 3,200 within 6 km. Overture adds about 278,000 small outlines, half found by Google and half by Microsoft. In the center only about one in ten lies inside the bounds of a larger one, so they aren't doubles.
- **Google's satellite heights cover the city** with the list `95_EPSG_32720_2023_06_30.json`, zone 20. They also reach Yerba Buena, San Javier and Tafí del Valle. Nobody has compared them with known heights here yet.
- **`builder/cities/ar-san-miguel-de-tucuman.mjs` holds Yerba Buena too,** because the two maps will overlap and no two boxes may touch.
- **The mountains matter.** The Sierra de San Javier closes every view to the west, so the city's file sets `mountains`, and `clear` in the style keeps haze from hiding it.
- **San Francisco changed color.** Photos from before the restoration of 2024 show it ocher. It is now light blue, pink and cream.
- **Teatro San Martín is too low.** OpenStreetMap says it is 3 m high and has 4 floors. The height should be corrected there.
- **No source we could open gives the height of the Casa de Gobierno or the cathedral.** Both are estimated from photos.
- **One clear day of Sentinel-2 made it green.** OpenStreetMap has only 54 single trees here, so gardens and groves were bare ground. The picture is from May 1, 2026, after the rains. In September the same ground is dry.
- **Look for homes with a person's name after every build.** One was on the map. It is in `private` in `place.json`.
