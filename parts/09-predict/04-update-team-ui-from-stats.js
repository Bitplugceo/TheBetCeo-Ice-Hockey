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
      h2h: { rows: met.map((r) => ({ t: r.ts * 1000, home: null, opp: names[0] + " v " + names[1], my: r.aFT, their: r.bFT, extra: r.overtime === true })), notes: met.length ? [] : ["Fewer than two meetings are known, so the last five games decide alone."] } } };
    ihShowGames();
  } catch (e) { try { engineDebug("ihNoteGames failed", { error: e && e.message || String(e) }); } catch (_e) {} }
}
function updateTeamUIFromStats(side, stats) {
  if (!stats) return;
  const prefix = side === "A" ? "a" : "b";
  const display5S = stats.scoredList.slice(0, 5);
  const display5A = stats.allowedList.slice(0, 5);
   
  const _rawList = function (k) { return Array.isArray(stats[k]) ? stats[k] : []; };
  const box5S = _rawList("scoredList").slice(0, 5);
  const box5A = _rawList("allowedList").slice(0, 5);
   
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  setVal(prefix + "FTScored", box5S.join(","));
  setVal(prefix + "FTAllowed", box5A.join(","));
   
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
      el.value = Array.isArray(arr) && arr.length ? arr.slice(0, 5).join(",") : "";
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
   
