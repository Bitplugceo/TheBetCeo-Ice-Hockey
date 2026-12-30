/* PART of index.html. */
 
function ihLivePeriodRowLabel(periodIndex, regulationPeriods) {
  const i = Number(periodIndex), regP = Number(regulationPeriods);
  if (!Number.isInteger(i) || i < 0 || !Number.isInteger(regP) || regP < 1) return "";
  if (i < regP) return `P${i + 1}`;
  return ihLiveOvertimeLabel(i - regP + 1);
}
 
function ihLivePeriodTag(info) {
   
  const liveInfo = ihLiveNormalizeInfo(info);
  const regP = getLeagueRegulationPeriods((liveInfo && liveInfo.league) || "");
  if (regP !== 3) return liveInfo && liveInfo.clock === "INT" ? "INT" : "LIVE";
  const p = ihLiveEffectivePeriod(liveInfo);
  if (liveInfo && liveInfo.clock === "INT") return "INT";
  if (p <= 0) return "LIVE";
   
  if (p > regP) return ihLiveOvertimeLabel(p - regP);
  return "P" + p;
}

 
 
 
function ihLiveClockText(info) {
  if (!info) return "LIVE";
  const tag = ihLivePeriodTag(info);
  if (tag === "HT" || tag === "LIVE") return tag;
  const regP = getLeagueRegulationPeriods(info.league || "");
  if (regP !== 3) return tag;
  const p = ihLiveEffectivePeriod(info);
  const clk = String(info.clock || "").trim();
   
  let secs = clk ? parseClockToSeconds(clk) : null;
   
  if (secs === 0) {
    if (regP >= 4 && p === regP / 2) return "HT";
    if (p < regP) return "End " + tag;
    return tag + " 0:00";
  }
  return clk && secs !== null ? tag + " " + (clk.includes(":") ? clk : secondsToClock(secs)) : tag;
}
 
function _tickLiveClocks() {
  if (document.hidden) return;
   
  if (g_liveGameStatus.size === 0) {
    stopLiveClockTicker();
    return;
  }
  const expiredEventIds = [];
   
  document.querySelectorAll("[data-live-clk]").forEach((el) => {
    const eid = el.dataset.liveClk;
    const info = g_liveGameStatus.get(eid);
    if (!info) return;
     
     
    const txt = " " + ihLiveClockText(ihLiveNormalizeInfo({ ...info, eventId: eid }));
    if (el.textContent !== txt) el.textContent = txt;
     
    const regP = getLeagueRegulationPeriods(info.league || "");
    const secs = parseClockToSeconds(info.clock);
     
    if (regP === 3 && Number(info.period || 0) >= regP && secs === 0 && !info._expiredAt) {
      info._expiredAt = Date.now();
      expiredEventIds.push(eid);
    }
  });
   
  if (expiredEventIds.length && !g_refreshTrackedPicksInFlight) {
    setTimeout(() => refreshTrackerInBackground(true), 2000);
  }
}
 
function startLiveClockTicker() {
  stopLiveClockTicker();
  if (g_liveGameStatus.size === 0) return;
  _liveTickTimer = setInterval(_tickLiveClocks, 1000);
}
 
function stopLiveClockTicker() {
   
  if (_liveTickTimer) {
    clearInterval(_liveTickTimer);
    _liveTickTimer = null;
  }
}

 
 
function isCompetitionLive(status) {
  const t = (status && status.type) || status || {};
  const state = String(t.state || "").toLowerCase();
  const name = String(t.name || "").toUpperCase();
  const desc = String(t.description || t.detail || t.shortDetail || "").toUpperCase();
  const blob = name + " " + desc;
   
  if (t.completed === true || state === "post" || name === "STATUS_FINAL" || state !== "in" && ihFinalWord(desc)) return { live: false, half: false };
  if (state === "pre" || name === "STATUS_SCHEDULED") return { live: false, half: false };
   
  const half = /INTERMISSION|END[ _]PERIOD|\bPAUSE\b/.test(blob);
   
  const breakish =
    half ||
    blob.includes("END_PERIOD") ||
    blob.includes("END OF") ||
    blob.includes("END PERIOD") ||
    blob.includes("INTERMISSION") ||
    blob.includes("TIMEOUT") ||
    blob.includes("BREAK");
   
  const live =
    state === "in" ||
    blob.includes("PROGRESS") ||
    blob.includes("IN-PROGRESS") ||
    breakish;
  return { live: !!live, half: !!half };
}

 
 
