import test from "node:test";
import assert from "node:assert/strict";
import { generateStarSystem } from "../js/star-system.js";
import { createBrowserApp } from "../js/browser-app.js";
import { getSystemBodies, resolveView, viewFromHash, viewHash, renderBrowser } from "../js/system-browser.js";
import { serializeSystem, parseSystemFile, renderSystemReport, renderReportBody, savedFileName } from "../js/system-files.js";

function harness({ url = "https://example.test/?seed=profile-13728#planet-3", generate = generateStarSystem } = {}) {
  const elements = Object.fromEntries(["output", "seedInput", "generateButton", "randomButton", "habitableButton", "systemTitle", "systemMeta", "starSummary", "openSystemFile", "fileStatus", "printArea"].map(id => [id, {
    id, value: id === "seedInput" ? "Canopus-01" : "", innerHTML: "", textContent: "", files: [], handlers: {},
    classList: { toggle() {} }, addEventListener(event, handler) { this.handlers[event] = handler; }, querySelector() { return null; }, click() { this.clicked = true; }
  }]));
  const document = { querySelector: selector => elements[selector.slice(1)] };
  const window = { location: new URL(url), listeners: {}, prints: 0, print() { this.prints++; }, addEventListener(name, fn) { this.listeners[name] = fn; } };
  window.history = { replaceState(_state, _unused, next) { window.location = new URL(next); } };
  const downloads = [];
  let calls = 0;
  const app = createBrowserApp({ document, window, generateSystem(seed) { calls++; return generate(seed); }, download(content, mime, filename) { downloads.push({ content, mime, filename }); } });
  const click = (selector, node) => elements.output.handlers.click({ target: { closest: candidate => candidate === selector ? node : null }, preventDefault() {} });
  app.start();
  return { app, elements, window, downloads, calls: () => calls, click };
}

test("the browser opens old body/site links and changes selection without rerolling the system", () => {
  const h = harness();
  const original = structuredClone(h.app.getState().system);
  assert.equal(h.app.getState().view.bodyId, "planet-3");
  assert.equal((h.elements.output.innerHTML.match(/class="world-profile"/g) ?? []).length, 1);
  h.click("[data-body-index]", { dataset: { bodyIndex: "1" } });
  assert.deepEqual(h.app.getState().view, { bodyId: "planet-2", tab: "profile" });
  h.click("[data-tab]", { dataset: { tab: "sites" } });
  assert.deepEqual(h.app.getState().view, { bodyId: "planet-2", tab: "sites" });
  assert.ok(h.elements.output.innerHTML.includes('class="feature-notes"'));
  assert.equal(h.window.location.hash, "#planet-2-sites");
  assert.equal(h.calls(), 1);
  assert.deepEqual(h.app.getState().system, original);
  assert.equal(h.elements.systemTitle.textContent, original.name);
});

test("body counterpart links navigate to the other profile and local-site links open its sites tab", () => {
  const h = harness();
  h.click('a[href^="#"]', { getAttribute: () => "#planet-2" });
  assert.deepEqual(h.app.getState().view, { bodyId: "planet-2", tab: "profile" });
  h.click('a[href^="#"]', { getAttribute: () => "#planet-2-sites" });
  assert.deepEqual(h.app.getState().view, { bodyId: "planet-2", tab: "sites" });
  assert.equal(h.calls(), 1);
});

test("tabs support arrow/Home/End keys and the mobile body selector changes the same view", () => {
  const h = harness();
  const tabEvent = key => ({ key, preventDefault() {}, target: { closest: () => ({ dataset: { tab: h.app.getState().view.tab } }) } });
  h.elements.output.handlers.keydown(tabEvent("ArrowRight"));
  assert.equal(h.app.getState().view.tab, "sites");
  h.elements.output.handlers.keydown(tabEvent("Home"));
  assert.equal(h.app.getState().view.tab, "profile");
  h.elements.output.handlers.keydown(tabEvent("End"));
  assert.equal(h.app.getState().view.tab, "sites");
  h.elements.output.handlers.change({ target: { id: "bodySelect", value: "0" } });
  assert.deepEqual(h.app.getState().view, { bodyId: "planet-1", tab: "profile" });
  assert.equal(h.calls(), 1);
});

