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
 
 
