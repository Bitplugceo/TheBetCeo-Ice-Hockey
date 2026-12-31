/* PART of index.html. */

/* LOCKED INPUT ihLiveFetchHockeyEvents: owner order, do not change. */
async function ihLiveFetchHockeyEvents(eventIds) {
  const ids = Array.from(new Set((eventIds || []).map(String).filter(function (x) { return /^\d+$/.test(x); })));
  const out = [];
  for (const id of ids) {
    let comp = null;
    try { comp = await fetchHockeyCompetitionForEvent(id); } catch (_e) { comp = null; }
    if (comp) out.push({ id: id, competitions: [comp] });
  }
  return out;
}
/* END LOCKED INPUT */

function extractH2HFromEvents(forcedIdA, forcedIdB) {
  const idA = String(forcedIdA || (typeof selectedTeamIds !== "undefined" && selectedTeamIds.A) || window.__ihPickedFixtureTeams?.A?.id || "").trim();
  const idB = String(forcedIdB || (typeof selectedTeamIds !== "undefined" && selectedTeamIds.B) || window.__ihPickedFixtureTeams?.B?.id || "").trim();
  const ids = ["aFTH2H", "bFTH2H", ...IH_H2H_Q_IDS];
  const clearAutoH2HState = function () {
    window.__h2hEntryCache = []; window.__h2hGateRows = [];
    const h2hTag = document.getElementById("h2hAutoTag");
    if (h2hTag) h2hTag.style.display = "none";
    ids.forEach(function (id) { const el = document.getElementById(id); if (el) el.value = ""; });
  };
  if (!idA || !idB || idA === idB) { clearAutoH2HState(); return { ok: false, count: 0 }; }
  const all = [...(window.__lastEventsA || []), ...(window.__lastEventsB || [])];
  if (!all.length) { clearAutoH2HState(); return { ok: false, count: 0 }; }
  let cutoffSec = Infinity;
  try {
    const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
    const ed = fm && (fm.eventDate || fm.date);
    const ms = ed ? Date.parse(ed) : NaN;
    if (Number.isFinite(ms)) cutoffSec = ms / 1000;
  } catch (_e) {}
  const seen = new Set(), rows = [];
  all.forEach(function (ev) {
    if (!hockeyIsEvent(ev) || ev.id == null || seen.has(String(ev.id))) return;
    const status = String(ev.status?.type || "").toLowerCase();
    if (!(status === "finished" || ev.status?.finished === true)) return;
    const h = String(ev.homeTeam?.id ?? ""), a = String(ev.awayTeam?.id ?? "");
    if (!((h === idA && a === idB) || (h === idB && a === idA))) return;
    const ts = Number(ev.startTimestamp) || 0;
    if (!ts || ts >= cutoffSec) return;
    seen.add(String(ev.id));
    const aIsHome = h === idA;
    const mine = aIsHome ? ev.homeScore : ev.awayScore, opp = aIsHome ? ev.awayScore : ev.homeScore;
    const finalA = hockeyFinalGoals(mine), finalB = hockeyFinalGoals(opp);
    if (!Number.isInteger(finalA) || !Number.isInteger(finalB)) return;
    const pa = hockeyPeriodGoals(mine), pb = hockeyPeriodGoals(opp);
    const statusDesc = String(ev.status?.description || "").toLowerCase();
    const wentOvertime = /afterextratime|afterovertime|aftershootout|afterpenalties/.test(status) || Number.isFinite(pa.ot) || Number.isFinite(pb.ot) || Number.isFinite(pa.shootout) || Number.isFinite(pb.shootout) || /overtime|extra|shootout|penalt/.test(statusDesc);
    const aFT = Number.isFinite(pa.regulation) ? pa.regulation : (wentOvertime ? NaN : finalA);
    const bFT = Number.isFinite(pb.regulation) ? pb.regulation : (wentOvertime ? NaN : finalB);
    if (!Number.isInteger(aFT) || !Number.isInteger(bFT)) return;
    const hasP = pa.periodsComplete && pb.periodsComplete;
    rows.push({
      id: ev.id, ts: ts, aFT: aFT, bFT: bFT, finalA: finalA, finalB: finalB,
      aReg: pa.regulation, bReg: pb.regulation, overtime: wentOvertime,
      competitionId: ev.tournament?.uniqueTournament?.id ?? null,
      aQ: hasP ? [pa.p[0], pa.p[1], pa.p[2], Number.isFinite(pa.ot) ? pa.ot : 0] : null,
      bQ: hasP ? [pb.p[0], pb.p[1], pb.p[2], Number.isFinite(pb.ot) ? pb.ot : 0] : null,
    });
  });
  rows.sort(function (x, y) { return y.ts - x.ts; });
  const top = rows.slice(0, 5);
  if (top.length < 2) { clearAutoH2HState(); return { ok: false, count: top.length }; }
  window.__h2hEntryCache = top; window.__h2hGateRows = top.slice();
  const put = function (id, arr) { const el = document.getElementById(id); if (el) el.value = arr.slice(0, IH_LAST5.h2hWindow).join(","); };
  put("aFTH2H", top.map(function (r) { return r.aFT; })); put("bFTH2H", top.map(function (r) { return r.bFT; }));
  for (let n = 1; n <= 4; n++) {
    const withP = top.filter(function (r) { return r.aQ && r.bQ; });
    /* fewer than two meetings with periods: the box is emptied, else the numbers of the match before would stay */
    put("aQ" + n + "H2H", withP.length >= 2 ? withP.map(function (r) { return r.aQ[n - 1]; }) : []); put("bQ" + n + "H2H", withP.length >= 2 ? withP.map(function (r) { return r.bQ[n - 1]; }) : []);
  }
  const _perTot = top.filter(function (r) { return r.aQ && r.bQ; }).map(function (r) { return [0, 1, 2].map(function (i) { return r.aQ[i] + r.bQ[i]; }); });
  put("hqH2H", _perTot.length >= 2 ? _perTot.map(function (t) { return Math.max.apply(null, t); }) : []); put("lqH2H", _perTot.length >= 2 ? _perTot.map(function (t) { return Math.min.apply(null, t); }) : []);
  const tag = document.getElementById("h2hAutoTag"); if (tag) tag.style.display = "inline";
  try { engineDebug("Ice hockey H2H filled", { games: top.length }); } catch (_e) {}
  return { ok: true, count: top.length };
}
 
window.__seriesDateCache = window.__seriesDateCache || {};
 
function stashSeriesDates(side, marketKey, dates, metric) {
  if (!Array.isArray(dates) || !dates.length) return;
  const _k = (typeof _seriesDateCacheKey === "function") ? _seriesDateCacheKey(side, marketKey, metric || "scored") : (side + "_" + marketKey + "_" + (metric || "scored"));
  window.__seriesDateCache[_k] = dates;
}
 
function _seriesDateCacheKey(side, marketKey, metric) {
  let league = "", team = "", eventId = "";
   
  try {
    const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
    league = String((fm && fm.league) || (typeof AppState !== "undefined" && AppState.context && AppState.context.data && AppState.context.data.league) || "");
    eventId = String((fm && (fm.eventId || fm.id)) || "");
    team = String(side || "");
    if (fm) team = String(side === "B" ? (fm.teamBId || fm.awayId || "B") : (fm.teamAId || fm.homeId || "A"));
  } catch (_e) {}
return [ league, team, eventId, marketKey, metric || "scored" ].join("|");
}
