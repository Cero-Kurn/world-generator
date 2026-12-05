import { deriveRng } from "./random.js";
import { POPULATION_BANDS, PROFILE_TECH_LEVELS, AFFILIATIONS, RESOURCE_LEVELS, COMMODITIES, TRADE_STATES, GOVERNMENTS, STARPORT_CLASSES, INSTALLATION_TYPES } from "../data/world-profile.js?v=world-profiles-2";

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const round = (n, digits = 1) => Number(n.toFixed(digits));
const dice = rng => rng.int(1, 6) + rng.int(1, 6);
const unique = items => [...new Set(items)];

// A display contract, not three overlapping percentages: all surface ice is
// included in water. Liquid water, ice and exposed land are disjoint areas.
export function surfaceCoverage(p) {
  if (["gas-giant", "ice-giant"].includes(p.typeId)) return null;
  const totalWaterPercent = clamp(Math.round(p.waterPercent), 0, 100);
  const icePercent = clamp(Math.round(p.icePercent), 0, totalWaterPercent);
  return { landPercent: 100 - totalWaterPercent, totalWaterPercent, icePercent, liquidWaterPercent: totalWaterPercent - icePercent };
}

// Conservative fictional travel classification. Unknown gases are not a
// certificate of breathable air. These are game rules, not exposure limits.
export function assessAtmosphere(p) {
  const pressure = p.atmosphere.pressure;
  const gases = new Map(p.composition.map(g => [g.gas, g.percent]));
  const oxygen = (gases.get("oxygen") ?? 0) * pressure / 100;
  const carbonDioxide = gases.get("carbon dioxide") ?? 0;
  const unknown = (gases.get("other") ?? 0) > 0;
  const hostile = carbonDioxide > 0.1 || (gases.get("sulfur compounds") ?? 0) > 0;
  const suitablePressure = pressure >= 0.5 && pressure <= 1.5;
  const suitableOxygen = oxygen >= 0.16 && oxygen <= 0.3;
  const breathable = suitablePressure && suitableOxygen && !hostile && !unknown;
  const equipment = [];
  if (!suitablePressure) equipment.push("Pressure protection");
  if (!breathable) equipment.push("Supplied breathing air");
  if (p.meanK < 273 || p.meanK > 310) equipment.push("Thermal protection");
  return {
    type: p.atmosphere.name, pressureAtm: pressure,
    composition: p.composition.map(g => ({ ...g })),
    breathable,
    breathability: breathable ? "Breathable" : hostile || !suitablePressure || !suitableOxygen ? "Unbreathable without protection" : "Composition not fully assessed",
    equipment
  };
}

function hazardRating(p, atmosphere) {
  const factors = [];
  let score = 0;
  if (!atmosphere.breathable) { factors.push("Atmospheric protection required"); score += 2; }
  if (atmosphere.pressureAtm > 3 || atmosphere.pressureAtm < 0.3) { factors.push("Extreme surface pressure"); score += 2; }
  if (p.gravity > 1.7 || p.gravity < 0.4) { factors.push("Challenging surface gravity"); score += 1; }
  if (p.meanK < 273 || p.meanK > 310) { factors.push("Temperature exposure"); score += 1; }
  if (["Active continental tectonics", "Rifting and widespread volcanism", "Oceanic volcanic world"].includes(p.geology)) {
    factors.push("Geological activity"); score += 1;
  }
  return { classification: score >= 4 ? "Extreme" : score >= 2 ? "High" : score === 1 ? "Moderate" : "Low", factors };
}

function starportFor(population, technology, rng) {
  const populationCode = Math.floor(Math.log10(population));
  const score = dice(rng) + (populationCode >= 10 ? 2 : populationCode >= 8 ? 1 : 0);
  let code = score <= 2 ? "X" : score <= 4 ? "E" : score <= 6 ? "D" : score <= 8 ? "C" : score <= 10 ? "B" : "A";
  // Class A's interstellar shipbuilding requires the Interstellar Age.
  if (technology !== "Interstellar Age" && code === "A") code = "B";
  const entry = STARPORT_CLASSES[code];
  const orbital = entry.highport !== null && dice(rng) >= entry.highport;
  return { code, quality: entry.quality, type: code === "X" ? "None" : orbital ? "Surface and orbital" : "Surface", services: [...entry.services] };
}

