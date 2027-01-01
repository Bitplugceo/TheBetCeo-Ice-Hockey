/* PART of index.html. */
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
/* Main line only (owner, 2 Jan 2027, #54): the ladder holds the main (mid) line alone, never an alternate, for booking */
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
if (!Number.isFinite(ln) || seen[ln] || sp !== String(q.specifier || "")) return;
seen[ln] = 1;
out.push({ line: ln, specifier: sp });
});
out.sort(function(a, b) { return a.line - b.line; });
return out;
}