/* Design: The live clock follows only games that are on now, and only while Tracked Picks is open. */
function pendingTrackedEventIdsByLeague() {
  const byLeague = new Map(), now = Date.now();
  const active = Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks : [];
   
  active.forEach((p) => {
    if (!p?.eventId) return;
    /* a pick settled while the game runs is followed until the final */
    if (String(p.resultStatus || "pending").toLowerCase() !== "pending" && !ihEarlySettled(p)) return;
    const ts = safeParseDate(p.eventDate);
    if (!ts || now < ts - 5 * 60000 || now > ts + 5 * 3600000) return;
    const lg = p.league || "";
    if (!byLeague.has(lg)) byLeague.set(lg, new Set());
    byLeague.get(lg).add(String(p.eventId));
  });
  return byLeague;
}



function ihLivePollDelayMs() {
   
  try {
    if (g_liveGameStatus && g_liveGameStatus.size > 0) return 60000;
    const now = Date.now();
    const active = Array.isArray(g_trackerState && g_trackerState.activePicks) ? g_trackerState.activePicks : [];
    let earliest = Infinity, anyPending = false;
     
    for (const p of active) {
      if (!p || !p.eventId) continue;
      if (String(p.resultStatus || "pending").toLowerCase() !== "pending") continue;
      anyPending = true;
      const ts = safeParseDate(p.eventDate);
      if (!ts || now > ts + 5 * 3600000) continue;
      if (ts < earliest) earliest = ts;
    }
    if (!anyPending) return 300000;
    const untilWindow = earliest - 15 * 60000 - now;
    if (untilWindow <= 0) return 60000;
    return Math.min(300000, Math.max(60000, untilWindow));
  } catch (_e) { return 60000; }
}
 
function scheduleLiveClockPoll(delayMs) {
  clearTimeout(_liveClockPollTimer);
  _liveClockPollTimer = null;
  const explicit = Number.isFinite(delayMs);
  if (!explicit && typeof document !== "undefined" && document.hidden) return;  
  const wait = explicit ? Math.max(0, delayMs) : window.Decided.wait(ihLivePollDelayMs());
   
  _liveClockPollTimer = setTimeout(async () => {
    _liveClockPollTimer = null;
    if (typeof document !== "undefined" && (document.hidden || !document.getElementById("trackerModal")?.classList.contains("open"))) return;
    await pollLiveGameClocks();
    if (!_liveClockPollTimer) scheduleLiveClockPoll();
  }, wait);
}
 
let _liveClockPollInFlight = false;
 
let _liveClockPollAbort = null;
 
let _liveClockPollPromise = null;
 
 
function pollLiveGameClocks() {
  if (_liveClockPollPromise) return _liveClockPollPromise;
   
  const mine = _liveClockPollPromise = _pollLiveGameClocksImpl().finally(() => {
    if (_liveClockPollPromise === mine) _liveClockPollPromise = null;
  });
  return mine;
}
/* Design: the raid never waits for a check of the live games that was already running (it may hang or be old): that one is put aside and a new one starts */
function freshLiveGameClocks() { _liveClockPollPromise = null; _liveClockPollInFlight = false; return pollLiveGameClocks(); }
 
