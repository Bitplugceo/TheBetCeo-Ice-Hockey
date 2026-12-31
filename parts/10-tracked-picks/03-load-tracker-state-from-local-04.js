/* PART of index.html. */
function defaultTrackerDerivedState() {
   
  return {
    totalPicks: 0,
    settledPicks: 0,
    profiles: {},
    environments: {},
    marketSides: {},
    teams: {},
    matchups: {},
    signalBoards: {
      profiles: [],
      environments: [],
      marketSides: [],
      teams: [],
      matchups: [],
    },
    computedAt: null,
  };
}

 
 
function ihPickModelVersion(p) {
  const v = String(p && (p.modelVersion || (p.snapshot && p.snapshot.modelVersion)) || "").trim();
  if (v && v !== "legacy") return v;
  return String(p && p.inputSource || "") === "ih-poisson-v1" ? "ih-poisson-v1" : v;
}
function normalizeModelVersion(version) {
  return String(version || "legacy").trim() || "legacy";
}
 
function getCurrentModelVersion() {
  return normalizeModelVersion(ENGINE_MODEL_VERSION);
}
