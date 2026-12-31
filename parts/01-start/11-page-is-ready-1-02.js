/* PART of index.html. Inside on-DOMContentLoaded, piece 1 of 2. */
  if (fixturesTodayBtn)
     
    fixturesTodayBtn.addEventListener(
      "click",
      withErrorBoundary(() => loadFixtures(0), "loadFixtures_today"),
    );
  const fixturesTomorrowBtn = document.getElementById("fixturesTomorrowBtn");
   
  if (fixturesTomorrowBtn)
     
    fixturesTomorrowBtn.addEventListener(
      "click",
      withErrorBoundary(() => loadFixtures(1), "loadFixtures_tomorrow"),
    );
const fixtureSelect = document.getElementById("fixtureSelect");
  if (fixtureSelect) fixtureSelect.addEventListener("change", onFixtureSelect);
  if (fixtureSelect) ["focus", "pointerdown", "touchstart"].forEach((t) => fixtureSelect.addEventListener(t, ihWarmSportyList, { passive: true }));
  if (typeof bindLast5SeriesGuards === "function") bindLast5SeriesGuards();
  let teamSearchTimeoutA = null;
  let teamSearchTimeoutB = null;
  const teamAName = document.getElementById("teamAName");
   
  if (teamAName) {
     
    teamAName.addEventListener("input", () => {
window.__ihMatchGen = (window.__ihMatchGen || 0) + 1;
      clearTimeout(teamSearchTimeoutA);
      teamSearchTimeoutA = setTimeout(() => onTeamInput("A"), 250);
    });
  }
  const teamBName = document.getElementById("teamBName");
   
  if (teamBName) {
     
    teamBName.addEventListener("input", () => {
window.__ihMatchGen = (window.__ihMatchGen || 0) + 1;
      clearTimeout(teamSearchTimeoutB);
      teamSearchTimeoutB = setTimeout(() => onTeamInput("B"), 250);
    });
  }
  
  const fetchBtn = document.getElementById("fetchBtn");
  if (fetchBtn) fetchBtn.addEventListener("click", withErrorBoundary(fetchMatchData, "fetchMatchData"));
  const runBtn = document.getElementById("runBtn");
  if (runBtn) runBtn.addEventListener("click", withErrorBoundary(ihRequestRun, "runEngine"));
  const clearBtn = document.getElementById("clearBtn");
  if (clearBtn) clearBtn.addEventListener("click", clearAll);
   
  document.querySelectorAll(".section").forEach((s) => {
    s.classList.add("collapsed");
    s.classList.remove("locked");
  });
  const ls0 = document.getElementById("leagueSelect");
  if (ls0) ls0.value = "";
  const espnEl = document.getElementById("espnSection");
  if (espnEl) espnEl.style.display = "none";
   
  ["aQxSection", "bQxSection"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
  lockFrom("espnSection");
  openSection("leagueSection");
   
  setTimeout(async () => {
    g_trackerSaveFailureCount = 0;
    await refreshTrackerInBackground(true);
  }, 50);
   
  setInterval(() => {
     
    try {
       
      if (typeof archiveExpiredTrackedPicks === "function" && archiveExpiredTrackedPicks()) {
        if (typeof renderTrackedPicks === "function") renderTrackedPicks();
      }
    } catch (_globalHkErr) {
      engineDebug("global archive sweep failed", { error: _globalHkErr?.message || String(_globalHkErr) });
    }
  }, 300000);
   
 
  let _lastResumeAt = 0;

  const RESUME_SYNC_MIN_MS = 3 * 60 * 1000;
  let _lastResumeSyncAt = Date.now();
   
  function resumeLiveTrackerNow() {
     
    const _nowR = Date.now();
    if (_nowR - _lastResumeAt < 1500) return;
    _lastResumeAt = _nowR;
     
