/* PART of index.html. */
 


 
 


 
 
let g_ihLr = null;
 
let g_ihLrTimer = null;

 
 

 
 

 
 
function ihLrCompute() {
  g_ihLr = { disabled: true, fingerprint: null, state: { active: false, disabled: true, nObs: 0, epochs: 0, params: { lam: {}, bias: {} }, suppressed: {}, proven: {}, history: [], gradeCal: { learner: {}, engine: {} } }, perPick: [], cached: true };
  return g_ihLr;
}

 
 
 

 
 
function ihLrScheduleRefresh() {
  if (g_ihLrTimer != null && typeof clearTimeout === "function") clearTimeout(g_ihLrTimer);
  g_ihLrTimer = null;
  return null;
}

 
 
function ihRenderLearnerPage() {
  return '<div class="ihlr"><div class="ihlr-card ihlr-wide"><div class="ihlr-h"><div class="ihlr-t">Self-learning engine</div><span class="ihlr-pill off">DISABLED</span></div><div class="ihlr-note">Legacy learner fitting is disabled. No learner-derived corrections or grades are computed or served.</div></div></div>';
}
 
function ihRenderLearnerSection() {
  return '<div class="ihlr" style="grid-template-columns:1fr"><div class="ihlr-card"><div class="ihlr-h"><div class="ihlr-t">Self-learning engine</div><span class="ihlr-pill off">DISABLED</span></div><div class="ihlr-note">No learner adjustments or alternate grades are active.</div></div></div>';
}
 
if (typeof window !== "undefined") {
  window.ihLrCompute = ihLrCompute;
  window.ihRenderLearnerSection = ihRenderLearnerSection;
  window.ihRenderLearnerPage = ihRenderLearnerPage;
}

 
 
 
function getCanonicalTrackedPicksPool() {
  const state = AppState.tracker.state || {};
  const active = Array.isArray(state.activePicks) ? state.activePicks : [];
  const archived = Array.isArray(state.archivedPicks) ? state.archivedPicks : [];
  const deleted = Array.isArray(state.deletedSignatures) ? state.deletedSignatures : [];
  const unique = new Map();
   
  [...active, ...archived]
    .map((p) => ensureTrackedPickKeys(p))
    .filter((p) => !isPickDeleted(p, deleted))
    .forEach((p) => {
       
      const key =
        (typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p)) ||
        makeTrackedSignature(p);
      if (!key) return;
      const existing = unique.get(key);
       
      if (!existing) {
        unique.set(key, p);
        return;
      }
      unique.set(key, resolveTrackedPick(existing, p, true));
    });
  return [...unique.values()];
}
 
function getAllTrackedPicksForReport() {
  return getCanonicalTrackedPicksPool();
}
 

function ihTrackerPickOutcome(pick) {
  const r = String(pick?.resultStatus || "").toLowerCase();
  const s = r || String(pick?.engineResultStatus || "").toLowerCase();
  return s === "win" || s === "loss" || s === "push" ? s : "";
}
 
 
function ihTrackerRecord(items) {
  const base = { settled: 0, wins: 0, losses: 0, pushes: 0, voids: 0, winPct: NaN, netWins: 0 };
   
  (Array.isArray(items) ? items : []).forEach((pick) => {
    const s = ihTrackerPickOutcome(pick);
if (!s && TableView.isVoid(pick)) { base.voids++; return; }
if (!s) return;
/* Design: a bet that was given back is no result; it is counted apart, as in every engine */
    if (TableView.isVoid(pick)) { base.voids++; return; }
    base.settled++;
     
    if (s === "win") base.wins++;
    else if (s === "loss") base.losses++;
    else base.pushes++;
  });
  const decisive = base.wins + base.losses;
  base.winPct = decisive > 0 ? (base.wins / decisive) * 100 : NaN;
  base.netWins = Number((base.wins - base.losses).toFixed(2));
  return base;
}
 
let g_trackerDerivedState = defaultTrackerDerivedState();
let g_ihDerivedStale = false;
 
function makeDerivedBucket(label = "") {
   
  const bucket = {
    label,
    picks: 0,
    pending: 0,
    settled: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
    voids: 0,
    decisive: 0,
    netWins: 0,
    rawWinRate: null,
    stabilizedWinRate: null,
    reliabilityScore: 0,
    reliabilityTier: "none",
    signalStrength: null,
    signalDirection: "neutral",
    isActionable: false,
    winRate: null,
  };
  Object.defineProperty(bucket, "_eventOutcomeMap", { value: new Map(), writable: true, configurable: true, enumerable: false });
  return bucket;
}
