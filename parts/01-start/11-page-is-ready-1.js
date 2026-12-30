/* PART of index.html. Inside on-DOMContentLoaded, piece 1 of 2. */
 
document.addEventListener("DOMContentLoaded", () => {
  if (ensureFreshBuild()) return;
  makeSectionsCollapsible();
   
  const headerErrorBtn = document.getElementById("headerErrorBtn");
   
  if (headerErrorBtn) {
    headerErrorBtn.style.display = "none";
    headerErrorBtn.classList.remove("active");
  }
  const trackerToggleBtn = document.getElementById("trackerToggleBtn");
   
  if (trackerToggleBtn)
     
    trackerToggleBtn.addEventListener(
      "click",
      withErrorBoundary(openTrackerModal, "openTrackerModal"),
    );
  const trackerMilitaryRaidBtn = document.getElementById("trackerMilitaryRaidBtn");
   
  if (trackerMilitaryRaidBtn) {
    let raidTap = 0;
    trackerMilitaryRaidBtn.addEventListener("click", () => { clearTimeout(raidTap); raidTap = setTimeout(() => triggerTrackerMilitaryRaid(), 300); }); /* a double tap is not a raid */
    trackerMilitaryRaidBtn.addEventListener("dblclick", (e) => { e.stopImmediatePropagation(); clearTimeout(raidTap); toggleTrackerDebugView(); });
  }
  const trackerConfigBtn = document.getElementById("trackerConfigBtn");
  if (trackerConfigBtn) trackerConfigBtn.addEventListener("click", toggleTrackerConfigsView);
  const trackerCloseBtn = document.getElementById("trackerCloseBtn");
  if (trackerCloseBtn) trackerCloseBtn.addEventListener("click", closeTrackerModal);
  const trackerDeleteCancelBtn = document.getElementById("trackerDeleteCancelBtn");
  const trackerDeleteOkBtn = document.getElementById("trackerDeleteOkBtn");
   
  if (trackerDeleteCancelBtn)
     
    trackerDeleteCancelBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideTrackerDeleteConfirm(false);
    });
   
  if (trackerDeleteOkBtn)
     
    trackerDeleteOkBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideTrackerDeleteConfirm(true);
    });
  const trackerDeleteConfirm = document.getElementById("trackerDeleteConfirm");
   
  if (trackerDeleteConfirm)
     
    trackerDeleteConfirm.addEventListener("click", (e) => {
       
      if (e.target === trackerDeleteConfirm) {
        e.preventDefault();
        e.stopPropagation();
        hideTrackerDeleteConfirm(false);
      }
    });
  const trackerCopyDataBtn = document.getElementById("trackerCopyDataBtn");
   
  if (trackerCopyDataBtn)
     
    trackerCopyDataBtn.addEventListener("click", function () {
      if (isTrackerConfigsView()) {
        if (window.ihCopyEntireLearningPage) window.ihCopyEntireLearningPage(trackerCopyDataBtn);
        else copyConfigsData();
      } else copyTrackerData();
    });
  const trackerHeadTitle = document.getElementById("trackerHeadTitle");
   
  if (trackerHeadTitle)
     
    trackerHeadTitle.addEventListener("click", () => {
      if (!isTrackerPicksView()) setTrackerModalView("picks");
    });
  const trackerModal = document.getElementById("trackerModal");
   
  if (trackerModal) {
     
    trackerModal.addEventListener("click", (e) => {
      if (e.target !== trackerModal) return;
      if (Date.now() < g_trackerIgnoreBackdropUntil) return;
      if (document.getElementById("trackerDeleteConfirm")?.classList.contains("open")) return;
      closeTrackerModal();
    });
  }
  const trackedPicksBody = document.getElementById("trackedPicksBody");
   
  if (trackedPicksBody)
     
    trackedPicksBody.addEventListener(
      "click",
      withErrorBoundary(handleTrackedPicksActionClick, "handleTrackedPicksActionClick"),
    );
  const leagueSelect = document.getElementById("leagueSelect");
  if (leagueSelect) leagueSelect.addEventListener("change", onLeagueChange);
  const fixturesTodayBtn = document.getElementById("fixturesTodayBtn");
   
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
  if (typeof bindLast10SeriesGuards === "function") bindLast10SeriesGuards();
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
     
    if (_nowR - _lastResumeSyncAt >= RESUME_SYNC_MIN_MS) {
      _lastResumeSyncAt = _nowR;
      refreshTrackerInBackground(true);
    }
    scheduleLiveClockPoll(0);
    const modalOpen = document.getElementById("trackerModal")?.classList.contains("open");
    if (modalOpen) startLiveClockTicker();
  }
  window.addEventListener("focus", () => resumeLiveTrackerNow());
  window.addEventListener("pageshow", () => resumeLiveTrackerNow());
  window.addEventListener("online", () => { refreshTrackerInBackground(true); try { ihSyncRetryIfNeeded(); } catch (_phO) {} });
   
  window.addEventListener("offline", function () {
    let banner = document.getElementById("offlineBanner");
     
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "offlineBanner";
       
      banner.style.cssText =
        "position:fixed;top:0;left:0;right:0;background:#d91f26;color:#fff;padding:8px;text-align:center;font-weight:bold;z-index:9999;";
      banner.textContent = "⚠️ You are offline. Some fetches may fail.";
      document.body.prepend(banner);
    }
    banner.style.display = "block";
  });
   
  window.addEventListener("online", function () {
    const banner = document.getElementById("offlineBanner");
    if (banner) banner.style.display = "none";
  });
   
  window.addEventListener("beforeunload", () => {
     
    if (g_activeFetchController) {
      g_activeFetchController.abort();
    }
  });
   
  const handleExit = () => {
    if (isTrackerStateMeaningfullyEmpty(g_trackerState) && !ihTk3ReadDeleteQueue().length) return;
    pushTrackerStateToServer(g_trackerState, true);
  };
  window.addEventListener("pagehide", handleExit);
   
  document.addEventListener("visibilitychange", () => {
     
    if (document.hidden) {
      handleExit();
      stopLiveClockTicker();
    }   else {
      resumeLiveTrackerNow();
    }
  });
   
   
  [
    ["aFTH2H", "ft"],
    ["bFTH2H", "ft"], ...IH_H2H_Q_IDS.map((id) => [id, "ft"])].forEach(([id, kind]) => {
    const el = document.getElementById(id);
    if (!el) return;
     
    const handleH2HInputSync = () => {
      const tag = document.getElementById("h2hAutoTag");
      if (tag) tag.style.display = "none";
      invalidateFetchedAudit();
      updateSectionLocks();
    };
     
    ["input", "change", "paste", "blur"].forEach((evt) => {
      el.addEventListener(evt, handleH2HInputSync);
    });
  });
  const bucketMap = {};
   
  [
    "aFTScored","aFTAllowed",
    "aFTScoredHome","aFTAllowedHome","aFTScoredAway","aFTAllowedAway",
    "bFTScored","bFTAllowed",
    "bFTScoredHome","bFTAllowedHome","bFTScoredAway","bFTAllowedAway"].forEach(function(id){
    const side = id.charAt(0) === "a" ? "A" : "B";
    const rest = id.slice(1);
    let market = "ft";
    if (/^1H/i.test(rest)) market = "h1";
    bucketMap[id] = [side, market];
  });
  /* the periods, typed by hand, are the owner's own numbers too */
  last10SeriesFieldIds().filter((id) => /^[ab]Q[1-4]/.test(id)).forEach((id) => { bucketMap[id] = [id.charAt(0) === "a" ? "A" : "B", id.charAt(2) === "1" ? "h1" : "ft"]; });
   
  Object.entries(bucketMap).forEach(([id, [side, bucket]]) => {
    const el = document.getElementById(id);
     
    if (el) {
       
      const handleManualStatInput = () => {
         
        g_fetchMeta[side][bucket] = {
          source: "manual",
          venueReliable: g_fetchMeta[side][bucket]?.venueReliable ?? true,
        };
         
        try {
           
          if (typeof AppState !== "undefined" && AppState.context?.data?.[side]) {
            const _srcMap = AppState.context.data[side].dataSourceByMarket || {};
            _srcMap[bucket] = "manual";
            AppState.context.data[side].dataSourceByMarket = _srcMap;
            AppState.context.data[side].dataSource = _srcMap.ft || bucket !== "ft" && AppState.context.data[side].dataSource || "manual";
            AppState.context.data[side].inputIntegrity = null;
          }
        } catch (_eManualSource) {}
        const tagId = side === "A" ? "aAutoTag" : "bAutoTag";
        const tagEl = document.getElementById(tagId);
        if (tagEl) tagEl.style.display = "none";
        const integrityTag = document.getElementById(side === "A" ? "aIntegrityTag" : "bIntegrityTag");
        if (integrityTag) { integrityTag.style.display = "inline"; integrityTag.style.color = "#6b7280"; integrityTag.textContent = "· manual"; }
        invalidateFetchedAudit();
        updateSectionLocks();
      };
      ["input", "change", "paste", "blur"].forEach(evt => el.addEventListener(evt, handleManualStatInput));
    }
  });
   
  [
    "ftMarket", "p1Market", "handicapMarket", "teamAMarket", "teamBMarket",
    "teamAQ1Market", "teamBQ1Market", "q1Market", "q2Market", "q3Market", "q4Market",
    "hqMarket", "lqMarket"].concat(last10SeriesFieldIds().filter((id) => !bucketMap[id])).forEach((id) => {
    const el = document.getElementById(id);
     
    if (el)
       
      el.addEventListener("input", () => {
        invalidateFetchedAudit();
        updateSectionLocks();
      });
  });
  setFetchInputErrors([]);
  setFetchAuditIssues([]);
  validateFetchSection();
   
  window.addEventListener("error", (event) => {
     
    if (
      (event?.message === "Script error." || event?.message === "Script error") &&
      (!event?.lineno || event.lineno === 0)
    ) {
      return;
    }
     
    const detail = {
      message: event?.message || "Unknown runtime error",
      file: event?.filename || "inline",
      line: event?.lineno || 0,
      column: event?.colno || 0,
      stack: event?.error?.stack || "No stack trace attached",
    };
    engineDebug("FATAL RUNTIME ERROR", detail);
  });
   
  if (!window.__IH_GLOBAL_REJECTION_LISTENER__) {
    window.__IH_GLOBAL_REJECTION_LISTENER__ = function (event) {
      const err = event && event.reason;
      const detail = { message: err && err.message ? err.message : String(err), stack: err && err.stack ? err.stack : "No stack trace available", expected: !!(err && err.ihExpectedNetwork === true) };
      if (typeof engineDebug === "function") engineDebug("UNHANDLED PROMISE REJECTION", detail);
    };
    window.addEventListener("unhandledrejection", window.__IH_GLOBAL_REJECTION_LISTENER__);
  }
  const inputsCopyBtn = document.getElementById("inputsCopyBtn");
   
  if (inputsCopyBtn) {
     
    inputsCopyBtn.addEventListener("click", () => {
       
      const ids = ["leagueSelect", "teamAName", "teamBName"].concat([...document.querySelectorAll("input[id]")].map((e) => e.id).filter((id) => /(Market|Scored|Allowed|H2H|Home|Away)$/.test(id) && /^(a|b|p|h|team|ft)/.test(id)));
      const out = {};
       
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim()) out[id] = el.value.trim();
      });
       
      try {
        const picks = window.__lastRunFinalPicks || [];
         
        if (picks.length) {
           
          out.noPlayLog = picks.map(function (pk) {
             
            return {
              market: pk.marketKey || pk.name,
              pick: pk.pick,
              reason: pk.noPlayReason || pk.playReason || pk.whyPick || ("") || null,
              copyLog: pk.copyLog || null,
            };
          });
        }
      } catch (_np) {}
      const text = JSON.stringify(out, null, 2);
       
      const setFb = (ok) => {
        inputsCopyBtn.textContent = ok ? "✅" : "❌";
         
        setTimeout(() => {
          inputsCopyBtn.textContent = "🗒️";
        }, 1800);
      };
      copyTextToClipboard(text, setFb);
    });
  }
