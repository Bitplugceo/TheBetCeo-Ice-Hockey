/* PART of index.html. */
const IH_LINES_MAX_AGE_MS = 6 * 36e5;
const IH_AUTO_FIELD_MARKET_IDS = {
ftMarket: [ "225" ],
p1Market: [ "__qx_p1" ],
teamAMarket: [ "227" ],
teamBMarket: [ "228" ],
q2Market: [ "__qx_p2" ],
q3Market: [ "__qx_p3" ],
handicapMarket: [ "410", "223" ]
};
/* LOCKED INPUT ihAutoInventory: owner order, do not change. */
function ihAutoInventory(markets) {
const ids = {};
(markets || []).forEach(function(m) {
const k = String(m && m.id);
ids[k] = (ids[k] || 0) + 1;
});
return {
count: (markets || []).length,
ids: ids
};
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihAutoFieldShown: owner order, do not change. */
function ihAutoFieldShown(el) {
try {
if (!el || el.disabled || el.readOnly) return false;
for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
if (n.classList && n.classList.contains("section")) return true;
if (n.classList && n.classList.contains("section-body")) continue;
if (n.hidden || getComputedStyle(n).display === "none") return false;
}
return true;
} catch (_e) {
return true;
}
}
/* END LOCKED INPUT */
const IH_AUTO_MANUAL_ONLY = { teamAQ1Market: 1, teamBQ1Market: 1, hqMarket: 1, lqMarket: 1 };
/* LOCKED INPUT ihLineEntry: owner order, do not change. */
function ihLineEntry(r, parsed) {
const data = r.data, markets = data.markets || [], lines = {};
Object.keys(parsed || {}).forEach(function(name) {
const f = parsed[name] && parsed[name].field, q = parsed[name] && parsed[name].r;
if (!f || !q || q.estimated === true || ihSportyIsEstimatedMarket(q)) return;
const ln = Number(q.line);
if (!(Number.isFinite(ln) && ln > 0)) return;
lines[String(f[1])] = { line: ln, marketId: String(q.mid == null ? "" : q.mid), specifier: String(q.specifier || ""), ladder: ihBufferLadderOf(markets, q) };
});
const main = ihBookmakerResolveHandicapLine(markets, data.homeTeamName, data.awayTeamName, NaN);
if (main) {
const row = function(c) { return { line: r.swapped ? 0 - c.line : c.line, marketId: String(c.mid), specifier: String(c.specifier || ""), outcomeA: (r.swapped ? c.hids.away : c.hids.home) || null, outcomeB: (r.swapped ? c.hids.home : c.hids.away) || null }; };
lines.handicapMarket = Object.assign(row(main), { ladder: ihBookmakerHandicapLadder(markets, data.homeTeamName, data.awayTeamName).map(row) });
}
return lines;
}
/* END LOCKED INPUT */
