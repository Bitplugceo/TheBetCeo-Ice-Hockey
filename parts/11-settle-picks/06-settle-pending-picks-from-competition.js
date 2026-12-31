/* PART of index.html. */
/* Design: Games of the last week with an early result are asked for once more when they must be over. */
function ihEarlyToCheck(picks, now) {
  const out = [], games = new Set();
  (picks || []).filter(ihEarlySettled).map((p) => ({ p, t: safeParseDate(p.eventDate) })).filter((x) => x.t && now - x.t > 3 * 3600000 && now - x.t < 7 * 86400000).sort((a, b) => b.t - a.t).forEach(({ p }) => {
    const id = String(p.eventId), asked = g_ihFinalAsked.get(id) || { n: 0, at: 0 };
    if (!isTrackerSupportedLeague(p.league)) return;
    if (!games.has(id)) {
      if (games.size >= 12 || asked.n >= 4 || now - asked.at < 30 * 60000) return;
      games.add(id);
    }
    out.push(p);
  });
  games.forEach((id) => g_ihFinalAsked.set(id, { n: (g_ihFinalAsked.get(id) || { n: 0 }).n + 1, at: now }));
  return out;
}
function isPickPeriodComplete(marketName, currentPeriod, isHalfTime, isGameFinal, regulationPeriods, periodClock, statusText) {
  const key = String(marketName || "").toLowerCase();
  if (Number(regulationPeriods) !== 3) return false;
  const match = /^p([1-3])$/.exec(key) || /^q([1-3])$/.exec(key);
  if (!match) return false;
  const targetPeriod = Number(match[1]);
  if (isGameFinal) return true;
  const current = Number(currentPeriod || 0);
  /* Design: this clock counts up, so 00:00 is the face-off and never the end of a period. */
  const status = String(statusText || "").toUpperCase();
  const ended = /END[_ ]?PERIOD|END OF (?:THE )?(?:FIRST|1ST|SECOND|2ND|THIRD|3RD) PERIOD|INTERMISSION/.test(status);
  return current > targetPeriod || (current === targetPeriod && ended);
}

function ihIsCommitSafeSettlementStatus(status) {
  return ["win", "loss", "push", "no_play_settled"].includes(String(status || "").toLowerCase());
}
 
function applyAutoSettleStatus(pick, settled, source) {
   
  if (!pick || !ihIsCommitSafeSettlementStatus(settled)) {
     
    if (pick && settled && String(settled).toLowerCase() !== "pending") {
      try { trackerDebug("auto settlement rejected non-terminal status", { eventId: pick.eventId, market: pick.marketKey, result: String(settled) }); } catch (_e) {}
    }
    return false;
  }
  settled = String(settled).toLowerCase();
   
  if (String(pick.resultStatus || "pending").toLowerCase() === settled)
    return false;
  pick.resultStatus = settled;
  pick.settledAt = new Date().toISOString();
  pick.settlementSource = source || "api";
  pick.settledVersion = typeof ENGINE_MODEL_VERSION !== "undefined" ? ENGINE_MODEL_VERSION : pick.settledVersion;
  pick.updatedAt = pick.settledAt;
   
   
   
  if (!eventStillHasPendingPicks(pick.eventId, pick)) {
    try { g_liveGameStatus.delete(pick.eventId); } catch (_e) {}
  }
  return true;
}
 
let g_settleSaveTimer = null;
 
let g_settleSavePicks = [];
 
function queueSettleSave(picks) {
  g_settleSavePicks.push(...(picks || []));
  if (g_settleSaveTimer) return;
   
  g_settleSaveTimer = setTimeout(() => {
    g_settleSaveTimer = null;
    const batch = g_settleSavePicks;
    g_settleSavePicks = [];
     
    Promise.resolve(forceTrackerSaveNow(batch)).catch(function (err) {
      trackerDebug("live-board settle save failed", { error: String((err && err.message) || err) });
    });
  }, 0);
}

 
 

