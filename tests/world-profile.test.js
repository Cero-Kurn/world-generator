import test from "node:test";
import assert from "node:assert/strict";
import { generateStarSystem } from "../js/star-system.js";
import { assessAtmosphere, surfaceCoverage, addWorldProfiles } from "../js/world-profile.js";
import { renderSurfaceWater, renderWorldProfile } from "../js/world-profile-view.js";
import { POPULATION_BANDS, PROFILE_TECH_LEVELS, COMMODITIES, STARPORT_CLASSES } from "../data/world-profile.js";

const reference = () => generateStarSystem("profile-2493", { inhabitedProfiles: false }).planets[0];
const stripProfiles = system => ({ ...system, planets: system.planets.map(({ profile, ...p }) => p) });

test("inhabited profiles are reproducible, optional, and independent of physical and automatic-site random streams", () => {
  for (const seed of ["profile-2493", "context-6", "Canopus-01"]) {
    const enabled = generateStarSystem(seed);
    const disabled = generateStarSystem(seed, { inhabitedProfiles: false });
    assert.deepEqual(stripProfiles(enabled), disabled);
    assert.deepEqual(enabled, generateStarSystem(seed));
    const withoutSites = generateStarSystem(seed, { automaticSites: false });
    assert.deepEqual(enabled.planets.map(p => p.profile), withoutSites.planets.map(p => p.profile));
  }
});

test("land, liquid water and ice partition the surface and giant atmospheres receive no land area", () => {
  assert.deepEqual(surfaceCoverage({ waterPercent: 70, icePercent: 10 }), { landPercent: 30, totalWaterPercent: 70, icePercent: 10, liquidWaterPercent: 60 });
  assert.deepEqual(surfaceCoverage({ waterPercent: 18, icePercent: 78 }), { landPercent: 82, totalWaterPercent: 18, icePercent: 18, liquidWaterPercent: 0 });
  assert.equal(surfaceCoverage({ typeId: "gas-giant", waterPercent: 0, icePercent: 0 }), null);
  assert.equal(surfaceCoverage({ typeId: "ice-giant", waterPercent: 0, icePercent: 0 }), null);
  for (const water of [0, 1, 30, 99, 100]) for (const ice of [0, 20, 100]) {
    const c = surfaceCoverage({ waterPercent: water, icePercent: ice });
    assert.equal(c.landPercent + c.totalWaterPercent, 100);
    assert.equal(c.landPercent + c.liquidWaterPercent + c.icePercent, 100);
    assert.ok(c.icePercent <= c.totalWaterPercent && c.liquidWaterPercent >= 0);
  }
});

test("standard pressure alone cannot certify unbreathable or unassessed gas mixtures", () => {
  const p = { atmosphere: { pressure: 1, name: "Standard" }, meanK: 288, composition: [{ gas: "nitrogen", percent: 79 }, { gas: "oxygen", percent: 21 }] };
  assert.equal(assessAtmosphere(p).breathable, true);
  for (const composition of [
    [{ gas: "nitrogen", percent: 78 }, { gas: "oxygen", percent: 20 }, { gas: "carbon dioxide", percent: 2 }],
    [{ gas: "nitrogen", percent: 78 }, { gas: "oxygen", percent: 20 }, { gas: "other", percent: 2 }],
    [{ gas: "nitrogen", percent: 100 }]
  ]) {
    const atmosphere = assessAtmosphere({ ...p, composition });
    assert.equal(atmosphere.breathable, false);
    assert.ok(atmosphere.equipment.includes("Supplied breathing air"));
  }
  const dense = assessAtmosphere({ ...p, atmosphere: { name: "Superdense", pressure: 8 } });
  assert.equal(dense.breathable, false);
  assert.ok(dense.equipment.includes("Pressure protection"));
  const generated = generateStarSystem("profile-2493").planets[0].profile.atmosphere;
  assert.equal(generated.breathable, true);
  assert.equal(generated.equipment.includes("Supplied breathing air"), false);
});

