/* PART of index.html. */
const IH_AUTO_LINES_TIMEOUT_MS = 12000;
function ihAutoLoadedText() {
  const L = [["ftMarket", "Total Goals"], ["p1Market", "1st Period Goals"], ["teamAMarket", "Team A Goals"], ["teamBMarket", "Team B Goals"], ["handicapMarket", "Handicap"]];
  const got = L.map(function (x) { const el = document.getElementById(x[0]); const v = el ? String(el.value || "").trim() : ""; return v ? x[1] + " " + v + (x[0] === "handicapMarket" ? " (Team A)" : "") : ""; }).filter(Boolean);
  return got.length ? "Lines loaded: " + got.join(", ") + "." : "";
}
function ihAutoLinesStatus(msg, kind) {
try {
const el = document.getElementById("sportyStatus");
if (el) el.textContent = msg;
const vis = document.getElementById("marketAutoStatus");
if (vis) {
vis.textContent = msg || "";
vis.style.color = kind === "warn" ? "#8a5a00" : kind === "ok" ? "#2f8f4a" : "";
vis.style.display = msg ? "block" : "none";
}
} catch (_e) {}
}
/* Design: the fixture list carries every game's lines. It is read as the app opens and when a match list is opened, only
   when the copy on the phone is older than 5 minutes; no timer runs in the background. */
/* LOCKED INPUT ihWarmSportyList: owner order, do not change. */
function ihWarmSportyList() {
try {
if (_ihSpListCache && ihYounger(_ihSpListCache.at, IH_SP_LIST_TTL)) return;
ihSportyGetList(ihWorkerBase(), IH_SP_LOOKUP_PAGES, false).catch(function() {});
} catch (_e) {}
}
/* END LOCKED INPUT */
ihWarmSportyList();



/* LOCKED INPUT ihBookmakerDice: owner order, do not change. */
function ihBookmakerDice(a, b) {
  if (!a || !b) return 0; if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0;
  var m = {}, i, n = 0; for (i = 0; i < a.length - 1; i++) { var g = a.substr(i, 2); m[g] = (m[g] || 0) + 1; }
  for (i = 0; i < b.length - 1; i++) { var h = b.substr(i, 2); if (m[h] > 0) { m[h]--; n++; } }
  return (2 * n) / (a.length + b.length - 2);
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerCover: owner order, do not change. */
function ihBookmakerCover(A, compactB, Btoks) { 

  var tot = 0, hit = 0, ok = {}, p = 0;
  (Btoks || []).forEach(function (w) { ok[p] = 1; p += w.length; });
   
  A.forEach(function (w) {
    if (w.length < 3 || IH_SPORTY_BET_SPONSOR[w] === 1) return; tot += w.length;
    var i = compactB.indexOf(w);
    while (i >= 0 && !ok[i]) i = compactB.indexOf(w, i + 1);
    if (i >= 0) { hit += w.length; ok[i + w.length] = 1; }
  });
  return tot ? hit / tot : 0;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerNameScore2: owner order, do not change. */
function ihBookmakerNameScore2(a, b) {
  var A = ihNormTeam(a), B = ihNormTeam(b); if (!A.length || !B.length) return 0;
  var cA = A.join(""), cB = B.join("");
  var tok = ihNameScore(a, b);
  var cov = Math.max(ihBookmakerCover(A, cB, B), ihBookmakerCover(B, cA, A));
  var dice = ihBookmakerDice(cA, cB);
  var city = (A[0] && B[0] && A[0].length >= 4 && (A[0] === B[0] || cB.indexOf(A[0]) === 0 || cA.indexOf(B[0]) === 0)) ? 0.15 : 0;
  return Math.min(1, Math.max(tok, cov * 0.95, dice) + (Math.max(tok, cov, dice) < 1 ? city : 0));
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerLeagueBoost: owner order, do not change. */
function ihBookmakerLeagueBoost(e, league) {
   
  try {
    var tn = String(e.__tn || "").toLowerCase(); if (!tn || !league) return 0;
    var lab = ""; var o = document.querySelector('#leagueSelect option[value="' + String(league).replace(/"/g, "") + '"]'); if (o) lab = String(o.textContent || "").toLowerCase();
    var lb = (lab.split(" - ").slice(1).join(" - ") || lab).replace(/[^a-z0-9 ]+/g, " ").trim();
    if (!lb) return 0;
    if (lb === tn || lb.indexOf(tn) >= 0 || tn.indexOf(lb) >= 0) return 0.08;
    return 0;
  } catch (_e) { return 0; }
}
/* END LOCKED INPUT */


/* Design: The owner's order of 22 Dec 2026: ice hockey plays the bookmaker's middle line and nothing else. One step to a safer line is a whole goal here, and
   the odds on that line are too small.
   The engine never plays a whole-number line. The side is decided on the bookmaker's line, then the pick gets the half goal in its own favour:
   UNDER 6 -> UNDER 6.5, OVER 6 -> OVER 5.5, Team A -1 -> -0.5, Team B +1 -> +1.5 (a handicap line is Team A's). A typed line follows the same rule. */
function ihHalfLine(line, side) { var n = Number(line), s = String(side || "").toUpperCase(); return Number.isInteger(n) ? n + (s === "OVER" || s === "TEAM_B" ? -0.5 : 0.5) : n; }
function ihWholeLinePick(mainPick, pickAt) {
try {
if (!mainPick || typeof pickAt !== "function" || mainPick.fullModel === false || !mainPick.confidence) return mainPick;
var line = Number(mainPick.line), side = String(mainPick.side || "").toUpperCase(), at = Number.isInteger(line) && side ? pickAt(ihHalfLine(line, side)) : null;
if (at) return Object.assign(at, { midLine: line, midPick: mainPick.pick, midEdge: mainPick.edge, midWinProbability: mainPick.winProbability });
} catch (_e) {}
return mainPick;
}
/* more than half a goal beside the middle line: made before the owner's order */
function ihOffMidLine(line, mid) { return line != null && mid != null && line !== "" && mid !== "" && Math.abs(Number(line) - Number(mid)) > 0.5 + 1e-6; }
/* every line the bookmaker lists in this market, for booking */
function ihBufferLadderOf(markets, q) {
if (!q || q.mid == null || !Array.isArray(markets)) return [];
var mid = String(q.mid), base = String(q.specifier || "").replace(/total=-?[\d.]+/, "total=*");
if (base.indexOf("total=*") < 0) return [];
var mainM = null;
markets.forEach(function(m) { if (m && String(m._rid != null ? m._rid : m.id) === mid && String(m.specifier || "") === String(q.specifier || "")) mainM = mainM || m; });
var key = mainM && mainM.cbKey ? String(mainM.cbKey) : "";
var seen = {}, out = [];
markets.forEach(function(m) {
if (!m || String(m._rid != null ? m._rid : m.id) !== mid) return;
if (typeof ihSportyIsEstimatedMarket === "function" && ihSportyIsEstimatedMarket(m)) return;
if (key && String(m.cbKey || "") !== key) return;
var sp = String(m.specifier || "");
if (sp.replace(/total=-?[\d.]+/, "total=*") !== base) return;
var mt = /total=(-?[\d.]+)/.exec(sp), ln = mt ? Number(mt[1]) : NaN;
if (!Number.isFinite(ln) || seen[ln]) return;
seen[ln] = 1;
out.push({ line: ln, specifier: sp });
});
out.sort(function(a, b) { return a.line - b.line; });
return out;
}
