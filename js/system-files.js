import { esc } from "./presentation.js?v=atmosphere-title-case-1";
import { getSystemBodies, resolveView, renderBodyComplete, renderStarSummary } from "./system-browser.js?v=atmosphere-title-case-1";

export const MAX_SYSTEM_FILE_BYTES = 10 * 1024 * 1024;
const FORMAT = "world-generator-system";
export const REPORT_CSS = `
  *{box-sizing:border-box} body{--bg:#fff;--panel:#fff;--panel-2:#fff;--border:#c9d2d9;--text:#17252e;--muted:#425560;--accent:#183349;--accent-2:#425560;--good:#174e7b;color-scheme:light;margin:0;padding:28px;color:#17252e;background:#fff;font:12px/1.5 system-ui,sans-serif}
  h1{font-size:26px;margin:0 0 8px}h2{font-size:20px}h3{font-size:18px}h4{font-size:12px;color:#183349;text-transform:uppercase}
  a{color:#174e7b;overflow-wrap:anywhere}.report-header{margin-bottom:24px;padding-bottom:18px;border-bottom:2px solid #183349}
  .report-header span,.report-header strong{margin-right:12px}.report-outline{margin-bottom:32px}.report-body{margin:24px 0;padding-top:16px;border-top:1px solid #b5c3cc}
  .profile-columns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.profile-column{min-width:0}
  .profile-section{margin-bottom:22px}.profile-section h4{margin:0 0 8px;padding-bottom:5px;border-bottom:1px solid #c9d2d9}
  dl{margin:0}.profile-field{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:8px;padding:4px 0;font-size:inherit}
  dt{color:#425560}dd{margin:0;min-width:0;overflow-wrap:anywhere}ul{padding-left:17px;margin-top:5px}.profile-field ul{margin:0}
  .planet-title{display:flex;justify-content:space-between;align-items:start}.badge{font-size:11px}.planet-section{margin:20px 0}.data-row{display:flex;justify-content:space-between;gap:18px;padding:4px 0;border-bottom:1px solid #e1e6e9}.data-row span:last-child{text-align:right}
  .feature-notes{white-space:pre-line;color:#344852}.feature-evidence,.site-climate,.site-boundary,.route-goods,.installation-detail,.coverage-note{color:#425560}
  .route-goods,.installation-detail{display:block}.site-link{display:none}.local-site{margin:18px 0;padding:16px;border:1px solid #c9d2d9}.biome-feature{margin:14px 0}
  .report-body+.report-body{break-before:page}h2,h3,h4,dt{break-after:avoid}.profile-field,.data-row{break-inside:avoid}.body-title{margin-bottom:16px}
  @media(max-width:760px){body{padding:16px}.profile-columns{grid-template-columns:1fr}}
  @media print{@page{margin:14mm}body{padding:0;font-size:10px}.profile-columns{grid-template-columns:repeat(3,minmax(0,1fr))}a{color:inherit;text-decoration:none}.report-outline{break-after:page}}
`;

export function serializeSystem(system, view) {
  return JSON.stringify({ format: FORMAT, version: 1, appVersion: "0.3", savedAt: new Date().toISOString(), view: resolveView(system, view), system }, null, 2);
}

function checkTree(value, depth = 0, count = { n: 0 }) {
  if (++count.n > 200000 || depth > 40) throw new Error("This saved system is too complex to open.");
  if (typeof value === "number" && !Number.isFinite(value)) throw new Error("The saved system contains an invalid number.");
  if (value && typeof value === "object") for (const child of Object.values(value)) checkTree(child, depth + 1, count);
}

export function parseSystemFile(content) {
  if (new TextEncoder().encode(content).length > MAX_SYSTEM_FILE_BYTES) throw new Error("Choose a system file smaller than 10 MB.");
  let saved;
  try { saved = JSON.parse(content); } catch { throw new Error("This file is not valid JSON. Choose a saved system file."); }
  if (!saved || saved.format !== FORMAT || saved.version !== 1) throw new Error("This is not a supported World Generator system file.");
  checkTree(saved);
  const system = saved.system;
  if (!system || typeof system.seed !== "string" || !system.seed.trim() || typeof system.name !== "string" || !system.star || typeof system.star.type !== "string") throw new Error("The saved system is missing its name, seed or star data.");
  for (const key of ["mass", "radius", "luminosity", "temperatureK"]) if (!(typeof system.star[key] === "number" && system.star[key] > 0)) throw new Error("The saved system has incomplete star data.");
  const bodies = getSystemBodies(system);
  if (bodies.length > 500) throw new Error("This system has too many top-level bodies to open.");
  for (const body of bodies) {
    if (typeof body.name !== "string" || typeof body.type !== "string") throw new Error("The saved system contains an invalid body name or type.");
    if (body.kind === "planet") {
      const p = body.data;
      if (typeof p.name !== "string" || typeof p.type !== "string") throw new Error("The saved planet is missing its name or type.");
      if (!Number.isInteger(p.index) || p.index < 1) throw new Error("The saved system contains an invalid planet identifier.");
      for (const key of ["mass", "radius", "gravity", "orbitAU", "orbitalPeriodDays", "rotationHours", "axialTilt", "meanK", "waterPercent", "icePercent", "landPercent"]) if (typeof p[key] !== "number") throw new Error("The saved planet is missing physical data.");
      if (!Array.isArray(p.sites) || !Array.isArray(p.biomeFeatures)) throw new Error("The saved planet is missing its site data.");
    }
    // Validate every body, including currently hidden tabs, before replacing
    // the working system. Rendering escapes all source text and runs no code.
    try { renderBodyComplete(body); } catch { throw new Error("The saved system contains incomplete body or profile data."); }
  }
  return { system, view: resolveView(system, saved.view) };
}

export function renderReportBody(system, selectedBodyId = null) {
  const bodies = getSystemBodies(system).filter(b => selectedBodyId === null || b.id === selectedBodyId);
  return `<header class="report-header"><h1>${esc(system.name)}</h1><p>Seed: ${esc(system.seed)}</p><div>${renderStarSummary(system)}</div></header>
    ${selectedBodyId === null && bodies.length ? `<nav class="report-outline" aria-label="System bodies"><h2>System bodies</h2><ul>${bodies.map(b => `<li><a href="#${esc(b.id)}">${esc(b.name)} — ${esc(b.type)}</a></li>`).join("")}</ul></nav>` : ""}
    ${bodies.map(b => `<section class="report-body">${renderBodyComplete(b)}</section>`).join("")}`;
}

export function renderSystemReport(system) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(system.name)} — System report</title><style>${REPORT_CSS}</style></head><body>${renderReportBody(system)}</body></html>`;
}

export function savedFileName(system, extension) {
  const base = `${system.name}-${system.seed}`.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "system";
  return `${base}.${extension}`;
}