test("a lone established world keeps population and demand while leaving unmapped counterparts unassigned", () => {
  const system = generateStarSystem("profile-2493", { inhabitedProfiles: false });
  system.planets = [system.planets[0]];
  const profile = addWorldProfiles(system).planets[0].profile;
  assert.ok(profile.civilization.population >= 1e6);
  assert.deepEqual(profile.foreignRelations, { allies: [], rivals: [] });
  assert.deepEqual(profile.economy.routes, []);
  assert.equal(profile.economy.trade, "No mapped trade");
  assert.ok(profile.economy.mainImport && profile.economy.mainExport);
  assert.equal(profile.biosphere.biodiversity, "Not surveyed");
  assert.equal(profile.biosphere.biologicalHazards, "Not assessed");
});

test("three modeled worlds have reciprocal relationships and trade real partner supplies", () => {
  const template = generateStarSystem("profile-2493", { inhabitedProfiles: false });
  template.planets = [1, 2, 3].map((index, i) => ({ ...reference(), index, name: ["I", "II", "III"][i], orbitAU: index }));
  let routeCount = 0, rivals = 0, allies = 0;
  for (let i = 0; i < 30; i++) {
    const system = addWorldProfiles({ ...template, seed: `relations-${i}` });
    const byIndex = new Map(system.planets.map(p => [p.index, p]));
    for (const p of system.planets) {
      for (const kind of ["allies", "rivals"]) for (const relation of p.profile.foreignRelations[kind]) {
        const peer = byIndex.get(relation.planetIndex);
        assert.ok(peer && peer !== p);
        assert.ok(peer.profile.foreignRelations[kind].some(r => r.planetIndex === p.index));
        const otherKind = kind === "allies" ? "rivals" : "allies";
        assert.ok(!p.profile.foreignRelations[otherKind].some(r => r.planetIndex === peer.index));
        if (kind === "allies") allies++; else rivals++;
      }
      for (const route of p.profile.economy.routes) {
        routeCount++;
        const peer = byIndex.get(route.planetIndex);
        assert.ok(peer.profile.economy.exports.includes(route.importGood));
        assert.ok(p.profile.economy.exports.includes(route.exportGood));
        assert.ok(!p.profile.economy.exports.includes(route.importGood));
        const reverse = peer.profile.economy.routes.find(r => r.planetIndex === p.index);
        assert.equal(reverse.importGood, route.exportGood);
        assert.equal(reverse.exportGood, route.importGood);
        assert.notEqual(p.profile.starport.code, "X");
        assert.notEqual(peer.profile.starport.code, "X");
      }
      if (p.profile.economy.routes.length) {
        assert.equal(p.profile.economy.mainImport, p.profile.economy.routes[0].importGood);
        assert.equal(p.profile.economy.mainExport, p.profile.economy.routes[0].exportGood);
      }
    }
  }
  assert.ok(routeCount > 0 && allies > 0 && rivals > 0);
});

test("profiles follow the approved headings, omissions, visible lists and escaping contract", () => {
  const profile = generateStarSystem("profile-2493").planets[0].profile;
  const html = renderWorldProfile(profile);
  const headings = [...html.matchAll(/<h4>(.*?)<\/h4>/g)].map(m => m[1]);
  assert.deepEqual(headings, ["Physical properties", "Gravimetry", "Orbit", "Rotation", "Orbiting bodies", "World age", "Hazard rating", "Climate", "Atmosphere", "Biosphere", "Geosphere", "Hydrosphere", "Civilization", "Economy", "Starport", "Installations", "Affiliation", "Foreign relations"]);
  for (const excluded of ["Native life", "Soils", "Minerals", "Tides", "Currents", "Settlement status", "Settlement pattern", "Faction", "Treaties", "Disputes", "Tendency", "Volcanic activity"]) {
    assert.equal(html.toLowerCase().includes(excluded.toLowerCase()), false, excluded);
  }
  assert.ok(html.includes("°F") && html.includes("Total water includes liquid and ice") && html.includes("<ul>"));
  assert.equal(html.includes("<details"), false);
  assert.equal(html.includes("title="), false);
  const unsafe = '<img src=x onerror="alert(1)">';
  const modified = structuredClone(profile);
  modified.affiliation = unsafe;
  modified.installations[0].purpose = unsafe;
  modified.atmosphere.composition[0].gas = unsafe;
  modified.foreignRelations.allies = [{ planetIndex: 2, name: unsafe }];
  modified.economy.routes = [{ planetIndex: 2, name: unsafe, importGood: unsafe, exportGood: unsafe }];
  const escaped = renderWorldProfile(modified);
  assert.equal(escaped.includes("<img"), false);
  assert.ok(escaped.includes("&lt;img"));
});

