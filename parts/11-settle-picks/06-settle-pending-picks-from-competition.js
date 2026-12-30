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

 
 

function ihCompetitionMatchesTrackedPick(pick, competition) {
  if (!pick || !competition) return false;
   
  const compLeague = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(competition.league || competition.leagueKey || competition._league || "") : String(competition.league || competition.leagueKey || competition._league || "").toLowerCase().trim());
  if (compLeague && (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league || "") : String(pick.league || "").toLowerCase().trim()) && compLeague !== (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league) : String(pick.league).toLowerCase().trim())) return false;
  const comps = Array.isArray(competition.competitors) ? competition.competitors : [];
  if (comps.length < 2) return true;  
  const [home, away] = ihTwoSides(comps);
  if (!home || !away || home === away) return false;
  const ids = [String(pick.homeId || pick.teamAId || ""), String(pick.awayId || pick.teamBId || "")].filter(Boolean);
   
  if (ids.length) {
    const feedIds = [home.id, away.id, home.team && home.team.id, away.team && away.team.id].map((v) => String(v ?? "")).filter(Boolean);  
    if (ids.every((id) => feedIds.includes(id)) && new Set(ids).size === ids.length) return true;
  }
  if (typeof ihScNameMatch !== "function") return false;
  const aNames = [pick.homeTeam, pick.teamAName, pick.teamA].filter(Boolean);
  const bNames = [pick.awayTeam, pick.teamBName, pick.teamB].filter(Boolean);
  const matches = (names, comp) => names.some((name) => ihScNameMatch(name, comp));
  const aHome = matches(aNames, home), aAway = matches(aNames, away);
  const bHome = matches(bNames, home), bAway = matches(bNames, away);
  return (aHome && bAway) || (aAway && bHome);
}
 
function settlePendingPicksFromCompetition(eventId, competition, gameFinal) {
  if (!eventId || !competition) return false;
   
  const explicitFinal = !!gameFinal && !ihCompetitionNotPlayed(competition.status);
  const settlementCompetition = explicitFinal && !ihIsCompetitionFinalStatus(competition)
    ? Object.assign({}, competition, { completed: true })
    : competition;
   
  competition = settlementCompetition;
  const eid = String(eventId);
  const active = Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks : [];
   
  const reopened = ihIsCompetitionFinalStatus(competition) ? [] : active.filter((p) => p && String(p.eventId || "") === eid && ihEarlyWrong(p, competition));
  const pending = active.filter(
    (p) =>
      p &&
      String(p.eventId || "") === eid &&
      String(p.resultStatus || "pending").toLowerCase() === "pending" &&
      ihCompetitionMatchesTrackedPick(p, competition),
  );
  const early = ihIsCompetitionFinalStatus(competition) ? active.concat(Array.isArray(g_trackerState?.archivedPicks) ? g_trackerState.archivedPicks : []).filter(p => (ihEarlySettled(p) || ihFinalSettled(p) && ihCompetitionMatchesTrackedPick(p, competition)) && String(p.eventId) === eid) : [];
  if (!pending.length && !early.length && !reopened.length) return false;
  let changed = reopened.length > 0;
  const changedPicks = reopened.slice();
  early.forEach((p) => { if (ihCheckWithFinal(p, competition)) { changed = true; changedPicks.push(p); } });
  const statusName = String(competition?.status?.type?.name || "");
  const period = Number(competition?.status?.period || 0);
   
  const _liveMetaHalf = typeof isCompetitionLive === "function"
    ? isCompetitionLive(competition && competition.status)
    : { half: false };
   
  const isHalf = !!_liveMetaHalf.half ||
    /INTERMISSION|END[ _]PERIOD|PAUSE/.test(String(statusName).toUpperCase()) ||
    /INTERMISSION|PAUSE/.test(String(competition?.status?.type?.description || "").toUpperCase());
   
  const completed = !ihCompetitionNotPlayed(competition?.status) && !!(gameFinal || ihIsCompetitionFinalStatus(competition));
   
  pending.forEach((pick) => {
    const mk = String(pick.marketKey || "").toLowerCase();
     
    const periodDone =
      completed ||
      (typeof isPickPeriodComplete === "function" &&
         
        isPickPeriodComplete(
          pick.marketKey,
          period,
          isHalf,
          completed,
          getLeagueRegulationPeriods(pick.league || ""),
          competition?.status?.displayClock,
          [statusName, competition?.status?.type?.description, competition?.status?.type?.shortDetail].filter(Boolean).join(" "),
        ));
    const _explicitVoid = ihSettleExplicitVoid(pick, competition);
    if (!_explicitVoid && !completed && !(isPeriodAutoSettleMarket(mk) && periodDone && ihEarlySure(eid, mk, competition))) {
      if (!ihSettleDecided(pick, competition)) return;
      changed = true;
      changedPicks.push(pick);
      trackerDebug("live-board settled pick", { eventId: pick.eventId, market: pick.marketKey, result: pick.resultStatus, actual: pick.soFar || pick.actualScore, source: "decided" });
      return;
    }
    const settled = settleTrackedPickFromCompetition(pick, competition, !completed);
     
    if (applyAutoSettleStatus(pick, settled, completed ? "api_scoreboard" : "api_period_live")) {
      changed = true;
      changedPicks.push(pick);
       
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