test("Generate and Enter create a new system while browsing alone preserves every value", () => {
  const h = harness();
  h.elements.seedInput.value = "Canopus-01";
  h.elements.generateButton.handlers.click();
  assert.equal(h.calls(), 2);
  assert.equal(h.app.getState().system.seed, "Canopus-01");
  h.elements.seedInput.value = "context-6";
  h.elements.seedInput.handlers.keydown({ key: "Enter" });
  assert.equal(h.calls(), 3);
  assert.equal(h.app.getState().system.seed, "context-6");
  assert.equal(h.app.getState().view.bodyId, "planet-1");
});

test("Save provides both complete formats and Open restores original data and selection without generation", async () => {
  const h = harness();
  const original = structuredClone(h.app.getState().system);
  h.click("[data-tab]", { dataset: { tab: "sites" } });
  h.click("[data-action]", { dataset: { action: "save-system" } });
  h.click("[data-action]", { dataset: { action: "save-report" } });
  assert.equal(h.downloads.length, 2);
  assert.ok(h.downloads[0].filename.endsWith(".world.json"));
  assert.ok(h.downloads[1].filename.endsWith(".html"));
  assert.deepEqual(parseSystemFile(h.downloads[0].content).system, original);
  assert.ok(h.downloads[1].content.includes("Planet I") && h.downloads[1].content.includes("Planet III"));
  h.elements.seedInput.value = "Canopus-01";
  h.elements.generateButton.handlers.click();
  const callsBeforeLoad = h.calls();
  h.elements.openSystemFile.files = [{ size: h.downloads[0].content.length, text: async () => h.downloads[0].content }];
  await h.elements.openSystemFile.handlers.change();
  assert.equal(h.calls(), callsBeforeLoad);
  assert.deepEqual(h.app.getState().system, original);
  assert.deepEqual(h.app.getState().view, { bodyId: "planet-3", tab: "sites" });
  assert.equal(h.elements.seedInput.value, original.seed);
});

test("bad or incomplete system files leave the open system and selection unchanged", async () => {
  const h = harness();
  const before = structuredClone(h.app.getState());
  const bad = JSON.parse(serializeSystem(before.system, before.view));
  delete bad.system.planets[1].profile.atmosphere;
  for (const content of ["{bad json", JSON.stringify({ format: "other", version: 1 }), JSON.stringify(bad)]) {
    h.elements.openSystemFile.files = [{ size: content.length, text: async () => content }];
    await h.elements.openSystemFile.handlers.change();
    assert.match(h.elements.fileStatus.textContent, /Could not open/);
    assert.deepEqual(h.app.getState(), before);
  }
  h.elements.openSystemFile.files = [{ size: 11 * 1024 * 1024, text: async () => { throw new Error("Must not read oversized file"); } }];
  await h.elements.openSystemFile.handlers.change();
  assert.match(h.elements.fileStatus.textContent, /smaller than 10 MB/);
  assert.deepEqual(h.app.getState(), before);
});

