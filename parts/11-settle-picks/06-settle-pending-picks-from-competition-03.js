/* PART of index.html. */
      trackerDebug("live-board settled pick", {
        eventId: pick.eventId,
        market: pick.marketKey,
        result: settled,
        actual: pick.actualScore,
        source: completed ? "final" : "period",
      });
    }
  });
   
  if (changed) {
    g_trackerState.updatedAt = new Date().toISOString();
    try { rebuildTrackerStats(); } catch (_e) { if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _e); }
     
    try {
      if (typeof forceTrackerSaveNow === "function") queueSettleSave(changedPicks);  
    } catch (_s) { if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _s); }
  }
  return changed;
}

 
 

 
const IH_SETTLE_POSTPONE_VOID_MS = 48 * 60 * 60 * 1000;
 
 
function ihSettleNum(v) {
  if (v === null || v === undefined || v === "") return NaN;
  const raw = typeof v === "object" ? (v.value ?? v.displayValue) : v;
  if (!ihStrictFinite(raw)) return NaN;
  const n = Number(raw);
  return Number.isInteger(n) ? n : NaN;
}

 
 
function ihSettleScoresFromCompetition(pick, competition, allowPartialSettlement = false) {
  const comps = (competition && competition.competitors) || [];
  const [home, away] = ihTwoSides(comps);
  if (!home || !away || home === away) return null;
  const ftH = ihSettleNum(home.score), ftA = ihSettleNum(away.score);
  const _eligibility = getLeagueMarketEligibility(pick && pick.league || "", pick && pick.marketKey || "");
  if (!_eligibility.playable) return null;
  const final = ihIsCompetitionFinalStatus(competition);
  return { ftH, ftA, final };
}

 
 
function ihPeriodMarketKey(k) {
  const key = String(k || "").trim().toLowerCase();
  return key === "p1" || /^q[1-3]$/.test(key);
}

function ihPeriodTotalsFromLinescores(lsHome, lsAway, getVal) {
  const totals = [];
  for (let i = 0; i < 3; i++) {
    const h = getVal(lsHome[i]), a = getVal(lsAway[i]);
    if (!Number.isFinite(h) || !Number.isFinite(a) || h < 0 || a < 0) return null;
    totals.push(h + a);
  }
  const oh = getVal(lsHome[3]), oa = getVal(lsAway[3]);
  totals.push(Number.isFinite(oh) && Number.isFinite(oa) ? oh + oa : 0);
  return totals;
}
