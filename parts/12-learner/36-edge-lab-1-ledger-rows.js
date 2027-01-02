/* PART of index.html. Inside ihEdgeLabModule, piece 1 of 3. */
(function ihEdgeLabModule() {
  "use strict";
  if (typeof window === "undefined" || window.ihEdgeLab) return;
  window.ihTrackerHistoryMeta = function (st) { return ihTrackerHistoryMeta(st); };
  function ihTrackerHistoryMeta(state) {
    var st = state || (typeof AppState !== "undefined" && AppState.tracker && AppState.tracker.state) || {};
    var archivedCount = Array.isArray(st.archivedPicks) ? st.archivedPicks.length : 0;
    var archiveLimit = (typeof TRACKER_ARCHIVED_LIMIT === "number" && TRACKER_ARCHIVED_LIMIT) || 3000;
    var ledger = st.lifetimeLedger && typeof st.lifetimeLedger === "object" ? st.lifetimeLedger : {};
    var entries = ledger.entries && typeof ledger.entries === "object" ? Object.keys(ledger.entries).length : 0;
    return { historyScope: "retained_pool_plus_lifetime_ledger", historyComplete: ledger.baseline === "fresh", lifetimeCoverageSince: ledger.since || null,
      ledgerBaseline: ledger.baseline || "", ledgerEntries: entries, archiveLimit: archiveLimit, archivedRetained: archivedCount,
      archiveAtLimit: archiveLimit > 0 && archivedCount >= archiveLimit };
  }
  var DAY = 86400000;
  var CFG = {
    z: 1.645, minWin: window.IH_MIN_WIN_RATE,
    lm: { min: 20, recent: 20, recentMax: 0.35 },
    gm: { min: 40, recent: 30, recentMax: 0.37 },
    lg: { min: 30, recent: 20, recentMax: 0.35, noCooldown: true },
    resumeMin: 20, resumeFloor: 0.55, resumeMargin: 0.02, cooldownDays: 28,
    /* hysteresis: a scope that already paused and recovered needs clearly worse play to pause again, and recovery must hold over the whole shadow record, not one lucky block */
    hyst: { resumeOverall: 0.55, repeatMargin: 0.05 }
  };
  /* Design: A league on trial. It is predicted and judged in the background, but nothing of it is played until its own new games prove it: enough different
     games, and a win share that stays above the bar even without one share of luck. Looked at after 300 games and after every 100 more. */
  var TRIAL = { ih_234: { name: "NHL", from: Date.UTC(2026, 11, 23, 4), games: 300, step: 100, won: 0.524 } };
  var LINE_FIELD = { ft: "225", p1: "__qx_p1", team_a: "227", team_b: "228", q1: "__qx_p1", q1_team_a: "__qx_p1a", q1_team_b: "__qx_p1b", q2: "__qx_p2", q3: "__qx_p3", q4: "__qx_ot", hq: "__qx_hq", lq: "__qx_lq" };
  var LINE_SWAP = { "227": "228", "228": "227", "__qx_p1a": "__qx_p1b", "__qx_p1b": "__qx_p1a" };
  function num(v) { if (typeof v === "number") return isFinite(v) ? v : null; if (typeof v === "string" && v.trim() !== "") { var n = Number(v); return isFinite(n) ? n : null; } return null; }
  function lc(v) { return String(v == null ? "" : v).toLowerCase().trim(); }
function esc(s) {
return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
return {
"'": "&#39;", "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pct(x, d) { return x == null || !isFinite(x) ? "NaN" : (x * 100).toFixed(d == null ? 1 : d) + "%"; }
  function fx(x, d) { return x == null || !isFinite(x) ? "NaN" : Number(x).toFixed(d == null ? 2 : d); }
  function sgn(x, d) { return x == null || !isFinite(x) ? "NaN" : (x > 0 ? "+" : "") + Number(x).toFixed(d == null ? 2 : d); }
  function $(id) { return document.getElementById(id); }
  function label(key) {
    var map = { ft: "FT Total", p1: "P1 Total", team_a: "Team A Total", team_b: "Team B Total", q1: "P1 Total", q2: "P2 Total", q3: "P3 Total", q4: "OT Total", q1_team_a: "Team A P1", q1_team_b: "Team B P1", hq: "Highest Period", lq: "Lowest Period", winner: "Winner", handicap: "Handicap" };
    return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : String(key || "?");
  }
  function wilson(w, n, z) {
    if (!n) return { lo: 0, hi: 1 };
    var p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return { lo: (c - s) / d, hi: (c + s) / d };
  }
  function tally(rows) {
    var t = { n: rows.length, w: 0, l: 0, p: 0, pSum: 0, pN: 0 };
    rows.forEach(function (r) {
      if (r.result === "WIN") t.w++; else if (r.result === "LOSS") t.l++; else t.p++;
      if (r.p != null && r.result !== "PUSH") { t.pSum += r.p; t.pN++; }
    });
    t.dec = t.w + t.l;
    t.wr = t.dec ? t.w / t.dec : null;
    t.avgP = t.pN ? t.pSum / t.pN : null;
    return t;
  }
  function alState() { try { return window.ihALGetState ? window.ihALGetState() : null; } catch (e) { return null; } }
  function pregameOk(b) { return !!(b && num(b.eventDateMs) && num(b.capturedAtMs) && num(b.capturedAtMs) < num(b.eventDateMs) && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && b.eventId); }
  function settledOk(m) { return !!(m && m.settledAt && isFinite(Date.parse(m.settledAt)) && num(m.actualValue) != null && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))); }
  function normGrade(g) { var s = String(g == null ? "" : g).toUpperCase().trim(); return /^[ABC]/.test(s) ? s.charAt(0) : "NaN"; }
  /* the result of a record, worked out from side, line and score; Winner & Total has two parts and keeps its stored one */
function judged(m, mk) {
var side = String(m.side || "").toUpperCase(), line = num(m.line), v = num(m.actualValue), was = String(m.result).toUpperCase();
if (mk === "w_ou") return was;
if (v == null || (mk !== "winner" && line == null)) return null;
if (side === "OVER" || side === "UNDER") return Math.abs(v - line) < 1e-9 ? "PUSH" : (v > line) === (side === "OVER") ? "WIN" : "LOSS";
if ((side === "TEAM_A" || side === "TEAM_B") && (mk === "winner" || mk === "handicap")) { v += mk === "handicap" ? line : 0; return Math.abs(v) < 1e-9 ? "PUSH" : (v > 0) === (side === "TEAM_A") ? "WIN" : "LOSS"; }
return null;
}
function ledgerRows(state) {
    var bs = state && Array.isArray(state.batches) ? state.batches : [], map = new Map();
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i]; if (!pregameOk(b)) continue;
      var ms = b.markets || [];
      for (var j = 0; j < ms.length; j++) {
        var m = ms[j]; if (!settledOk(m)) continue;
        var play = String(m.decision || "").toUpperCase() === "PLAY";
        var shadow = String(m.gateClass || "") === "AUTO_PAUSE";
        if (!play && !shadow) continue;
        if (!String(m.side || "")) continue;
        var mk = lc(m.marketKey); if (!mk) continue;
        var key = (b.eventKey || b.eventId) + "|" + mk, cap = num(b.capturedAtMs) || 0, old = map.get(key);
        if (old && old.cap >= cap) continue;