test("Print includes the selected body's full profile and local-site Notes from either tab", () => {
  const h = harness();
  h.click("[data-action]", { dataset: { action: "print" } });
  assert.equal(h.window.prints, 1);
  const printed = h.elements.printArea.innerHTML;
  assert.ok(printed.includes('id="planet-3"') && printed.includes('id="planet-3-sites"'));
  assert.equal(printed.includes('id="planet-2"'), false);
  for (const site of h.app.getState().system.planets[2].sites) for (const feature of site.features) {
    assert.ok(printed.includes(feature.notes.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;")));
  }
  h.window.listeners.afterprint();
  assert.equal(h.elements.printArea.innerHTML, "");
  h.window.listeners.beforeprint();
  assert.ok(h.elements.printArea.innerHTML.includes('id="planet-3-sites"'));
});

test("top-level belts and companion stars remain selectable while orbiting bodies stay under their parent", () => {
  const source = generateStarSystem("profile-13728");
  source.bodies = [source.planets[2], { id: "belt-inner", kind: "asteroid-belt", name: "Inner Belt", type: "Asteroid belt", innerAU: 2, outerAU: 3, orbitingBodies: [{ name: "Survey station", type: "Station", notes: "Records are visible." }] }, { id: "companion-a", kind: "companion-star", name: "Companion A", type: "Companion star", mass: 0.72, luminosity: 0.16, spectralClass: "K", orbitingBodies: [{ name: "Companion planet", type: "Rocky world" }] }];
  const bodies = getSystemBodies(source);
  assert.equal(bodies.length, 3);
  assert.deepEqual(bodies.map(b => b.id), ["planet-3", "belt-inner", "companion-a"]);
  const html = renderBrowser(source, { bodyId: "belt-inner" });
  const navigation = html.split('</aside>')[0];
  assert.ok(navigation.includes("Inner Belt") && navigation.includes("Companion A"));
  assert.ok(navigation.includes("Orbiting bodies: 1 Station"));
  assert.ok(navigation.includes("Survey station"));
  assert.equal(navigation.includes("Companion planet"), false);
  assert.ok(html.includes("Survey station") && html.includes("Records are visible."));
  assert.equal(html.includes('id="sitesTab"'), false);
  assert.deepEqual(parseSystemFile(serializeSystem(source, { bodyId: "belt-inner", tab: "sites" })).view, { bodyId: "belt-inner", tab: "profile" });
});

test("archives and offline reports retain source Notes, escape text and need no network scripts", () => {
  const source = generateStarSystem("context-6");
  source.name = '<script>alert("title")</script>';
  source.planets[1].sites[0].features[0].notes = '<img src=x onerror="alert(1)">\nFull second line.';
  const restored = parseSystemFile(serializeSystem(source, { bodyId: "planet-2", tab: "sites" }));
  assert.deepEqual(restored.system, source);
  const html = renderSystemReport(source);
  assert.equal(html.includes("<script"), false);
  assert.equal(html.includes("<img"), false);
  assert.ok(html.includes("&lt;img") && html.includes("Full second line."));
  assert.equal(/<(script|link)\b/i.test(html), false);
  assert.ok(html.includes('id="planet-1"') && html.includes('id="planet-2-sites"'));
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
  for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(match[1]), match[1]);
  assert.ok(renderReportBody(source, "planet-2").includes('id="planet-2-sites"'));
  assert.equal(savedFileName({ name: "../../name", seed: "x/y" }, "html").includes("/"), false);
});

test("empty lists, old deep links and invalid selection identifiers have predictable fallbacks", () => {
  const source = generateStarSystem("profile-13728");
  assert.deepEqual(viewFromHash(source, "#planet-3-sites"), { bodyId: "planet-3", tab: "sites" });
  assert.equal(viewHash({ bodyId: "planet-3", tab: "sites" }), "#planet-3-sites");
  assert.deepEqual(resolveView(source, { bodyId: "missing", tab: "other" }), { bodyId: "planet-1", tab: "profile" });
  assert.deepEqual(resolveView(source, null), { bodyId: "planet-1", tab: "profile" });
  const empty = { ...source, planets: [], planetCount: 0, habitableWorlds: [] };
  assert.ok(renderBrowser(empty, {}).includes("No bodies available"));
  assert.deepEqual(resolveView(empty), { bodyId: null, tab: "profile" });
  const duplicate = { ...source, bodies: [source.planets[0], source.planets[0]] };
  assert.throws(() => getSystemBodies(duplicate), /unique/);
});

test("100 complete systems round-trip without losing fields, Notes or the selected body/tab", () => {
  for (let i = 0; i < 100; i++) {
    const source = generateStarSystem(`browse-round-trip-${i}`);
    const last = source.planets.at(-1);
    const view = { bodyId: `planet-${last.index}`, tab: "sites" };
    const restored = parseSystemFile(serializeSystem(source, view));
    assert.deepEqual(restored.system, source);
    assert.deepEqual(restored.view, view);
  }
});

test("Find Habitable System skips unsuitable candidates and opens the breathable world's profile", () => {
  let calls = 0;
  const h = harness({ generate(seed) {
    const candidate = generateStarSystem("profile-2493", { inhabitedProfiles: ++calls >= 3 });
    return { ...candidate, seed };
  } });
  h.elements.habitableButton.handlers.click();
  const { system, view } = h.app.getState();
  assert.equal(h.calls(), 3);
  assert.equal(view.bodyId, "planet-1");
  assert.ok(system.planets[0].profile.atmosphere.breathable);
  assert.equal(h.elements.seedInput.value, system.seed);
  assert.equal(h.window.location.searchParams.get("seed"), system.seed);
  assert.equal(h.window.location.hash, "#planet-1");
});
