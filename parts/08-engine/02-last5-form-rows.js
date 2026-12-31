/* PART of index.html. */
 

 
 
 
 
 

 
 
 



 
 
 

 
 
 
 














 
 
var IH_LAST5 = { h2hWindow: 5, h2hMinMeetings: 2, h2hMinShare: 0.6 };
/* Design: Hard: a pick, in every market, stays only when nothing in the meetings or the last five games speaks against it (shared/one-rule.js). Normal: both are only shown. */
function ihH2HHides(c) { return engineRule.hard() && !!c && String(c.h2hStatus || "").toUpperCase() === "FAIL"; }
/* the last five games of one team: the stored games, or what is typed in the boxes when no game was fetched */
function ihLast5FormRows(t) {
  const D = AppState.context && AppState.context.data, rows = (D && D[t] && D[t].overall && D[t].overall.gameRows5) || [], cut = ihLast5CutoffMs();
  if (rows.length) return rows.filter(function (g) { const at = ihParseEventTimeMs(g && g.date); return g && !(at >= cut); });
  const box = function (id) { const el = document.getElementById(t.toLowerCase() + id), v = String(el && el.value || "").trim(); return v ? v.split(/[,\s]+/).filter(Boolean).map(Number) : []; }, S = box("FTScored"), A = box("FTAllowed"), P = box("Q1Scored"), Q = box("Q1Allowed");
  return S.length !== A.length ? [] : S.map(function (x, i) { return { myFT: x, oppFT: A[i], periods: P.length === S.length && Q.length === S.length ? { mine: [P[i]], opp: [Q[i]] } : null }; });
}
/* what each of those games counts for a market. A team total asks that team's own goals only */
function ihLast5FormValues(t, mk) {
  const per = /^[qp]([1-4])/.exec(mk), one = /team_([ab])/.test(mk);
  return ihLast5FormRows(t).map(function (g) {
    const i = per ? Number(per[1]) - 1 : 0, P = g.periods, mine = per ? (P && P.mine ? P.mine[i] : NaN) : g.myFT, opp = per ? (P && P.opp ? P.opp[i] : NaN) : g.oppFT;
    return !ihStrictFinite(mine) || !ihStrictFinite(opp) ? NaN : one ? Number(mine) : Number(mine) + Number(opp);
  });
}
function ihLast5FormCheck(mk, line, side) { const of = /team_([ab])/.exec(mk), teams = {}; (of ? [of[1].toUpperCase()] : ["A", "B"]).forEach(function (t) { teams[t] = ihLast5FormValues(t, mk); }); return engineRule.form(teams, line, side); }
/* handicap and winner: the margins of the last five games with overtime, seen from the picked team; the winner is a handicap of 0 */
function ihLast5MarginFormCheck(team, line) {
  const own = function (t, sign) { return ihLast5FormRows(t).map(function (g) { const f = ihStrictFinite(g.finalMyFT) && ihStrictFinite(g.finalOppFT), a = f ? g.finalMyFT : g.myFT, b = f ? g.finalOppFT : g.oppFT; return !ihStrictFinite(a) || !ihStrictFinite(b) || Number(a) === Number(b) && g.overtime === true ? NaN : sign * (Number(a) - Number(b)); }); };
  return engineRule.form({ A: own("A", team === "A" ? 1 : -1), B: own("B", team === "B" ? 1 : -1) }, team === "A" ? -line : line, "OVER");
}
function ihLast5H2HRequiredHits(validMeetingCount) {
  const n = Math.floor(Number(validMeetingCount));
  if (!Number.isFinite(n) || n < IH_LAST5.h2hMinMeetings || n > IH_LAST5.h2hWindow) return NaN;
  return engineRule.need(n);
}
function ihLast5Value(v) {
  const raw = v && typeof v === "object" ? v.value : v;
  return ihStrictFinite(raw) ? Number(raw) : NaN;
}
function ihLast5Valid(a) {
  if (!Array.isArray(a)) return [];
  const seenIds = new Set();
  return a.filter(function (v) {
    const isRecord = v && typeof v === "object";
    let id = "";
    if (isRecord) {
      if (v.fixtureId == null || !String(v.fixtureId).trim()) return false;
      id = String(v.fixtureId);
    }
    const n = ihLast5Value(v);
    if (!Number.isFinite(n) || n < 0) return false;
    if (id) { if (seenIds.has(id)) return false; seenIds.add(id); }
    return true;
  }).map(ihLast5Value);
}
function ihLast5Count(series, line, limit) {
  var v = ihLast5Valid(series), n = v.length, w = v.slice(0, Number.isFinite(Number(limit)) && Number(limit) > 0 ? Number(limit) : IH_LAST5.h2hWindow), over = 0, under = 0, push = 0;
if (!ihStrictFinite(line)) return { valid: n, used: 0, over: 0, under: 0, push: 0 };
w.forEach(function(x) {
if (x > line) over++; else if (x < line) under++; else push++; });
  return { valid: n, used: w.length, over: over, under: under, push: push };
}
function ihLast5CutoffMs() {
  const hasState = typeof AppState !== "undefined";
  const asOf = hasState ? AppState.context?.asOf : undefined, data = hasState ? (AppState.context?.data || null) : null;
  const c = typeof ihResolvePredictionCutoffMs === "function" ? ihResolvePredictionCutoffMs(asOf, data) : NaN;
  if (Number.isFinite(c)) return c;
  let ctxAsOf = null;
  try { ctxAsOf = typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(null, data) : null; } catch (_eLast5Cut) {}
  const noAsOf = (asOf == null || String(asOf) === "") && (ctxAsOf == null || String(ctxAsOf) === "");
  const replayMode = hasState && !!(AppState.replayMode || AppState.ui?.replayMode);
  return noAsOf && !replayMode ? Date.now() : NaN;
}
function ihLast5LeagueKey() {
  const selected = String(document.getElementById("leagueSelect")?.value || "").trim();
  if (selected) return selected;
  return typeof AppState !== "undefined" ? String(AppState.context?.data?.league || AppState.context?.data?.leagueKey || "") : "";
}
