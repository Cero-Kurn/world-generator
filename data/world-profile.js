// A small, reviewed catalog for the inhabited-world layer. Full source books
// and spreadsheets are not bundled. See docs/world-profile.md for provenance
// and the distinction between source vocabulary and generator assumptions.
export const PROFILE_SOURCES = {
  workbook: {
    title: "World-Generator Data.xlsx", sheet: "World-Generator",
    fileId: "1mNh0ydt6vt6hIyFw4xwbkyIePXRkPlam",
    sha256: "b7c3fa2f8b50ec7c54d0a184d89ea305a112eaebecdb34e694a139978b86c1b7",
    reviewed: "2026-12-04"
  },
  handbook: { title: "World Creator's Handbook", fileId: "1hfnO3-kH_kt0Hz4-swa83k0Mcn0iPWUf", pages: [9, 10, 13, 18, 19, 20, 42] },
  traveller: { title: "Traveller Explorer's Edition", fileId: "12pxU-b0uUFGgt4KVckO1_FNOA77DaTTb", pages: [66, 67, 68, 70, 71, 72] },
  swn: { title: "Stars Without Number Revised - Free Edition", fileId: "1CTX6NsC_cgXoDAnWBlNGKJh8StrI4Y4w", pages: [174, 175] }
};

// AE8/AE9's ^3/^2 suffixes are interpreted as selection weights.
export const POPULATION_BANDS = [
  { min: 1, max: 9.9, unit: 1e6, weight: 1, cell: "AE2" },
  { min: 10, max: 25.9, unit: 1e6, weight: 1, cell: "AE3" },
  { min: 26, max: 50.9, unit: 1e6, weight: 1, cell: "AE4" },
  { min: 51, max: 99.9, unit: 1e6, weight: 1, cell: "AE5" },
  { min: 100, max: 250.9, unit: 1e6, weight: 1, cell: "AE6" },
  { min: 251, max: 999.9, unit: 1e6, weight: 1, cell: "AE7" },
  { min: 1, max: 9.9, unit: 1e9, weight: 3, cell: "AE8" },
  { min: 10, max: 23.9, unit: 1e9, weight: 2, cell: "AE9" }
];
export const PROFILE_TECH_LEVELS = [
  { name: "Space Age", cell: "AG10" },
  { name: "Stellar Age", cell: "AG11" },
  { name: "Interstellar Age", cell: "AG12" }
];
export const AFFILIATIONS = [
  { name: "Azandia Axis", cell: "AQ2" },
  { name: "Stebeck Concordance", cell: "AQ3" },
  { name: "The Cabal", cell: "AQ4" },
  { name: "The Imperium", cell: "AQ5" },
  { name: "The Kintari Consortium", cell: "AQ6" },
  { name: "Independent", cell: "AQ7" }, // spelling normalized
  { name: "Syndicate", cell: "AQ8" }
];
export const RESOURCE_LEVELS = ["Abundant", "Fair", "Limited", "Minimal", "Plentiful", "Poor", "Rich", "Significant", "Sustainable"];
export const COMMODITIES = [
  { name: "Agricultural goods", cell: "AK18" },
  { name: "Machinery", cell: "AK32" },
  { name: "Industrial metals", cell: "AK12" },
  { name: "Manufactured goods", cell: "AK33" },
  { name: "Pharmaceuticals", cell: "AK36" },
  { name: "Technology", cell: "AK45" },
  { name: "Textiles", cell: "AK7" },
  { name: "Fuel", cell: "AK25" },
  { name: "Industrial chemicals", cell: "AK27" },
  { name: "Rare gases", cell: "AK37" },
  { name: "Spices", cell: "AK6" }
];
export const TRADE_STATES = ["Equal", "Favorable", "Unfavorable", "Deficit", "Surplus"];
// Category names from Traveller, PDF pp. 67-68; no game numeric TL scale
// is attached to the workbook's technology labels.
export const GOVERNMENTS = ["Representative democracy", "Participating democracy", "Civil service bureaucracy", "Feudal technocracy", "Self-perpetuating oligarchy", "Charismatic oligarchy"];
export const STARPORT_CLASSES = {
  A: { quality: "Excellent", services: ["Refined fuel", "Ship construction and repairs"], highport: 6 },
  B: { quality: "Good", services: ["Refined fuel", "Spacecraft construction and repairs"], highport: 8 },
  C: { quality: "Routine", services: ["Unrefined fuel", "Small-craft construction and repairs"], highport: 10 },
  D: { quality: "Poor", services: ["Unrefined fuel", "Limited repairs"], highport: 12 },
  E: { quality: "Frontier", services: ["Landing facilities only"], highport: null },
  X: { quality: "No starport", services: [], highport: null }
};
export const INSTALLATION_TYPES = [
  { name: "Monitoring station", cell: "AO27", purpose: "Environmental observation", locations: ["Surface", "Orbit"] },
  { name: "Research station", cell: "AO31", purpose: "Scientific research", locations: ["Surface", "Orbit", "Moon"] },
  { name: "Military base", cell: "AO26", purpose: "Planetary defense", locations: ["Surface", "Moon"] },
  { name: "Trade station", cell: "AO43", purpose: "Cargo handling", locations: ["Surface", "Orbit"] },
  { name: "Transport station", cell: "AO44", purpose: "Passenger and freight transfer", locations: ["Surface", "Orbit"] }
];