function ageFor(system) {
  const rng = deriveRng(system.seed, "world-profile", "system-age");
  // Simple main-sequence fuel/output scaling; an explicitly approximate age
  // cap prevents a massive bright star from getting an older Sun-like age.
  const cap = Math.min(10.99, 0.8 * 10 * system.star.mass / system.star.luminosity);
  return round(rng.float(Math.min(3, cap / 2), cap), 3);
}

function geologicalStage(p, ageGyr) {
  if (ageGyr < 1) return "Early geological development";
  if (ageGyr < 3) return "Developing crust";
  return ["Ancient and stable", "Impact-scarred and tectonically quiet"].includes(p.geology)
    ? "Mature, tectonically quiet" : "Mature, with continuing geological activity";
}

const tectonics = {
  "Ancient and stable": "Stable crust",
  "Mature with eroded mountain belts": "Low activity; eroded mountain belts",
  "Active continental tectonics": "Active continental tectonics",
  "Rifting and widespread volcanism": "Active rifting",
  "Oceanic volcanic world": "Active oceanic crust",
  "Impact-scarred and tectonically quiet": "Tectonically quiet"
};
const terrain = {
  "broad shield regions": "Low-relief uplands",
  "young mountain chains": "Mountainous terrain",
  "rift valleys": "Rifted plateaus and valleys",
  "deep ocean basins": "Basin margins and island terrain",
  "volcanic island arcs": "Island chains",
  "large impact basins": "Basin floors and rims",
  "fault-bounded plateaus": "Plateaus and escarpments",
  "extensive sedimentary plains": "Low plains"
};

function hydrosphereFor(p) {
  const coverage = surfaceCoverage(p);
  const features = [];
  if (coverage.liquidWaterPercent > 0) {
    features.push(coverage.totalWaterPercent >= 45 ? "Oceans and seas" : "Lakes and enclosed seas");
    if (p.hydrologyFeature !== "glacial reservoirs") features.push(p.hydrologyFeature);
  }
  if (coverage.icePercent > 0) features.push("Surface ice reservoirs");
  if (p.hydrologyFeature === "subsurface aquifers") features.push("Subsurface aquifers");
  const salinity = coverage.liquidWaterPercent === 0 ? "No exposed liquid water" : p.hydrologyFeature === "salt lakes" ? "Saline inland water; other bodies unassessed" :
    p.hydrologyFeature === "river networks" ? "Freshwater drainage; other bodies unassessed" : "Not measured";
  return { ...coverage, salinity, features: unique(features) };
}

