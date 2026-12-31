/* PART of index.html. Inside on-DOMContentLoaded, piece 1 of 2. */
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
  last5SeriesFieldIds().filter((id) => /^[ab]Q[1-4]/.test(id)).forEach((id) => { bucketMap[id] = [id.charAt(0) === "a" ? "A" : "B", id.charAt(2) === "1" ? "h1" : "ft"]; });
   
  Object.entries(bucketMap).forEach(([id, [side, bucket]]) => {
    const el = document.getElementById(id);
     
    if (el) {
       
      const handleManualStatInput = () => {
         