test("1000 seeded systems retain valid coverage, source population bands, port capabilities, ages and references", t => {
  let count = 0;
  const goods = new Set(COMMODITIES.map(x => x.name));
  for (let i = 0; i < 1000; i++) {
    const system = generateStarSystem(`regression-${i}`);
    let age;
    for (const p of system.planets) {
      assert.ok(p.icePercent >= 0 && p.icePercent <= p.waterPercent);
      if (!p.profile) { assert.equal(p.habitable, false); continue; }
      count++;
      const f = p.profile;
      assert.ok(!["gas-giant", "ice-giant"].includes(p.typeId));
      assert.equal(f.physical.massEarth, p.mass);
      assert.ok(Math.abs(f.physical.escapeVelocityKms - 11.186 * Math.sqrt(p.mass / p.radius)) <= 0.0051);
      assert.equal(f.hydrosphere.landPercent + f.hydrosphere.liquidWaterPercent + f.hydrosphere.icePercent, 100);
      assert.equal(f.geosphere.landPercent, f.hydrosphere.landPercent);
      assert.ok(Math.abs(f.climate.averageF - ((p.meanK - 273.15) * 9 / 5 + 32)) <= 0.051);
      if (age !== undefined) assert.equal(f.worldAge.estimatedGyr, age);
      age = f.worldAge.estimatedGyr;
      assert.ok(age > 0 && age <= Math.min(10.99, 8 * system.star.mass / system.star.luminosity) + .00051);
      assert.ok(POPULATION_BANDS.some(b => f.civilization.population >= b.min * b.unit && f.civilization.population <= b.max * b.unit));
      assert.ok(PROFILE_TECH_LEVELS.some(x => x.name === f.civilization.technology));
      assert.ok(goods.has(f.economy.mainImport) && goods.has(f.economy.mainExport));
      assert.notEqual(f.economy.mainImport, f.economy.mainExport);
      assert.ok(STARPORT_CLASSES[f.starport.code]);
      if (f.starport.code === "A") assert.equal(f.civilization.technology, "Interstellar Age");
      if (f.starport.code === "X") { assert.equal(f.starport.type, "None"); assert.deepEqual(f.starport.services, []); assert.deepEqual(f.economy.routes, []); }
      if (f.starport.type === "Surface and orbital") assert.ok(f.orbitingBodies.artificialSatellites.includes("Orbital starport"));
      for (const installation of f.installations) {
        if (installation.location.startsWith("Moon ")) assert.ok(f.orbitingBodies.moons.includes(installation.location.slice(5)));
        if (installation.location === "Orbit") assert.ok(f.orbitingBodies.artificialSatellites.includes(installation.type));
        assert.ok(!Object.hasOwn(installation, "faction"));
      }
    }
  }
  assert.ok(count > 100);
  t.diagnostic(`Validated ${count} inhabited profiles across 1000 seeded systems.`);
});

test("surface water distinguishes shares of water from shares of the surface", () => {
  const html = renderSurfaceWater({ landPercent: 70, totalWaterPercent: 30, liquidWaterPercent: 27.9, icePercent: 2.1 });
  assert.match(html, /Land<\/dt><dd>70% of the surface/);
  assert.match(html, /Water<\/dt><dd>30% of the surface/);
  assert.match(html, /Liquid<\/strong>: 93%<\/li>/);
  assert.match(html, /Ice<\/strong>: 7%<\/li>/);
  assert.doesNotMatch(renderSurfaceWater(surfaceCoverage({ waterPercent: 0, icePercent: 0 })), /<ul>/);
});