function profileFor(p, system, ageGyr) {
  const rng = deriveRng(system.seed, "world-profile", p.index);
  const band = rng.weighted(POPULATION_BANDS.map(value => ({ value, weight: value.weight })));
  const population = Math.round(rng.int(Math.round(band.min * 10), Math.round(band.max * 10)) * band.unit / 10);
  const technology = rng.pick(PROFILE_TECH_LEVELS).name;
  const starport = starportFor(population, technology, deriveRng(system.seed, "world-profile", p.index, "starport"));
  const moons = Array.from({ length: rng.int(0, 4) }, (_, i) => `${p.name}${String.fromCharCode(97 + i)}`);
  const satellites = ["Communications network", "Weather observation network"];
  if (starport.type === "Surface and orbital") satellites.push("Orbital starport");
  const atmosphere = assessAtmosphere(p);
  const commodities = COMMODITIES.map(x => x.name);
  const mainExport = rng.pick(commodities);
  const secondExport = rng.pick(commodities.filter(x => x !== mainExport));
  const exports = [mainExport, secondExport];
  const mainImport = rng.pick(commodities.filter(x => !exports.includes(x)));
  const installations = [];
  const remaining = [...INSTALLATION_TYPES];
  for (let i = 0; i < 2; i++) {
    const entry = remaining.splice(rng.int(0, remaining.length - 1), 1)[0];
    let location = rng.pick(entry.locations.filter(x => x !== "Moon" || moons.length > 0));
    if (location === "Moon") location = `Moon ${rng.pick(moons)}`;
    if (location === "Orbit") satellites.push(entry.name);
    installations.push({ type: entry.name, purpose: entry.purpose, location, status: rng.chance(0.85) ? "Operational" : "Limited operations" });
  }
  return {
    schemaVersion: 1,
    physical: { type: p.type, radiusKm: round(p.radius * 6371), massEarth: p.mass, gravityG: p.gravity, escapeVelocityKms: round(11.186 * Math.sqrt(p.mass / p.radius), 2) },
    orbit: { distanceAU: p.orbitAU, periodDays: p.orbitalPeriodDays },
    rotation: { periodHours: p.rotationHours, axialTiltDegrees: p.axialTilt },
    orbitingBodies: { moons, rings: rng.chance(0.18) ? [rng.pick(["Dust ring", "Rock ring"])] : [], artificialSatellites: unique(satellites) },
    worldAge: { estimatedGyr: ageGyr, geologicalStage: geologicalStage(p, ageGyr) },
    hazard: hazardRating(p, atmosphere),
    climate: { type: p.climate.name, averageF: round((p.meanK - 273.15) * 9 / 5 + 32) },
    atmosphere,
    biosphere: { dominantBiomes: [p.biome], biodiversity: "Not surveyed", biologicalHazards: "Not assessed" },
    geosphere: { landPercent: 100 - p.waterPercent, terrain: terrain[p.geologyFeature] ?? p.geologyFeature, features: [p.geologyFeature], tectonics: tectonics[p.geology] ?? "Not assessed" },
    hydrosphere: hydrosphereFor(p),
    civilization: { population, government: rng.pick(GOVERNMENTS), technology },
    economy: { resources: { availability: rng.pick(RESOURCE_LEVELS), materials: [rng.pick(["Industrial metals", "Fuel", "Rare gases"])] }, mainImport, mainExport, exports, trade: "No mapped trade", routes: [], balance: rng.pick(TRADE_STATES) },
    starport,
    installations,
    affiliation: rng.pick(AFFILIATIONS).name,
    foreignRelations: { allies: [], rivals: [] }
  };
}

function connectWorlds(worlds, systemSeed) {
  for (let a = 0; a < worlds.length; a++) for (let b = a + 1; b < worlds.length; b++) {
    const left = worlds[a], right = worlds[b];
    const l = left.profile, r = right.profile;
    const rng = deriveRng(systemSeed, "world-relations", left.index, right.index);
    const sharedAffiliation = l.affiliation !== "Independent" && l.affiliation === r.affiliation;
    const relation = sharedAffiliation || rng.chance(0.75) ? "allies" : "rivals";
    l.foreignRelations[relation].push({ planetIndex: right.index, name: `Planet ${right.name}` });
    r.foreignRelations[relation].push({ planetIndex: left.index, name: `Planet ${left.name}` });
    if (relation === "rivals" || l.starport.code === "X" || r.starport.code === "X") continue;
    const lImport = r.economy.exports.find(x => !l.economy.exports.includes(x));
    const rImport = l.economy.exports.find(x => !r.economy.exports.includes(x));
    if (!lImport || !rImport) continue;
    l.economy.routes.push({ planetIndex: right.index, name: `Planet ${right.name}`, importGood: lImport, exportGood: rImport });
    r.economy.routes.push({ planetIndex: left.index, name: `Planet ${left.name}`, importGood: rImport, exportGood: lImport });
  }
  for (const p of worlds) {
    const economy = p.profile.economy;
    if (economy.routes.length) {
      economy.mainImport = economy.routes[0].importGood;
      economy.mainExport = economy.routes[0].exportGood;
      economy.trade = economy.balance;
    }
  }
}

export function addWorldProfiles(system) {
  const ageGyr = ageFor(system);
  const planets = system.planets.map(p => ({ ...p, profile: p.habitable && !["gas-giant", "ice-giant"].includes(p.typeId) && p.atmosphere.pressure > 0 ? profileFor(p, system, ageGyr) : null }));
  connectWorlds(planets.filter(p => p.profile), system.seed);
  return { ...system, planets };
}
