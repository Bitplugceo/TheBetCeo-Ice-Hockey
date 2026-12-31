/* PART of index.html. */

 
 
let g_trackerScrollLockY = 0;
 
function lockPageBehindTracker() {
if (document.body.classList.contains("tracker-open")) return;
  g_trackerScrollLockY = window.scrollY || window.pageYOffset || 0;
  document.body.classList.add("tracker-open");
  document.body.style.top = `-${g_trackerScrollLockY}px`;
}
 
function unlockPageBehindTracker() {
  const y = g_trackerScrollLockY || 0;
  document.body.classList.remove("tracker-open");
  document.body.style.top = "";
  window.scrollTo(0, y);
}
 
let _trackerHousekeepingTimer = null;
 
function startTrackerHousekeepingTicker() {
  stopTrackerHousekeepingTicker();
   
  _trackerHousekeepingTimer = setInterval(() => {
     
    try {
      

      renderTrackedPicks();
    } catch (_hkErr) {
      engineDebug("tracker housekeeping tick failed", { error: _hkErr?.message || String(_hkErr) });
    }
  }, 60000);
}
 
function stopTrackerHousekeepingTicker() {
   
  if (_trackerHousekeepingTimer) {
    clearInterval(_trackerHousekeepingTimer);
    _trackerHousekeepingTimer = null;
  }
}
 
async function openTrackerModal() {
  const modal = document.getElementById("trackerModal");
  if (!modal) return;
  g_trackerModalView = "picks";
  window.__trackerRenderLimit = 50;
  lockPageBehindTracker();
  window.__trackerOpener = document.activeElement;
modal.classList.add("open");
modal.setAttribute("aria-hidden", "false");
try { document.getElementById("trackerCloseBtn").focus({ preventScroll: true }); } catch (_f) {}
updateTrackerInsightsButton();
  syncTrackerModalView();
  /* Design: the page is on the screen before its picks are worked out. */
  if (window.IH_SHADOW !== true && !document.hidden) await new Promise((go) => { requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); });
  try { await window.primeTrackerStateForRun(); } catch (_prime) { engineDebug("tracker not ready", { error: _prime?.message || String(_prime) }); }
if (!modal.classList.contains("open")) return;
refreshTrackerInBackground(true);
  scheduleLiveClockPoll(0);
  startLiveClockTicker();
  startTrackerHousekeepingTicker();
}
 
function closeTrackerModal() {
  const modal = document.getElementById("trackerModal");
  if (!modal) return;
  g_trackerModalView = "picks";
  clearTrackerFollowupRefresh();
  clearTimeout(_liveClockPollTimer);
  _liveClockPollTimer = null;
  stopLiveClockTicker();
  stopTrackerHousekeepingTicker();
  modal.classList.remove("open");
  syncTrackerModalView();
  modal.setAttribute("aria-hidden", "true");
unlockPageBehindTracker();
const opener = window.__trackerOpener, goBack = () => { try { if (opener && document.contains(opener) && (document.activeElement === document.body || modal.contains(document.activeElement)) && !modal.classList.contains("open")) opener.focus({ preventScroll: true }); } catch (_f) {} };
window.__trackerOpener = null;
goBack();
setTimeout(goBack, 200); /* the page behind comes back a moment later */
}
 
let g_trackerRenderToken = 0;

 
 
function isRetainedMarketKey(marketKey) {
   
  return new Set(["ft", "p1", "team_a", "team_b", "handicap", "winner", "q1"])
    .has(String(marketKey || "").toLowerCase());
}
 

 
 
