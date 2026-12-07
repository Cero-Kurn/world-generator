const esc = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
const number = value => new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(value);
const list = (items, empty = "None recorded") => items.length ? `<ul>${items.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : esc(empty);
const field = (label, html) => `<div class="profile-field"><dt>${esc(label)}</dt><dd>${html}</dd></div>`;
const text = (label, value) => field(label, esc(value));
const section = (heading, fields, detail = "") => `<section class="profile-section"><h4>${esc(heading)}</h4><dl>${fields.join("")}</dl>${detail}</section>`;
const worldLinks = (worlds, empty) => worlds.length ? `<ul>${worlds.map(w => `<li><a href="#planet-${esc(w.planetIndex)}">${esc(w.name)}</a></li>`).join("")}</ul>` : esc(empty);

export function renderSurfaceWater({ landPercent, totalWaterPercent, liquidWaterPercent, icePercent }) {
  const part = (label, surfacePercent) =>
    `<li><strong>${label}</strong>: ${number(surfacePercent / totalWaterPercent * 100)}%</li>`;
  const breakdown = totalWaterPercent > 0
    ? `<ul>${part("Liquid", liquidWaterPercent)}${part("Ice", icePercent)}</ul>`
    : "";
  return `<dl class="surface-water">
    ${text("Land", `${number(landPercent)}% of the surface`)}
    ${field("Water", `${number(totalWaterPercent)}% of the surface${breakdown}`)}
  </dl>`;
}

export function renderAtmosphericComposition(composition) {
  return field("Composition", list(composition.map(gas => `${gas.gas.replace(/(^|[\s-])\p{Ll}/gu, letter => letter.toUpperCase())}: ${gas.percent}%`)));
}

export function renderWorldProfile(p) {
  const f = p.physical, water = p.hydrosphere;
  const port = p.starport;
  const routes = p.economy.routes.length ? `<ul>${p.economy.routes.map(r => `<li><a href="#planet-${esc(r.planetIndex)}">${esc(r.name)}</a><span class="route-goods">Import: ${esc(r.importGood)}; export: ${esc(r.exportGood)}</span></li>`).join("")}</ul>` : "No routes mapped in this system";
  return `<div class="world-profile">
    <p class="profile-intro">Established, well-inhabited world</p>
    <div class="profile-columns">
      <div class="profile-column">
        ${section("Physical properties", [text("Planet type", f.type), text("Radius", `${number(f.radiusKm)} km`), text("Mass", `${number(f.massEarth)} M⊕`)])}
        ${section("Gravimetry", [text("Gravity", `${number(f.gravityG)} g`), text("Escape velocity", `${number(f.escapeVelocityKms)} km/s`)])}
        ${section("Orbit", [text("Distance", `${number(p.orbit.distanceAU)} AU`), text("Period", `${number(p.orbit.periodDays)} standard days`)])}
        ${section("Rotation", [text("Period", `${number(p.rotation.periodHours)} standard hours`), text("Axial tilt", `${number(p.rotation.axialTiltDegrees)}°`)])}
        ${section("Orbiting bodies", [field("Moons", list(p.orbitingBodies.moons)), field("Rings", list(p.orbitingBodies.rings)), field("Artificial satellites", list(p.orbitingBodies.artificialSatellites))])}
        ${section("World age", [text("Estimated age", `${number(p.worldAge.estimatedGyr)} billion years`), text("Geological stage", p.worldAge.geologicalStage)])}
        ${section("Hazard rating", [text("Classification", p.hazard.classification)], p.hazard.factors.length ? `<div class="profile-hazards">${list(p.hazard.factors)}</div>` : "")}
      </div>
      <div class="profile-column">
        ${section("Climate", [text("Type", p.climate.type), text("Average temperature", `${number(p.climate.averageF)} °F`)])}
        ${section("Atmosphere", [text("Pressure class", p.atmosphere.type === "Standard Atmosphere" ? "Standard Pressure" : p.atmosphere.type), renderAtmosphericComposition(p.atmosphere.composition), text("Breathability", p.atmosphere.breathability), text("Pressure", `${number(p.atmosphere.pressureAtm)} atm`), field("Safety equipment", list(p.atmosphere.equipment, "No special equipment indicated"))])}
        ${section("Biosphere", [field("Dominant biomes", list(p.biosphere.dominantBiomes)), text("Biodiversity", p.biosphere.biodiversity), text("Biological hazards", p.biosphere.biologicalHazards)])}
        ${section("Geosphere", [text("Terrain", p.geosphere.terrain), field("Geological features", list(p.geosphere.features)), text("Tectonic type / activity", p.geosphere.tectonics)])}
        <section class="profile-section"><h4>Hydrosphere</h4>
          ${renderSurfaceWater(water)}
          <dl>${text("Salinity", water.salinity)}${field("Major water bodies / features", list(water.features))}</dl>
        </section>
      </div>
      <div class="profile-column">
        ${section("Civilization", [text("Population", number(p.civilization.population)), text("Government", p.civilization.government), text("Tech level", p.civilization.technology)])}
        ${section("Economy", [text("Resources", `${p.economy.resources.availability}; ${p.economy.resources.materials.join(", ")}`), text("Main import", p.economy.routes.length ? p.economy.mainImport : `Demand: ${p.economy.mainImport}`), text("Main export", p.economy.routes.length ? p.economy.mainExport : `Available: ${p.economy.mainExport}`), text("Trade", p.economy.trade), field("Trade routes", routes)])}
        ${section("Starport", [text("Type", port.type), text("Class", `${port.code} (${port.quality})`), field("Services", list(port.services, "No starport services"))])}
        ${section("Installations", p.installations.map(i => field(i.type, `${esc(i.purpose)}<span class="installation-detail">${esc(i.location)} · ${esc(i.status)}</span>`)))}
        ${section("Affiliation", [text("Affiliation", p.affiliation)])}
        ${section("Foreign relations", [field("Allies", worldLinks(p.foreignRelations.allies, "No allies mapped in this system")), field("Rivals", worldLinks(p.foreignRelations.rivals, "No rivals mapped in this system"))])}
      </div>
    </div>
    <p class="coverage-note">Land and total water cover 100% of the surface. Total water includes liquid and ice.</p>
  </div>`;
}
