import { esc, row, renderPlanet, renderPlanetSites } from "./presentation.js?v=atmosphere-title-case-1";

const labelForKind = kind => ({ "companion-star": "Companion star", star: "Star", "asteroid-belt": "Asteroid belt" }[kind] ?? "System body");

// Only top-level records enter navigation. Orbiting bodies stay in the
// selected parent's profile. Legacy planet arrays remain supported.
export function getSystemBodies(system) {
  const records = system.bodies ?? system.planets;
  if (!Array.isArray(records)) throw new Error("The system has no body list.");
  const ids = new Set();
  return records.map((data, i) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid system body.");
    const kind = data.kind ?? (Number.isInteger(data.index) ? "planet" : "other");
    const id = kind === "planet" ? `planet-${data.index}` : data.id ?? `body-${i + 1}`;
    if (typeof id !== "string" || !/^[a-z][a-z0-9-]*$/.test(id) || ids.has(id)) throw new Error("Body identifiers must be unique.");
    ids.add(id);
    const name = kind === "planet" ? `Planet ${data.name}` : data.name ?? labelForKind(kind);
    return { id, kind, name, type: data.type ?? labelForKind(kind), data };
  });
}

export function resolveView(system, requested = {}) {
  if (!requested || typeof requested !== "object") requested = {};
  const bodies = getSystemBodies(system);
  const body = bodies.find(b => b.id === requested.bodyId) ?? bodies[0];
  return { bodyId: body?.id ?? null, tab: body?.kind === "planet" && requested.tab === "sites" ? "sites" : "profile" };
}

