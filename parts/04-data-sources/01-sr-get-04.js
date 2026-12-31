/* PART of index.html. */
function hockeyEventToCompetition(ev) {
  if (!ev || typeof ev !== "object") return null;
  const type = String(ev.status?.type || "").toLowerCase();
  const desc = String(ev.status?.description || "");
  const dl = desc.toLowerCase();
  const finished = type === "finished" || ev.status?.finished === true;
  const live = type === "inprogress";
  const cancelled = type === "canceled" || type === "cancelled";
  const postponed = type === "postponed";
  const state = finished || cancelled ? "post" : live ? "in" : "pre";
  const mk = function (sideKey, teamKey, homeAway) {
    const sc = ev[sideKey] || {};
    const pg = hockeyPeriodGoals(sc);
    const lines = [];
    const _pgLast = pg.p.map(function (v) { return Number.isFinite(v); }).lastIndexOf(true), _pgGap = pg.p.slice(0, _pgLast + 1).some(function (v) { return !Number.isFinite(v); });
    if (!_pgGap) pg.p.forEach(function (v) { if (Number.isFinite(v)) lines.push({ value: v }); });
    if (lines.length === 3 && Number.isFinite(pg.ot)) lines.push({ value: pg.ot });
    const cur = hockeyFinalGoals(sc);
    const t = ev[teamKey] || {};
    return {
      homeAway: homeAway, winner: undefined,
      score: Number.isInteger(cur) ? String(cur) : "",
      linescores: lines,
      team: { id: String(t.id == null ? "" : t.id), displayName: t.name || "", shortDisplayName: t.shortName || t.name || "", name: t.name || "", abbreviation: t.nameCode || "" },
    };
  };
  const home = mk("homeScore", "homeTeam", "home"), away = mk("awayScore", "awayTeam", "away");
  if (finished && home.score !== "" && away.score !== "" && Number.isInteger(Number(home.score)) && Number.isInteger(Number(away.score))) {
    home.winner = Number(home.score) > Number(away.score); away.winner = Number(away.score) > Number(home.score);
  }
  if (finished && ev.winnerSide) { home.winner = ev.winnerSide === "home"; away.winner = ev.winnerSide === "away"; }
  let period = 0;
  if (/1st/.test(dl)) period = 1; else if (/2nd/.test(dl)) period = 2; else if (/3rd/.test(dl)) period = 3; else if (/overtime|extra/.test(dl)) period = 4;
  /* Design: the number of periods in the list says nothing, a feed may send zeros for periods not played yet. Without a period word it is the last period with goals. */
  const intermission = live && /pause|break|intermission/.test(dl);
  if (!period && live) { period = 1; [home, away].forEach((s) => s.linescores.forEach((x, i) => { if (x.value > 0 && i + 1 > period) period = i + 1; })); }
  const shootout = /penalt|shootout/.test(dl);
  const name = cancelled ? "STATUS_CANCELED" : postponed ? "STATUS_POSTPONED" : finished ? (shootout ? "STATUS_FINAL_SO" : /overtime|aot|extra/.test(dl) ? "STATUS_FINAL_OT" : "STATUS_FINAL") : live ? (intermission ? "STATUS_END_PERIOD" : "STATUS_IN_PROGRESS") : "STATUS_SCHEDULED";
  const ts = Number(ev.startTimestamp) || 0;
  return {
    id: String(ev.id == null ? "" : ev.id),
    date: ts ? new Date(ts * 1000).toISOString() : "",
    competitors: [home, away],
    completed: finished,
    status: { period: period, displayClock: (function () {
      const st = Number(ev.time?.currentPeriodStartTimestamp);
      if (!live || intermission || !Number.isFinite(st) || st <= 0) return "";
      const el = Math.max(0, Math.min(period >= 4 ? 5 * 60 : 20 * 60, Math.floor(Date.now() / 1000 - st)));
      return String(Math.floor(el / 60)).padStart(2, "0") + ":" + String(el % 60).padStart(2, "0");
    })(), type: { state: state, completed: finished, name: name, description: desc, detail: desc, shortDetail: desc } },
    _hockeyFeed: true,
    competitionId: ev.tournament?.uniqueTournament?.id ?? null,
    competitionName: ev.tournament?.uniqueTournament?.name || ev.tournament?.name || "",
  };
}

/* a finished game whose own page has the score but no periods (seen in basketball on 27 December 2026 after an overtime): the match card has them. Only the same game with the same score counts */
function srHasPeriods(m) { return ["p1", "p2", "p3"].every(function (k) { const p = m && m.periods && m.periods[k]; return !!p && [p.home, p.away].every(function (v) { return v != null && String(v).trim() !== "" && Number.isFinite(Number(v)); }); }); }
async function srPeriodsFromCard(m, id) {
  const d = await srGet("stats_match_get/" + encodeURIComponent(id), 60000).catch(function () { return null; }), r = m.result || {}, x = d && d.result || {};
  const same = function (k) { return r[k] == null || Number(r[k]) === Number(x[k]); };
  return d && String(d._id) === id && srHasPeriods(d) && x.home != null && x.away != null && same("home") && same("away") ? Object.assign({}, m, { result: Object.assign({}, r, x), periods: d.periods }) : m;
}
/* LOCKED INPUT fetchHockeyCompetitionForEvent: owner order, do not change. */
async function fetchHockeyCompetitionForEvent(eventId) {
  const id = String(eventId == null ? "" : eventId).trim();
  if (!/^\d+$/.test(id)) return null;
  const d = await srGet("match_info/" + encodeURIComponent(id), 10000);
  let m = d && (d.match || d);
  if (!m || String(m._id) !== id) return null;
  try {
    const ended = srHockeyIsEnded(m); if (ended && !srHasPeriods(m)) m = await srPeriodsFromCard(m, id);
    const r = m.result || {};
    if ((r.home == null || r.away == null || !srHasPeriods(m)) && ended && m._seasonid != null) {
      const fx = await srGet("stats_season_fixtures2/" + m._seasonid + "/1", 120000).catch(function () { return null; });
      const hit = fx && Array.isArray(fx.matches) ? fx.matches.find(function (x) { return String(x && x._id) === id; }) : null;
      if (hit && hit.result && ["home", "away"].every(function (k) { return r[k] == null || Number(r[k]) === Number(hit.result[k]); })) return hockeyEventToCompetition(srMatchToHockeyEvent(Object.assign({}, m, { result: hit.result, periods: hit.periods || m.periods })));
    }
  } catch (_fb) {}
  return hockeyEventToCompetition(srMatchToHockeyEvent(m));
}
/* END LOCKED INPUT */
