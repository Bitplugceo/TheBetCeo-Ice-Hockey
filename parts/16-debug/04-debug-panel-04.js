/* PART of index.html. */
  async function runTestFetch() {
     
    try {
      let waitCycles = 0;
       
      while (typeof g_trackerState === "undefined" && waitCycles < 20) {
        await new Promise((r) => setTimeout(r, 100));
        waitCycles++;
      }
    } catch (e) {
      engineDebug("Wait-for-tracker-state loop failed", { error: e?.message || String(e) });
    }
    let totalSuspects = 0;
    if (typeof _schedCache !== "undefined") _schedCache.clear();
    if (typeof _summaryCache !== "undefined") _summaryCache.clear();
if (typeof _fixtureCache !== "undefined") _fixtureCache.clear();
    if (typeof _teamCatalogCache !== "undefined") _teamCatalogCache.clear();
    const inputsToCheck = ["aFTScored", "bFTScored", "ftMarket", "p1Market", "teamAMarket", "teamBMarket"];
     
    inputsToCheck.forEach((id) => {
      const el = document.getElementById(id);
      const val = el ? el.value.trim() : "";
       
      if (val && /[^0-9,.\s-]/.test(val)) {
         
        log(
          "ERROR",
          "UI INPUT",
          "Invalid characters detected in " + id + ': "' + val + '". Math engine will crash.',
        );
        totalSuspects++;
      }
    });
     
    const active =
      typeof g_trackerState !== "undefined" && Array.isArray(g_trackerState.activePicks)
        ? g_trackerState.activePicks
        : [];
     
    const memCount =
      typeof g_engineLineMemory !== "undefined" ? Object.keys(g_engineLineMemory || {}).length : 0;
     
    if (memCount > 450) {
      log("ERROR", "STORAGE", "Line memory nearing maximum capacity (500). Pruning imminent.");
      totalSuspects++;
    }
     
    if (active.length > 490) {
      log("ERROR", "STORAGE", "Active picks array is critically full (Limit: 500).");
      totalSuspects++;
    }
     
     
    const league =
      document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value;
    const tA = document.getElementById("teamAName") && document.getElementById("teamAName").value;
    const tB = document.getElementById("teamBName") && document.getElementById("teamBName").value;
     
    const isHockeyLeague = !!(window.isIceHockeyLeague && window.isIceHockeyLeague(league));
     
    if (isHockeyLeague && tA && tB) {
       
      try {
        await fetchMatchData();
      } catch (e) {
        log("ERROR", "NETWORK", "Live sweep failed: " + e.message);
        totalSuspects++;
      }
    }
     
    const verdictMsg =
      totalSuspects === 0
        ? "Raid complete.\nNo suspects found in this diagnostic sweep."
        : "Raid complete.\nCaught " + totalSuspects + " Thieves and locked them behind the bars.";
     
    const verdictEntry = {
      ts: ihFmt12Time(new Date(), true),
      level: totalSuspects === 0 ? "VERDICT" : "ERROR",
      section: "POLICE RAID",
      msg: verdictMsg,
      data: null,
    };
    _log.unshift(verdictEntry);
    if (_log.length > LOG_LIMIT) _log = _log.slice(0, LOG_LIMIT);
    if (_isOpen) _render();
     
    setTimeout(() => {
      const idx = _log.indexOf(verdictEntry);
       
      if (idx !== -1) {
        _log.splice(idx, 1);
        if (_isOpen) _render();
      }
    }, 7000);
  }
   
