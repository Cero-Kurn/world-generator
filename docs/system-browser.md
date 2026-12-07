# System browser

The page follows the approved browsing sketch: the system name sits above a compact primary-star/seed toolbar; a persistent list of top-level system bodies opens one body's information in the panel beside it. Orbiting bodies remain under their parent. The Profile and Local sites tabs reuse the approved fields and visible feature Notes.

On wide screens, the navigation, detail heading, tabs and Print/Save controls stay in place while the details scroll. The approved three-column world profile adapts to the detail panel's width. On small screens the list becomes a labeled body selector and the page flows vertically.

## Navigation

- Body selection and tab changes use the already generated system. They do not advance any random stream or reroll values.
- Existing links such as `?seed=profile-13728#planet-3` and `#planet-3-sites` open the corresponding body and tab. Trade/relationship links switch the detail panel to the actual counterpart. The URL tracks the current selection.
- Sidebar buttons support normal keyboard activation; tabs support arrow keys, Home and End. Selection is indicated with `aria-current` and `aria-selected` as well as color.
- Generate, Enter in the seed field, and Random Seed create a new system. Choosing a body does not.

The current procedural generator produces a primary star and planets. This layout does not add random companion stars or asteroid belts. The body adapter also accepts a `system.bodies` array of top-level records, so those types can be displayed when supplied. If present, that array is authoritative for navigation; otherwise the existing `system.planets` array is used.

Planet records keep their existing fields and use `planet-{index}` identifiers. Other top-level records can provide `id`, `kind`, `name`, `type`, an optional `properties: [{label, value}]` list, `description`, `notes`, and a nested `orbitingBodies` list. Generic companion-star records can also expose mass, spectral class, luminosity and temperature; belt records can expose inner and outer AU. Those supplied values are displayed rather than invented. IDs must be unique lowercase slugs. Nested orbiting bodies never become additional sidebar entries.

## Print, Save and Open

**Print** prepares the selected body's entire profile and its local-site evidence/Notes, regardless of the active tab. Browser Print / Save as PDF uses a light layout with navigation, seed controls and action buttons removed. The standard browser print command also prepares this view. Other bodies are excluded from that print job.

**Save** offers two downloads for the complete system:

| Option | Contents | How to use it |
| --- | --- | --- |
| System file (`.world.json`) | Versioned full system snapshot, all generated values, source Notes and current body/tab | Use **Open system** in the app to restore it. |
| Readable report (`.html`) | Standalone light-format report with star data, a linked body outline, every body profile and every local site/Note | Open in a browser without a server or external assets; read it or print/save it as PDF. |

Restoring a system file uses its stored data, not a seed-only regeneration. It preserves the saved system even if the generator's rules change later. The app checks the file format, size and every body/hidden tab before replacing the current system. Invalid files leave the working system and selection intact. Text is escaped in both the app and standalone reports; saved files do not execute code.

The JSON envelope is `format: "world-generator-system"`, `version: 1`, `appVersion: "0.3"`, `savedAt`, `view`, and `system`. Unknown format versions are rejected. The current file limit is 10 MB and 500 top-level bodies. A seed URL is still a convenient link to the current generator, while the JSON snapshot is the durable record of the exact stored result.

## Implementation and checks

`js/presentation.js` holds the existing pure planet/site renderers. `js/system-browser.js` adapts top-level records and renders the navigation/detail frame. `js/browser-app.js` handles selection, controls, focus, printing and downloads. `js/system-files.js` handles snapshots and standalone reports. `js/generator.js` remains the browser entry point and re-exports the existing renderer APIs.

No changes to the physical generation, world-profile catalog, biome rules or feature selection are required for this layout. New or changed browser assets use the shared `system-browser-1` query stamp to prevent returning visitors from loading the old page controller.

`npm test` covers navigation without generation, deep links, tab keyboard controls, mobile selector actions, Generate/Enter, both Save formats, exact restoration, invalid-file atomicity, complete selected-body printing, nested-body placement, report escaping and valid anchors, plus 100 complete snapshot round trips. Existing 1,000-system generation/site/profile checks remain in the suite.
