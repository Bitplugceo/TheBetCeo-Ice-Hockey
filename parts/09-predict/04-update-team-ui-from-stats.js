/* PART of index.html. */



 
 
 
 
/* the games behind the numbers of the chosen match: for the small list, for the rest days (every competition counts) and to see later whether a team has played since */
function ihShowGames() { try { GamesUsed.show(document.getElementById("h2hSection"), window.__ihGamesUsed && window.__ihGamesUsed.x || null); if (window.ihUpdateSampleCountLabels) window.ihUpdateSampleCountLabels(); /* the boxes were counted before the seasons were known */ } catch (_e) {} }
function ihNoteGames(ids, names, meta, startIso, stats, events) {
  try {
    const start = Date.parse(String(startIso || "")) || null, next = [], marks = {}, told = (g) => GamesUsed.day(g.t) + " v " + (g.opp || "unknown");
    const sides = ["A", "B"].map((side, i) => {
      const id = String(ids[i]), S = stats[i], used = new Set((S.overallGameRows || []).map((r) => String(r.eventId))), who = new Map(), list = [];
      (events[i] || []).forEach((e) => {
        if (!hockeyIsEvent(e) || !e.homeTeam || !e.awayTeam || (String(e.homeTeam.id) !== id && String(e.awayTeam.id) !== id)) return;
        const o = String(e.homeTeam.id) === id ? e.awayTeam : e.homeTeam, st = String(e.status && e.status.type || "").toLowerCase(), season = String(e.seasonId || e._seasonid || "");
        who.set(String(o.id), String(o.name || o.shortName || "")); if (/postpon|cancel|abandon|walkover|interrupt/.test(st) || !(Number(e.startTimestamp) > 0)) return;
        list.push({ id: String(e.id), t: Number(e.startTimestamp) * 1000, done: /^(finished|afterextratime|aftershootout|afterpenalties|afterovertime)$/.test(st) || !!(e.status && e.status.finished === true), opp: String(o.name || o.shortName || ""), other: String(hockeyEventTournamentId(e) || "") !== String(meta && meta.id || "") && !(season && season === String(meta && meta.seasonId || "")) });
      });
      const row = (r) => ({ t: Date.parse(r.date), home: r.isHome === true, opp: who.get(String(r.opponentId)) || "", my: r.myFT, their: r.oppFT, extra: r.overtime === true }), rows = (S.overallGameRows || []).map(row), venue = ((S.venueGameRows || {})[i ? "away" : "home"] || []).map(row), oldest = rows.length ? rows[rows.length - 1].t : Infinity, rest = GamesUsed.rest(list, start, /^(?:nhl|ahl|ncaa|echl)/.test(String(meta && meta.key || meta && meta.league || (document.getElementById("league") || {}).value || "").toLowerCase()) ? "America/New_York" : "");
      marks[side.toLowerCase()] = { all: GamesUsed.season(rows, start), venue: GamesUsed.season(venue, start) };
      /* LOCKED NOTE #15: chosen by the owner, see LOCKED-NOTES.md. */
      if (start && AppState.context.data[side]) AppState.context.data[side].restDays = rest;
      list.forEach((g) => { if (!g.done && !g.other && g.t > Date.now() - 6 * 36e5 && (!start || g.t < start - 36e5)) next.push({ t: g.t }); });
      const notes = list.filter((g) => g.done && !g.other && !used.has(g.id) && g.t > oldest && (!start || g.t < start)).map((g) => "Not in the list: " + told(g) + ", its score after regulation time is not known.");
      list.filter((g) => g.done && g.other && g.t > (start || Date.now()) - 21 * 864e5 && (!start || g.t < start)).slice(0, 5).forEach((g) => notes.push("Other competition, only for the rest days: " + told(g) + "."));
      return { name: names[i], rest: rest, rows: rows, notes: notes };
    });
    const met = window.__h2hEntryCache || [];
    window.__ihGamesUsed = { start: start, next: next, x: { about: "Only games of this league count, also over the end of a season. Scores are after regulation time: overtime and shootout are left out.", marks: marks, sides: sides,
      h2h: { rows: met.map((r) => ({ t: r.ts * 1000, home: null, opp: names[0] + " v " + names[1], my: r.aFT, their: r.bFT, extra: r.overtime === true })), notes: met.length ? [] : ["Fewer than two meetings are known, so the last ten games decide alone."] } } };
    ihShowGames();
  } catch (e) { try { engineDebug("ihNoteGames failed", { error: e && e.message || String(e) }); } catch (_e) {} }
}
function updateTeamUIFromStats(side, stats) {
  if (!stats) return;
  const prefix = side === "A" ? "a" : "b";
  const display10S = stats.scoredList.slice(0, 10);
  const display10A = stats.allowedList.slice(0, 10);
   
  const _rawList = function (k) { return Array.isArray(stats[k]) ? stats[k] : []; };
  const box10S = _rawList("scoredList").slice(0, 10);
  const box10A = _rawList("allowedList").slice(0, 10);
   
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  setVal(prefix + "FTScored", box10S.join(","));
  setVal(prefix + "FTAllowed", box10A.join(","));
   
  const role = typeof getFixtureSideRole === "function" ? getFixtureSideRole(side) : "";
   
  (function fillVenueBoxesByRole() {
    const elSH = document.getElementById(prefix + "FTScoredHome");
    const elAH = document.getElementById(prefix + "FTAllowedHome");
    const elSA = document.getElementById(prefix + "FTScoredAway");
    const elAA = document.getElementById(prefix + "FTAllowedAway");
    const sec = document.getElementById(side === "A" ? "aVenueSplitSection" : "bVenueSplitSection");
     
    function show(el, on) {
      if (el && el.parentElement) el.parentElement.style.display = on ? "block" : "none";
    }
     
    function setBox(el, arr) {
      if (!el) return;
      el.value = Array.isArray(arr) && arr.length ? arr.slice(0, 10).join(",") : "";
    }
     
    if (role === "away") {
      if (sec) sec.style.display = "block";
      show(elSH, false); show(elAH, false); show(elSA, true); show(elAA, true);
      setBox(elSH, []); setBox(elAH, []);
      setBox(elSA, _rawList("awayScoredList"));
      setBox(elAA, _rawList("awayAllowedList"));
    }   else if (role === "home") {
      if (sec) sec.style.display = "block";
      show(elSH, true); show(elAH, true); show(elSA, false); show(elAA, false);
      setBox(elSA, []); setBox(elAA, []);
      setBox(elSH, _rawList("homeScoredList"));
      setBox(elAH, _rawList("homeAllowedList"));
    }
  })();
   
  if (typeof fillVenueMarketInputs === "function") {
     
    const _venueStatsForUi = {
      scored: role === "away" ? _rawList("awayScoredList") : _rawList("homeScoredList"),
      allowed: role === "away" ? _rawList("awayAllowedList") : _rawList("homeAllowedList"),
      periodScored: role === "away" ? stats.periodAwayScored : stats.periodHomeScored,
      periodAllowed: role === "away" ? stats.periodAwayAllowed : stats.periodHomeAllowed,
    };
    fillVenueMarketInputs(prefix, _venueStatsForUi, role);
  }
   
  for (let n = 1; n <= 4; n++) {
    const _ps = stats.periodScored && stats.periodScored[n], _pa = stats.periodAllowed && stats.periodAllowed[n];
    setVal(prefix + "Q" + n + "Scored", Array.isArray(_ps) && _ps.length >= 2 ? _ps.slice(0, 10).join(",") : "");
    setVal(prefix + "Q" + n + "Allowed", Array.isArray(_pa) && _pa.length >= 2 ? _pa.slice(0, 10).join(",") : "");
  }
  if (!AppState.context.data[side]) AppState.context.data[side] = {};
  if (!AppState.context.data[side].overall) AppState.context.data[side].overall = {};
  const _marketSourceMap = AppState.context.data[side].dataSourceByMarket || {};
   
  _marketSourceMap.ft = String(g_fetchMeta?.[side]?.ft?.source || "sportradar_gismo").toLowerCase();
  AppState.context.data[side].dataSourceByMarket = _marketSourceMap;
  AppState.context.data[side].dataSource = _marketSourceMap.ft || "sportradar_gismo";
  AppState.context.data[side].inputIntegrity = stats.inputIntegrity || null;
  AppState.context.data[side].overall.eventIds10 = (stats.eventIds || []).slice(0, 10);
  AppState.context.data[side].overall.gameRows10 = (stats.overallGameRows || []).slice(0, 10);
  AppState.context.data[side].venue = {};
   
  AppState.context.data[side].overall.ftScored10 = stats.scoredList;
  AppState.context.data[side].overall.ftAllowed10 = stats.allowedList;
  AppState.context.data[side].overall.scored10 = stats.scoredList;
  AppState.context.data[side].overall.allowed10 = stats.allowedList;
  AppState.context.data[side].overall.scored = display10S;
  AppState.context.data[side].overall.allowed = display10A;
  AppState.context.data[side].lastGameDate = stats.lastGameDate || "";
  AppState.context.data[side].restDays = null; AppState.context.data[side].overall.ftScoredDates10 = []; AppState.context.data[side].overall.ftAllowedDates10 = []; /* nothing of an earlier load stays */
   
  if (stats.lastGameDate) {
    const _lastMs = Date.parse(stats.lastGameDate);
     
    if (ihStrictFinite(_lastMs)) {
      let _refMs = NaN;
       
      try {
        const _fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
        const _ed = _fm && (_fm.eventDate || _fm.date || _fm.predictionDate);
        const _parsedEd = _ed ? Date.parse(_ed) : NaN;
        if (ihStrictFinite(_parsedEd)) _refMs = _parsedEd;
      } catch (_eRest) {}
       
      if (!ihStrictFinite(_refMs)) {
        AppState.context.data[side].restDays = null;
      }   else {
        const _rawDays = Math.max(0, Math.round((_refMs - _lastMs) / 86400000) - 1);
        AppState.context.data[side].restDays = _rawDays <= 14 ? _rawDays : null;
      }
    }
  }
  const _role = getFixtureSideRole(side);
  const _venueScored = _role === "away" ? stats.awayScoredList : stats.homeScoredList;
  const _venueAllowed = _role === "away" ? stats.awayAllowedList : stats.homeAllowedList;
   
  if (_venueScored && _venueScored.length) {
     
    const _venueDates = _role === "away"
      ? { scored: stats.awayScoredDates || [], allowed: stats.awayAllowedDates || [] }
      : { scored: stats.homeScoredDates || [], allowed: stats.homeAllowedDates || [] };
    AppState.context.data[side].venue.ftScored10 = _venueScored;
    AppState.context.data[side].venue.ftAllowed10 = _venueAllowed;
    AppState.context.data[side].venue.ftScoredDates10 = _venueDates.scored.slice(0, 10);
    AppState.context.data[side].venue.ftAllowedDates10 = _venueDates.allowed.slice(0, 10);
     
    AppState.context.data[side].venue.dateAlignment =
      _venueDates.scored.length === _venueScored.length && _venueDates.allowed.length === _venueAllowed.length;
  }
   
  AppState.context.data[side].venue.eventIds10 = ((stats.venueGameRows?.[role === "away" ? "away" : "home"]) || []).map(r => r.eventId).slice(0, 10);
   
  if (Array.isArray(stats.ftScoredDates) && stats.ftScoredDates.length) {
    AppState.context.data[side].overall.ftScoredDates10 = stats.ftScoredDates.slice(0, 10);
    AppState.context.data[side].overall.ftAllowedDates10 = (Array.isArray(stats.ftAllowedDates) && stats.ftAllowedDates.length ? stats.ftAllowedDates : stats.ftScoredDates).slice(0, 10);  
    if (typeof stashSeriesDates === "function") stashSeriesDates(side, "ft", stats.ftScoredDates, "scored");
  }
  const tagEl = document.getElementById(prefix + "AutoTag");
   
  if (tagEl) {
    tagEl.style.display = display10S.length >= 2 ? "inline" : "none";
  }
  setTeamInputIntegrityTag(side, stats);
}

 
 
const WORKER_BASE_URL = String(WORKER_URL || "").replace(/\/+$/, "");

 
 

 
 

 
 
const IH_CONFIG = {
  limits: { activePicks: 500, archivePruneDays: 3650 },
  timeouts: { fetch: 15000 },
  version: "Path-A-v1",
};
 

 

 
 
 

 
 
 

 
 

 

 
 

 

 
 
 
