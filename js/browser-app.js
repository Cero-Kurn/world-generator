import { generateStarSystem } from "./star-system.js?v=breathable-air-1";
import { randomSeed } from "./random.js";
import { getSystemBodies, resolveView, viewFromHash, viewHash, renderBrowser, renderStarSummary } from "./system-browser.js?v=breathable-air-1";
import { MAX_SYSTEM_FILE_BYTES, REPORT_CSS, serializeSystem, parseSystemFile, renderReportBody, renderSystemReport, savedFileName } from "./system-files.js?v=breathable-air-1";

function downloadText(document, content, mimeType, filename) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function titleCaseText(region) {
  if (!region?.ownerDocument) return;
  const textNodes = region.ownerDocument.createTreeWalker(region, 4); // NodeFilter.SHOW_TEXT
  for (let node = textNodes.nextNode(); node; node = textNodes.nextNode()) {
    node.data = node.data.replace(/(\d\s*(?:km\/s|km|atm|m\/s|kg|g)\b)|(^|[^\p{L}\p{N}'’])\p{Ll}/gu,
      (match, measurement) => measurement ? match : match.toUpperCase());
  }
}

export function createBrowserApp({ document = globalThis.document, window = globalThis, generateSystem = generateStarSystem, download } = {}) {
  const output = document.querySelector("#output");
  const seedControls = document.querySelector("#seedControls");
  const seedInput = document.querySelector("#seedInput");
  const fileInput = document.querySelector("#openSystemFile");
  const status = document.querySelector("#fileStatus");
  const printArea = document.querySelector("#printArea");
  const save = download ?? ((...args) => downloadText(document, ...args));
  let system = null;
  let view = { bodyId: null, tab: "profile" };

  function setStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle("error", error);
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set("seed", system.seed);
    url.hash = viewHash(view);
    window.history.replaceState(null, "", url);
  }

  function render(focusSelector = null) {
    const navScroll = output.querySelector(".body-list")?.scrollTop ?? 0;
    const focusedControl = seedControls?.contains(document.activeElement) ? document.activeElement : null;
    output.innerHTML = renderBrowser(system, view);
    const profilePanel = output.querySelector('#detailPanel[aria-labelledby="profileTab"]');
    titleCaseText(profilePanel);
    titleCaseText(output.querySelector(".body-navigation"));
    if (seedControls) output.querySelector(".seed-actions")?.append(seedControls);
    focusedControl?.focus({ preventScroll: true });
    document.querySelector("#systemTitle").textContent = system.name;
    const bodies = getSystemBodies(system);
    document.querySelector("#systemMeta").textContent = `${bodies.length} system ${bodies.length === 1 ? "body" : "bodies"} · ${bodies.filter(b => b.data.profile).length} inhabited profiles`;
    const starSummary = document.querySelector("#starSummary");
    starSummary.innerHTML = renderStarSummary(system);
    titleCaseText(starSummary);
    const list = output.querySelector(".body-list");
    if (list) list.scrollTop = navScroll;
    if (focusSelector) output.querySelector(focusSelector)?.focus({ preventScroll: true });
  }

  function showBody(index, focusSelector) {
    const body = getSystemBodies(system)[index];
    if (!body) return;
    view = resolveView(system, { bodyId: body.id });
    render(focusSelector);
    syncUrl();
  }

  function showTab(tab) {
    view = resolveView(system, { ...view, tab });
    render(`[data-tab="${view.tab}"]`);
    syncUrl();
  }

  function showGeneratedSystem(next, nextView, message = "") {
    renderBrowser(next, nextView);
    system = next;
    view = nextView;
    seedInput.value = next.seed;
    render();
    syncUrl();
    setStatus(message);
  }

  function generate(initial = false) {
    const seed = seedInput.value.trim() || "Canopus-01";
    try {
      const next = generateSystem(seed);
      const nextView = initial ? viewFromHash(next, window.location.hash) : resolveView(next);
      showGeneratedSystem(next, nextView);
    } catch (error) {
      setStatus(`Could not generate the system: ${error.message}`, true);
    }
  }

  function findHabitableSystem() {
    try {
      for (let attempt = 0; attempt < 256; attempt++) {
        const candidate = generateSystem(randomSeed());
        const body = getSystemBodies(candidate).find(({ data }) =>
          data.habitable && data.profile?.atmosphere?.breathable);
        if (body) {
          showGeneratedSystem(candidate, resolveView(candidate, { bodyId: body.id }),
            `${body.name} has a breathable atmosphere.`);
          return;
        }
      }
      setStatus("No world with breathable air found. Try Find Habitable System again.", true);
    } catch (error) {
      setStatus(`Could not find a habitable system: ${error.message}`, true);
    }
  }

  function saveSystem() {
    save(serializeSystem(system, view), "application/json", savedFileName(system, "world.json"));
    setStatus("System file download started. Use Open system to restore it.");
  }

  function saveReport() {
    save(renderSystemReport(system), "text/html;charset=utf-8", savedFileName(system, "html"));
    setStatus("Readable report download started for the complete system.");
  }

  function preparePrint() {
    if (!system || !view.bodyId) return;
    printArea.innerHTML = `<style media="print">${REPORT_CSS}</style>${renderReportBody(system, view.bodyId)}`;
  }

  function printBody() {
    preparePrint();
    window.print();
  }

  async function openFile() {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      if (file.size > MAX_SYSTEM_FILE_BYTES) throw new Error("Choose a system file smaller than 10 MB.");
      const saved = parseSystemFile(await file.text());
      renderBrowser(saved.system, saved.view);
      system = saved.system;
      view = saved.view;
      seedInput.value = system.seed;
      render();
      syncUrl();
      setStatus("Opened the saved system with its original values and Notes.");
    } catch (error) {
      setStatus(`Could not open this system: ${error.message}`, true);
    } finally { fileInput.value = ""; }
  }

  function onClick(event) {
    const bodyButton = event.target.closest("[data-body-index]");
    if (bodyButton) {
      const index = Number(bodyButton.dataset.bodyIndex);
      showBody(index, `[data-body-index="${index}"]`);
      return;
    }
    const tab = event.target.closest("[data-tab]");
    if (tab) { showTab(tab.dataset.tab); return; }
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action) {
      try {
        if (action === "open") fileInput.click();
        else if (system && action === "print") printBody();
        else if (system && action === "save-system") saveSystem();
        else if (system && action === "save-report") saveReport();
        output.querySelector(".save-menu")?.removeAttribute("open");
      } catch (error) { setStatus(`Could not complete this action: ${error.message}`, true); }
      return;
    }
    const link = event.target.closest('a[href^="#"]');
    if (link && system) {
      const hash = link.getAttribute("href");
      const next = viewFromHash(system, hash);
      const exists = getSystemBodies(system).some(b => hash === `#${b.id}` || hash === `#${b.id}-sites`);
      if (exists) {
        event.preventDefault();
        view = next;
        render();
        syncUrl();
        output.querySelector(".detail-heading h2")?.focus({ preventScroll: true });
      }
    }
  }

  return {
    start() {
      const requestedSeed = new URLSearchParams(window.location.search).get("seed");
      if (requestedSeed?.trim()) seedInput.value = requestedSeed;
      document.querySelector("#generateButton").addEventListener("click", () => generate());
      document.querySelector("#randomButton").addEventListener("click", () => { seedInput.value = randomSeed(); generate(); });
      document.querySelector("#habitableButton").addEventListener("click", findHabitableSystem);
      seedInput.addEventListener("keydown", event => { if (event.key === "Enter") generate(); });
      output.addEventListener("click", onClick);
      output.addEventListener("change", event => { if (event.target.id === "bodySelect") showBody(Number(event.target.value), "#bodySelect"); });
      output.addEventListener("keydown", event => {
        const tab = event.target.closest("[data-tab]");
        if (!tab || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const body = getSystemBodies(system).find(b => b.id === view.bodyId);
        const sites = body?.kind === "planet";
        showTab(event.key === "Home" ? "profile" : event.key === "End" ? sites ? "sites" : "profile" : sites && view.tab === "profile" ? "sites" : "profile");
      });
      fileInput.addEventListener("change", openFile);
      window.addEventListener("hashchange", () => { if (system) { view = viewFromHash(system, window.location.hash); render(); } });
      window.addEventListener("beforeprint", preparePrint);
      window.addEventListener("afterprint", () => { printArea.innerHTML = ""; });
      generate(true);
    },
    getState: () => ({ system, view: { ...view } })
  };
}
