/* PART of index.html. */
/* LOCKED INPUT ihAutoApplyEvent: owner order, do not change. */
function ihAutoApplyEvent(r, league, engA, engB, refresh) {
const out = {
changed: [],
filled: [],
kept: [],
skipped: [],
missing: [],
inventory: null
};
const data = r.data, markets = data.markets || [];
out.inventory = ihAutoInventory(markets);
const readAt = Number(data._ihFetchedAt) || 0, ageMs = readAt ? Date.now() - readAt + (Number(data._linesAgeMs) || 0) : Infinity;
if (ageMs > IH_LINES_MAX_AGE_MS) {
out.skipped.push("LINES_TOO_OLD");
return out;
}
out.ageMs = ageMs;
window.__ihAutoFillMeta = window.__ihAutoFillMeta || {};
const put = function(id, text) {
const el = document.getElementById(id);
if (!el || el.disabled || el.readOnly) return;
const had = String(el.value || "").trim(), own = had !== "" && window.__ihAutoFillMeta[id] && String(window.__ihAutoFillMeta[id].text) === had;
if (had && (!refresh || !own || had === text)) {
if (out.kept.indexOf(id) < 0) out.kept.push(id);
return;
}
if (had) out.changed.push(id);
el.value = text;
try {
el.dispatchEvent(new Event("input", {
bubbles: true
}));
el.dispatchEvent(new Event("change", {
bubbles: true
}));
} catch (_ev) {}
try {
el.dataset.ihAutoFill = "bangbet";
window.__ihAutoFillMeta[id] = {
source: "bangbet",
text: text,
at: Date.now()
};
} catch (_m) {}
out.filled.push(id);
};
const parsed = ihBookmakerParseEvent(data);
if (r.swapped) ihBookmakerSwapParsedTeamFields(parsed);
out.skipped = ihSportyQxSanity(parsed) || [];
try {
const evId = ihALNormCbEventId(r.eventId || r.event && r.event.eventId || data.eventId), lines = ihLineEntry(r, parsed);
if (evId && Object.keys(lines).length) {
window.__ihLineStash = window.__ihLineStash || {};
/* Batch 1 keep-fields: quote time (read time less line age), format and
   venue kept where already fetched; unknown stays unknown (null). */
/* Bangbet lines only; SportyBet market catalogue (1 Jan 2027): which
   markets it lists and when read. No odds are stashed. */
const _catKeys = { "18": "ft", "412": "ft", "225": "ft", "19": "team_a", "227": "team_a", "20": "team_b", "228": "team_b", "410": "handicap", "223": "handicap" };
const _catMarkets = [], _catAt = [null];
markets.forEach(function(m) { if (!m) return; if (Number(m.catalogueAt) > 0) _catAt[0] = Number(m.catalogueAt);
  const id = String(m._rid != null ? m._rid : m.id);
  const k = id === "446" || id === "__qx_p1" ? (/periodnr=1(?:$|[|&])/.test(String(m.specifier || "")) || id === "__qx_p1" ? "p1" : null) : _catKeys[id];
  if (k && m.sportyListed === true && _catMarkets.indexOf(k) < 0) _catMarkets.push(k); });
const _catalogue = _catAt[0] || markets.some(function(m) { return m && m.sportyListed != null; })
  ? { markets: _catMarkets, at: _catAt[0] } : null;
window.__ihLineStash[ihALStashKey(league, evId, engA, engB)] = { at: Date.now(), quoteAt: readAt ? readAt - (Number(data._linesAgeMs) || 0) : null, eventId: evId, lines: lines, catalogue: _catalogue, format: data.format || data.periods || null, venue: data.venue || data.venueName || null };
window.__ihSportyVerifiedEvent = { eventId: evId, fixture: String(document.getElementById("fixtureSelect")?.value || ""), league: String(league || ""), at: Date.now() };
}
} catch (_pe) {}
Object.keys(parsed || {}).forEach(function(name) {
const it = parsed[name], f = it && it.field, q = it && it.r;
if (!f || !q) return;
if (q.estimated === true || ihSportyIsEstimatedMarket(q)) return;
const line = Number(q.line);
if (!(Number.isFinite(line) && line > 0)) return;
put(f[1], String(line));
if (q.suspended === true) (out.suspendedFields = out.suspendedFields || []).push(f[2]);
});
try {
if (typeof ihBookmakerFieldAllowedForLeague !== "function" || ihBookmakerFieldAllowedForLeague("handicapMarket", league)) {
let hv = NaN;
const hc = typeof ihBookmakerResolveHandicapLine === "function" ? ihBookmakerResolveHandicapLine(markets, data.homeTeamName, data.awayTeamName, NaN) : null;
if (hc && Number.isFinite(Number(hc.line))) {
hv = Number(hc.line);
if (hc.suspended === true) (out.suspendedFields = out.suspendedFields || []).push("FT handicap");
}
if (Number.isFinite(hv)) {
const lineA = r.swapped ? -hv : hv;
put("handicapMarket", lineA > 0 ? "+" + lineA : lineA === 0 ? "0" : String(lineA));
}
}
} catch (_h) {}
const labels = {};
IH_SPORTY_BET_FIELDS.forEach(function(f) {
labels[f[1]] = f[2];
});
labels.handicapMarket = "FT handicap";
Object.keys(labels).forEach(function(id) {
const el = document.getElementById(id);
if (!ihAutoFieldShown(el) || String(el.value || "").trim()) return;
if (IH_AUTO_MANUAL_ONLY[id]) return;
if (typeof ihBookmakerFieldAllowedForLeague === "function" && !ihBookmakerFieldAllowedForLeague(id, league)) return;
out.missing.push(id);
});
return out;
}
/* END LOCKED INPUT */