export function viewFromHash(system, hash = "") {
  let fragment;
  try { fragment = decodeURIComponent(hash.replace(/^#/, "")); } catch { fragment = ""; }
  const bodies = getSystemBodies(system);
  if (bodies.some(b => b.id === fragment)) return resolveView(system, { bodyId: fragment });
  return resolveView(system, { bodyId: fragment.replace(/-sites$/, ""), tab: fragment.endsWith("-sites") ? "sites" : "profile" });
}

export function viewHash(view) {
  return view.bodyId ? `#${view.bodyId}${view.tab === "sites" ? "-sites" : ""}` : "";
}

export function renderStarSummary(system) {
  const star = system.star;
  const planetCount = getSystemBodies(system).filter(body => body.kind === "planet").length;
  const fields = [
    ["Primary", star.type],
    ["Spectral class", star.spectralClass],
    ["Mass", `${star.mass} M☉`],
    ["Luminosity", `${star.luminosity} L☉`],
    ["Temperature", `${star.temperatureK} K`],
    ["Planets", planetCount]
  ];
  return `<span class="star-label">Star data</span><dl class="star-cards">${fields.map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;
}

function renderBodyNavigation(body, index, selected) {
  const profile = body.data.profile?.orbitingBodies;
  const supplied = Array.isArray(body.data.orbitingBodies) ? body.data.orbitingBodies : [];
  const groups = [
    ["Moon", "moons", profile?.moons ?? []],
    ["Artificial satellite", "artificial satellites", profile?.artificialSatellites ?? []],
    ["Ring", "rings", profile?.rings ?? []]
  ];
  const counts = new Map();
  for (const [singular, plural, bodies] of groups) {
    if (bodies.length) counts.set(plural, `${bodies.length} ${bodies.length === 1 ? singular.toLowerCase() : plural}`);
  }
  const suppliedTypes = new Map();
  for (const child of supplied) {
    const type = child?.type ?? "Other";
    const group = suppliedTypes.get(type) ?? { count: 0, habitable: 0 };
    group.count++;
    if (child?.habitable === true) group.habitable++;
    suppliedTypes.set(type, group);
  }
  const summary = [...counts.values(), ...Array.from(suppliedTypes, ([type, group]) =>
    `${group.count} ${type}${group.habitable ? ` (${group.habitable} habitable)` : ""}`)].join(" · ") || "None";
  const habitability = typeof body.data.habitable === "boolean"
    ? `<span>${body.kind === "planet" && body.data.habitable && !body.data.profile ? "Potentially habitable" : `Habitable: ${body.data.habitable ? "Yes" : "No"}`}</span>` : "";
  const children = selected ? [
    ...groups.filter(([, , bodies]) => bodies.length).map(([label, , bodies]) =>
      `<li><strong>${label}${bodies.length === 1 ? "" : "s"}</strong>${orbitingList(bodies)}</li>`),
    ...(supplied.length ? [`<li><strong>Additional orbiting bodies</strong>${orbitingList(supplied)}</li>`] : [])
  ].join("") : "";
  return `<button class="body-button${selected ? " active" : ""}" data-body-index="${index}"${selected ? ' aria-current="page"' : ""} aria-controls="bodyDetail"><strong>${esc(body.name)}</strong><span>${esc(body.type)}</span>${habitability}<span>Orbiting bodies: ${esc(summary)}</span></button>${children ? `<ul class="body-orbits">${children}</ul>` : ""}`;
}

function orbitingList(children, depth = 0) {
  if (!Array.isArray(children) || depth > 12) throw new Error("Invalid orbiting-body list.");
  return `<ul>${children.map(child => typeof child === "string" ? `<li>${esc(child)}</li>` : `<li><strong>${esc(child.name ?? "Orbiting body")}</strong>${child.type ? ` · ${esc(child.type)}` : ""}${typeof child.habitable === "boolean" ? ` · Habitable: ${child.habitable ? "Yes" : "No"}` : ""}${child.notes ? `<p class="feature-notes">${esc(child.notes)}</p>` : ""}${child.orbitingBodies ? orbitingList(child.orbitingBodies, depth + 1) : ""}</li>`).join("")}</ul>`;
}

export function renderBodyProfile(body) {
  if (body.kind === "planet") return renderPlanet(body.data);
  const data = body.data;
  const properties = data.properties ?? [
    ["Spectral class", data.spectralClass],
    ["Mass", data.mass === undefined ? undefined : `${data.mass} M☉`],
    ["Luminosity", data.luminosity === undefined ? undefined : `${data.luminosity} L☉`],
    ["Temperature", data.temperatureK === undefined ? undefined : `${data.temperatureK} K`],
    ["Inner orbit", data.innerAU === undefined ? undefined : `${data.innerAU} AU`],
    ["Outer orbit", data.outerAU === undefined ? undefined : `${data.outerAU} AU`],
    ["Orbital distance", data.orbitAU === undefined ? undefined : `${data.orbitAU} AU`]
  ].filter(([, value]) => value !== undefined).map(([label, value]) => ({ label, value }));
  return `<article class="system-body" id="${esc(body.id)}"><div class="body-title"><h3>${esc(body.name)}</h3><p>${esc(body.type)}</p></div>
    ${data.description ? `<p>${esc(data.description)}</p>` : ""}
    <div class="data-list">${properties.map(p => row(p.label, p.value)).join("")}</div>
    ${data.notes ? `<p class="feature-notes">${esc(data.notes)}</p>` : ""}
    ${data.orbitingBodies?.length ? `<section class="orbiting-bodies"><h4>Orbiting bodies</h4>${orbitingList(data.orbitingBodies)}</section>` : ""}
    </article>`;
}

export function renderBodyComplete(body) {
  return renderBodyProfile(body) + (body.kind === "planet" ? renderPlanetSites(body.data) : "");
}

export function renderBrowser(system, requested) {
  const bodies = getSystemBodies(system);
  const view = resolveView(system, requested);
  const selected = bodies.find(b => b.id === view.bodyId);
  return `<aside class="body-navigation" aria-label="System bodies">
    <div class="navigation-title"><h2>System bodies</h2><span>${bodies.length}</span></div>
    <label class="mobile-body-picker">System body<select id="bodySelect">${bodies.map((b, i) => `<option value="${i}"${b.id === view.bodyId ? " selected" : ""}>${esc(b.name)} — ${esc(b.type)}</option>`).join("")}</select></label>
    <nav class="body-list" aria-label="Choose a system body">${bodies.map((b, i) => renderBodyNavigation(b, i, b.id === view.bodyId)).join("")}</nav>
  </aside>
  <section class="body-detail" id="bodyDetail" aria-label="Selected system body">
    <div class="detail-heading"><div><h2 tabindex="-1">${esc(selected?.name ?? "System bodies")}</h2><span class="body-type">${esc(selected?.type ?? "No bodies available")}</span></div>${selected?.data.profile ? '<span class="badge good">Inhabited world</span>' : ""}</div>
    <div class="detail-tabs" role="tablist" aria-label="Body information"><button id="profileTab" role="tab" data-tab="profile" aria-selected="${view.tab === "profile"}" tabindex="${view.tab === "profile" ? 0 : -1}" aria-controls="detailPanel">Profile</button>${selected?.kind === "planet" ? `<button id="sitesTab" role="tab" data-tab="sites" aria-selected="${view.tab === "sites"}" tabindex="${view.tab === "sites" ? 0 : -1}" aria-controls="detailPanel">Local sites</button>` : ""}</div>
    <div class="detail-scroll" id="detailPanel" role="tabpanel" tabindex="0" aria-labelledby="${view.tab === "sites" ? "sitesTab" : "profileTab"}">${selected ? view.tab === "sites" ? renderPlanetSites(selected.data) : renderBodyProfile(selected) : '<p class="empty-state">This system has no top-level bodies to display.</p>'}</div>
    <div class="body-actions"><button class="secondary" data-action="open">Open system</button><div class="seed-actions"></div><div class="actions-right"><button class="secondary" data-action="print"${selected ? "" : " disabled"}>Print</button><details class="save-menu"><summary>Save</summary><div class="save-options"><button data-action="save-system">System file (.json)</button><button data-action="save-report">Readable report (.html)</button></div></details></div></div>
    <p class="sr-only" role="status">${esc(selected ? `${selected.name} — ${view.tab === "sites" ? "Local sites" : "Profile"}` : "No system bodies")}</p>
  </section>`;
}
