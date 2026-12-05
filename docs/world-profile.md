# Inhabited world profiles

Potentially habitable surface worlds now receive an established, well-inhabited civilization and the approved three-column profile. Other planets retain their compact physical cards. The original `habitable` flag remains the foundation model's coarse biome-based candidate flag; it does not certify a breathable atmosphere. Pressure, composition, equipment and environmental hazards appear separately in the profile.

Try [`profile-13728`](https://cero-kurn.github.io/world-generator/?seed=profile-13728): Planets II and III have populated profiles, a reciprocal alliance, and a trade route exchanging manufactured goods and agricultural goods. `profile-2493` demonstrates a pair of rival worlds. A `seed` URL parameter initializes the browser's seed input.

## Approved fields

| Physical column | Environment column | Society column |
| --- | --- | --- |
| Physical properties: type, radius, mass | Climate: type, average temperature in °F | Civilization: population, government, technology |
| Gravimetry: gravity, escape velocity | Atmosphere: type, composition, breathability, pressure, equipment | Economy: resources, imports, exports, trade, routes |
| Orbit: distance, period | Biosphere: dominant biomes, biodiversity, biological hazards | Starport: surface/orbital type, service class |
| Rotation: period, axial tilt | Geosphere: land coverage, terrain, features, tectonics | Installations: purpose, location, operational status |
| Orbiting bodies: moons, rings, artificial satellites | Hydrosphere: water/ice coverage, salinity, major bodies | Affiliation |
| World age: estimated age, geological stage | | Foreign relations: allies, rivals |
| Hazard rating: overall classification | | |

Native-life origin, soils/minerals in Geosphere, tides, currents, settlement status/patterns, installation factions, treaties, disputes, and Tendency are omitted. Resources can still include industrial metals under Economy. A separate **Volcanic activity** field remains undecided and is not added; pre-existing geological features such as volcanic island arcs can still appear.

Features, equipment and multiple bodies use visible bullet lists. Source feature Notes continue to appear in ordinary paragraphs in the contextual-feature and local-site views. Profiles use three columns on wide screens and one column below 951 CSS pixels.

The entry script, stylesheet and changed module imports share a release query stamp so a returning visitor does not combine a new page with cached pre-profile code. Keep those stamps aligned when changing these release assets.

## Coverage and physical values

`landPercent + waterPercent = 100` on modeled solid surfaces. Water includes ice. `liquidWaterPercent = waterPercent - icePercent`, with `0 <= icePercent <= waterPercent`. Ice over land is counted as frozen surface water under this display convention. Subsurface water is not additional surface area. Giant planets have no modeled land/water partition.

The old ice calculation could produce 78% ice against an 18% total-water budget. Ice is now capped by the already generated water budget. This intentionally changes those ice values; it does not increase water inventory or consume another random draw. The seed's other physical values, selected biomes, feature Notes and automatic sites are preserved.

Radius is converted using 6,371 km per Earth radius. Escape speed uses `11.186 * sqrt(massEarth / radiusEarth)` km/s. Existing mass, radius, surface gravity, orbit, rotation and temperatures are reused, not rerolled. Fahrenheit is converted from the existing Kelvin temperature.

## Sources reviewed

PDF page numbers below count from the first file page, including covers.

| Source | Located material and use |
| --- | --- |
| [World-Generator Data.xlsx](https://docs.google.com/spreadsheets/d/1mNh0ydt6vt6hIyFw4xwbkyIePXRkPlam/edit) | `World-Generator`: AE2:AE9 population bands; AG10:AG12 space-capable technology labels; AI2:AI12 resource vocabulary; selected AK commodities; AM2:AM7 trade vocabulary; AQ2:AQ8 affiliations; BA2:BA7 port quality labels. AC and AO provide moon, ring, satellite and installation vocabulary. Y2 provides the generic age pattern. |
| [World Creator's Handbook](https://drive.google.com/file/d/1hfnO3-kH_kt0Hz4-swa83k0Mcn0iPWUf/view) | PDF pp. 9-10: physical/geological context; p. 13: atmosphere, pressure and equipment; pp. 18-20: climate and water coverage; pp. 42-45: economic context. Used as design reference, not a second independent physics roll. |
| [Traveller Explorer's Edition](https://drive.google.com/file/d/12pxU-b0uUFGgt4KVckO1_FNOA77DaTTb/view) | PDF pp. 66-68: population/government vocabulary; pp. 70-71: starport class, facilities, population modifiers and highports; p. 72: bases and environmental technology context. |
| [Stars Without Number Revised, Free Edition](https://drive.google.com/file/d/1CTX6NsC_cgXoDAnWBlNGKJh8StrI4Y4w/view) | PDF pp. 174-175: connected-world relationships and installation purpose/location context. No native-life or controlling-faction fields are imported. |
| Existing project catalogs | `data/biomes.js`, geology/hydrology catalogs and the approved 43-feature snapshot remain the authority for the existing planet and site outputs. Biome Rules remains metadata. No new entries are imported into that reviewed feature snapshot. |

The workbook's downloaded bytes match SHA-256 `b7c3fa2f8b50ec7c54d0a184d89ea305a112eaebecdb34e694a139978b86c1b7` (reviewed December 4, 2026). The atmosphere, air-quality, gases and thickness columns A/C/E/G on its World-Generator tab have headings without populated choices. Existing atmosphere generation is therefore retained. The small catalog in `data/world-profile.js` records source cells for the selected entries; full workbooks and PDF books are not included in this repository.

## Explicit generation choices

These are fictional generator rules, rather than extracted measurements or a claim that every source uses the same mechanics:

- Profile generation uses `world-profile` random streams. It does not advance the existing system, planet, biome-feature or site streams. All potentially habitable solid-surface candidates get profiles by default; the layer assumes established habitation instead of randomly selecting a settlement status.
- Population uses the source's million/billion bands. AE8 and AE9's `^3` and `^2` suffixes are interpreted as weights. Technology uses the workbook's Space Age, Stellar Age and Interstellar Age labels to support the modeled satellites and interplanetary contact; it does not silently translate these labels to another book's numeric TL scale.
- Starport class uses 2D6, with the population modifiers from Traveller. Class A requires the Interstellar Age in this layer; other technologies are capped at B. Separate highport thresholds determine whether both a surface port and an orbital port exist. This is an explicit adaptation of the source's facilities model.
- Moon count is 0-4. An 18% ring chance chooses dust or rock. Communications and weather networks are listed as satellite functions, not an invented exhaustive satellite count. Orbital installations and highports are also reflected in that list. Two distinct installations get surface/orbital/moon locations; moon locations require an actual generated moon. Operational status is a fictional draw, with 85% operational and otherwise limited operations.
- Estimated formation age is shared within the system. The workbook's generic 3-10.99 billion-year band is constrained by a simple bright-star age cap, `min(10.99, 8 * stellarMass / stellarLuminosity)` billion years. This approximate main-sequence fuel/output scaling is a design aid, not a stellar evolution simulation. Geological stage combines age with the existing crustal state; no eruption frequency is invented.
- Atmosphere checks use the existing gas mix and pressure. The conservative game criteria require 0.5-1.5 atm, modeled oxygen partial pressure of 0.16-0.30 atm, no sulfur compounds, CO2 at most 0.1%, and no unresolved `other` gases before labeling air breathable. Otherwise supplied air is indicated; pressure and temperature can add protection. These fictional travel classifications are not real-world exposure guidance. They avoid equating the existing `Standard Atmosphere` label with safe air.
- Overall hazard rating summarizes modeled atmospheric, pressure, gravity, temperature and crustal factors. It does not infer a biological safety survey. Terrain descriptions elaborate the existing geological feature, rather than selecting unrelated terrain again.
- Source commodity vocabulary supplies two available exports and a distinct import demand. Resource availability uses the source adjectives. Government, affiliation, commodity selection and trade outlook are fictional draws. They are not read as facts about an existing named planet.
- Each pair of inhabited worlds gets a reciprocal ally/rival relationship. Shared, non-independent affiliation establishes alliance; otherwise a seeded 75% alliance choice is used. Routes require allied worlds, ports at both endpoints and complementary export supplies. Every listed import comes from that actual counterpart's export set, with a matching reverse route. A trade outlook is qualitative, not a computed financial balance. With no mapped partner, demand and available goods remain visible while the trade field says no mapped trade. No external star systems, treaties or disputes are fabricated.

## Evidence still needed

Biodiversity displays **Not surveyed** and biological hazards **Not assessed**. A reference biome or a local terrain hazard cannot establish species richness or disease. Salinity distinguishes explicitly modeled salt-lake/freshwater drainage contexts but remains unmeasured elsewhere. These fields can be enriched when the corresponding source rules or actual context are supplied; the display does not replace missing evidence with a claim of safety.

Relationships and routes currently cover only the generated inhabited worlds within this one system. The original foundation's climate, gravity, density, biome and atmosphere approximations are retained; this change is not a wholesale recalibration of that model.

## API and validation

`generateStarSystem(seed)` attaches `profile` to inhabited candidates and `null` to other planets. Use `generateStarSystem(seed, { inhabitedProfiles: false })` to omit this layer. The existing `automaticSites`, `siteContexts` and `biomeFeatures` interfaces remain supported.

Run `npm test`. Coverage includes three-world reciprocal trade, lone-world behavior, surface partition boundaries, unbreathable gases at standard pressure, source population bands, physically derived units, shared age, starport capability/location consistency, rejected fields, source-text escaping and deterministic generation across 1,000 systems. A before/after comparison of all 5,962 legacy planets in those seeds confirms that only the intended ice correction changes legacy values; all 11,778 local sites are retained.
