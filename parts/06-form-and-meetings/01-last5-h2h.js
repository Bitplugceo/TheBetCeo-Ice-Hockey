/* PART of index.html. */
/* Design: the owner's order of 24 Dec 2026: no season limit. The rule counts the very meetings that stand in the boxes, the newest five. */
function ihLast5GateMeetingPool() {
  var cut = ihLast5CutoffMs();
  if (!Number.isFinite(cut)) return null;
  var rows = window.__h2hGateRows, src = Array.isArray(rows) && rows.length ? rows : (window.__h2hEntryCache || []);
  if (!Array.isArray(src) || !src.length) return null;
  var seen = new Set(), meetings = [];
  src.forEach(function (e) {
    if (!e || e.id == null || seen.has(String(e.id))) return;
    if (e.void === true) return;
    var ms = ihParseEventTimeMs(e.ts != null ? e.ts : e.timestamp);
    if (!Number.isFinite(ms) || !ihEventStrictlyBeforeCutoff(Number(ms), cut)) return;
    seen.add(String(e.id)); meetings.push({ row: e, ts: Number.isFinite(ms) ? ms : Number(e.ts || 0) });
  });
  meetings.sort(function (x, y) { return y.ts - x.ts; });
  var latest = meetings.slice(0, IH_LAST5.h2hWindow);
  if (latest.length < IH_LAST5.h2hMinMeetings) return null;
  return latest.map(function (m) { return m.row; });
}
function ihLast5RegGoals(row, side) {
  if (!row || typeof row !== "object") return NaN;
  var v = side === "A" ? (row.aFT != null ? row.aFT : row.aReg) : (row.bFT != null ? row.bFT : row.bReg);
  return ihStrictFinite(v) && Number(v) >= 0 ? Number(v) : NaN;
}
function ihLast5PeriodPair(row, idx) {
  if (!row || !Array.isArray(row.aQ) || !Array.isArray(row.bQ)) return NaN;
  if (row.aQ.length <= idx || row.bQ.length <= idx) return NaN;
  if (typeof row.aQ[idx] === "boolean" || typeof row.bQ[idx] === "boolean" || row.aQ[idx] == null || row.bQ[idx] == null || String(row.aQ[idx]).trim() === "" || String(row.bQ[idx]).trim() === "") return NaN;
  var a = Number(row.aQ[idx]), b = Number(row.bQ[idx]);
  if (!Number.isSafeInteger(a) || a < 0 || !Number.isSafeInteger(b) || b < 0) return NaN;
  return a + b;
}
function ihLast5H2H(mk) {
  try {
    var key = String(mk || "").toLowerCase();
    var rows = ihLast5GateMeetingPool();
    if (!rows) return null;
    var out = [];
    for (var i = 0; i < rows.length && out.length < IH_LAST5.h2hWindow; i++) {
      var e = rows[i], v = NaN;
      if (key === "ft") {
        var a = ihLast5RegGoals(e, "A"), b = ihLast5RegGoals(e, "B");
        if (Number.isFinite(a) && Number.isFinite(b)) v = a + b;
      } else if (key === "team_a" || key === "team_b") {
        var g = ihLast5RegGoals(e, key === "team_a" ? "A" : "B");
        if (Number.isFinite(g)) v = g;
      } else if (/^[qp][1-4]$/.test(key)) {
        v = ihLast5PeriodPair(e, Number(key.charAt(1)) - 1);
      } else if (key === "q1_team_a" || key === "p1_team_a" || key === "team_a_p1") {
        if (Array.isArray(e.aQ) && typeof e.aQ[0] !== "boolean" && e.aQ[0] != null && String(e.aQ[0]).trim() !== "" && Number.isSafeInteger(Number(e.aQ[0])) && Number(e.aQ[0]) >= 0) v = Number(e.aQ[0]);
      } else if (key === "q1_team_b" || key === "p1_team_b" || key === "team_b_p1") {
        if (Array.isArray(e.bQ) && typeof e.bQ[0] !== "boolean" && e.bQ[0] != null && String(e.bQ[0]).trim() !== "" && Number.isSafeInteger(Number(e.bQ[0])) && Number(e.bQ[0]) >= 0) v = Number(e.bQ[0]);
      }
      if (Number.isFinite(v) && v >= 0) out.push({ fixtureId: String(e.id), timestamp: Number(e.ts || e.timestamp || 0), value: v });
    }
    return out;
  } catch (_h2hErr) { return null; }
}
function ihLast5H2HMargins() {
  try {
    var rows = ihLast5GateMeetingPool();
    if (!rows) return null;
    var out = [];
    for (var i = 0; i < rows.length && out.length < IH_LAST5.h2hWindow; i++) {
      var e = rows[i];
      var a = Number(e.finalA), b = Number(e.finalB);
      if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0) { a = ihLast5RegGoals(e, "A"); b = ihLast5RegGoals(e, "B"); }
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      if (a === b && e.overtime === true) continue;
      out.push({ ts: Number(e.ts || e.timestamp || 0), m: a - b });
    }
    return out.map(function (x) { return x.m; });
  } catch (_hm) { return null; }
}
function ihLast5H2HQualification(series, line, direction) {
  const rows = Array.isArray(series) ? series : [];
  const values = rows.map(ihLast5Value).filter(function (v) { return Number.isFinite(v) && v >= 0; }).slice(0, IH_LAST5.h2hWindow);
  const n = values.length;
  if (n < IH_LAST5.h2hMinMeetings) return {
    status: "UNAVAILABLE", eligible: rows.length, used: n, hits: null, requiredHits: null,
    pushes: null, decided: null, vetoApplied: false,
    reason: "FEWER_THAN_2_VALID_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED"
  };
  const c = ihLast5Count(values, Number(line), values.length);
  const hits = direction === "OVER" ? c.over : c.under;
  const decided = c.over + c.under;
  if (decided < 2) return { status:"UNAVAILABLE", eligible:rows.length, used:n, hits:hits, requiredHits:null,
    pushes:c.push, decided:decided, vetoApplied:false, reason:"FEWER_THAN_2_DECIDED_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED" };
  const requiredHits = ihLast5H2HRequiredHits(decided);
  return { status: hits >= requiredHits ? "PASS" : "FAIL", eligible:rows.length, used:n, hits:hits,
    requiredHits:requiredHits, pushes:c.push, decided:decided, supportShare:hits/decided, vetoApplied:true,
    reason:"VERIFIED_SAME_MARKET_MEETINGS_" + n };
}
