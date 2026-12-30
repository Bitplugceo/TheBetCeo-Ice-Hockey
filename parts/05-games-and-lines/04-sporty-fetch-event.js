/* PART of index.html. */
/* LOCKED INPUT ihSportyFetchEvent: owner order, do not change. */
async function ihSportyFetchEvent(ev, memKey, fetchOpts) {
var base = ihWorkerBase();
var eventKey = String(ev && ev.eventId || "").trim();
if (!eventKey) throw new Error("Line feed event identity is missing; no detail request was sent");
var _fresh = !!(fetchOpts && fetchOpts.fresh);
var cached = _ihSpEventCache[eventKey], inflight = _ihSpEventInflight[eventKey], task;
if (inflight && !_fresh) {
task = inflight;
} else if (!_fresh && cached && Date.now() - Number(cached.at || 0) < IH_SP_EVENT_TTL && cached.js) {
task = Promise.resolve(cached.js);
} else {
var _order = window.__ihSpEventOrder = (Number(window.__ihSpEventOrder) || 0) + 1;
task = async function() {
var envelope = await ihSportyJson(base + "/sporty/event?id=" + encodeURIComponent(eventKey) + (_fresh ? "&fresh=1" : ""), {
timeout: 1e4,
callSite: "ihSportyFetchEvent"
});
var _evFlags = ihSportyEventFlags(envelope);
if (_evFlags.unavailable) {
var _uaErr = new Error(IH_SPORTY_RATE_LIMIT_MSG);
_uaErr.ihMarketsUnavailable = true;
throw _uaErr;
}
if (!envelope || !envelope.data || typeof envelope.data !== "object") {
throw new Error("Line feed event detail did not contain a readable data object; no retry was made");
}
if (!Array.isArray(envelope.data.markets)) {
throw new Error("Line feed event detail was read, but its markets array was missing or invalid; no retry was made");
}
var fetchedAt = Date.now();
if (!(_ihSpEventCache[eventKey] && Number(_ihSpEventCache[eventKey].order) > _order)) ihSpEventStore(eventKey, {
at: fetchedAt,
js: envelope,
order: _order
});
return envelope;
}();
_ihSpEventInflight[eventKey] = task;
}
try {
var envelopeResult = await task;
try {
var mem = {}; try { mem = JSON.parse(localStorage.getItem("IH_SPORTY_BET_MATCHES") || "{}"); } catch (_m) {}
if (!mem || typeof mem !== "object" || Array.isArray(mem)) mem = {};
mem[memKey] = {
home: ev.homeTeamId,
away: ev.awayTeamId,
eventId: eventKey,
at: Date.now()
};
var _memCut = Date.now() - 14 * 864e5; Object.keys(mem).forEach(function (k) { if (!(Number(mem[k] && mem[k].at) > _memCut)) delete mem[k]; });
var _mk = Object.keys(mem); if (_mk.length > 500) _mk.sort(function(a, b) { return (Number(mem[a] && mem[a].at) || 0) - (Number(mem[b] && mem[b].at) || 0); }).slice(0, _mk.length - 500).forEach(function(k) { delete mem[k]; });
localStorage.setItem("IH_SPORTY_BET_MATCHES", JSON.stringify(mem));
} catch (_e) {}
var cachedResult = _ihSpEventCache[eventKey];
var fetchedAt = Number(cachedResult && cachedResult.at) || Date.now();
return ihSportyPageEvent(envelopeResult, ev, fetchedAt);
} finally {
if (_ihSpEventInflight[eventKey] === task) delete _ihSpEventInflight[eventKey];
}
}
/* END LOCKED INPUT */