async function _pollLiveGameClocksImpl() {
  if (_liveClockPollInFlight) return;
  _liveClockPollInFlight = true;
   
  if (_liveClockPollAbort) {
    try { _liveClockPollAbort.abort(); } catch (_eAbort) {}
  }
  const mine = _liveClockPollAbort = (typeof AbortController !== "undefined") ? new AbortController() : { signal: {} }, aside = () => !!mine.signal.aborted; /* put aside: it writes nothing any more */
   
  try {
  const byLeague = pendingTrackedEventIdsByLeague();
   
  if (!byLeague.size) {
     
    if (g_liveGameStatus.size) {
      g_liveGameStatus.clear();
      renderTrackedPicks();
    }
    return;
  }
  let didChange = false;
   
  await Promise.all([...byLeague].map(async ([league, eventIds]) => {
     
    if (!(window.isIceHockeyLeague && window.isIceHockeyLeague(league))) return;
     
    try {
      const _pool = ihRdLimiter(IH_RD_FETCH_POOL), events = (await Promise.all(Array.from(eventIds).map((id) => _pool(() => ihLiveFetchHockeyEvents([id]))))).flat();
      if (!events.length || aside()) return;
      events.forEach((ev) => {
        const eid = String(ev.id || "");
        if (!eventIds.has(eid)) return;
        try {
        const comp = ev?.competitions?.[0];
        if (!comp) return;
         
const completed = ihIsCompetitionFinalStatus(comp);
         
        if (completed) {
          g_liveGameStatus.delete(eid);
          didChange = true;
           
          if (typeof settlePendingPicksFromCompetition === "function") {
            const _fin = settlePendingPicksFromCompetition(eid, comp, true);
            if (_fin) didChange = true;
          }
          return;
        }
        const state = String(comp?.status?.type?.state || "");
        const statusName = String(comp?.status?.type?.name || "");
        const clock = String(comp?.status?.displayClock || "");
        const period = Number(comp?.status?.period || 0);
        const _liveMeta = isCompetitionLive(comp && comp.status);
        ihLiveRemember(eid, comp);  
        const isHalf = !!_liveMeta.half || /END_PERIOD/.test(statusName);
        const isLive = !!_liveMeta.live;
         
        if (isLive) {
          const existing = g_liveGameStatus.get(eid);
          const newClock = isHalf ? "INT" : clock;
           
          if (existing?._expiredAt && existing.period === period && existing.clock === newClock && Date.now() - existing._expiredAt > 5 * 60 * 1000) {
            g_liveGameStatus.delete(eid);
            didChange = true;
            return;
          }
          const _pCompetitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
const _pHome = _pCompetitors.find((c) => c.homeAway === "home");
          const _pAway = _pCompetitors.find((c) => c.homeAway === "away");
          const _pHomeScore = _pHome ? parseFloat(_pHome.score) || 0 : null;
          const _pAwayScore = _pAway ? parseFloat(_pAway.score) || 0 : null;
           
          if (!existing || existing.period !== period || existing.clock !== newClock) {
             
            g_liveGameStatus.set(eid, {
              period,
              clock: newClock,
              statusName,
              league,
              capturedAt: Date.now(),
              clockFrozen: false,
              homeScore: _pHomeScore,
              awayScore: _pAwayScore,
              _expiredAt: null,
            });
            didChange = true;
             
          }   else if (existing && !existing._expiredAt && newClock !== "INT") {
             
            if (!existing.clockFrozen) {
              existing.clockFrozen = true;
              didChange = true;
            }
             
            if (
              _pHomeScore !== null &&
              (existing.homeScore !== _pHomeScore || existing.awayScore !== _pAwayScore)
            ) {
              existing.homeScore = _pHomeScore;
              existing.awayScore = _pAwayScore;
              didChange = true;
            }
             
          }
          /* Design: every look at a running game may settle, also when nothing changed since the last one: in the break the score stands still, and the second look is the one that counts */
          if ((isHalf || Number(period || 0) >= 1) && settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
        } else if (state === "pre") {
g_liveGameStatus.delete(eid);
didChange = true;
}
} catch (one) { engineDebug("live game skipped", { event: String(eid), error: one?.message || String(one) }); }
});
    } catch (err) {
      engineDebug("live game status update failed", { error: err?.message || String(err) });
    }
  }));
  if (aside()) return;
  if (didChange) renderTrackedPicks();
  scheduleLiveClockPoll();
  } catch (_pollErr) {
    engineDebug("pollLiveGameClocks failed — rescheduling", { error: _pollErr?.message || String(_pollErr) });
    if (!aside()) scheduleLiveClockPoll();
  } finally {
    if (_liveClockPollAbort === mine) _liveClockPollInFlight = false;
  }
}
