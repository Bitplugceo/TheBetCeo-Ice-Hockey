/* PART of index.html. */
/* LOCKED INPUT ihSportyFindPayload: owner order, do not change. */
function ihSportyFindPayload(js, routeKind) {
if (!js || typeof js !== "object") return null;
var queue = [ {
value: js,
depth: 0
} ], seen = [];
while (queue.length) {
var item = queue.shift(), value = item.value;
if (!value || typeof value !== "object" || seen.indexOf(value) >= 0 || item.depth > 4) continue;
seen.push(value);
if (routeKind === "list" && Array.isArray(value.tournaments)) return value;
if (routeKind === "event" && Array.isArray(value.markets)) return value;
[ "data", "result", "payload", "response", "body" ].forEach(function(key) {
var child = value[key];
if (child && typeof child === "object") queue.push({
value: child,
depth: item.depth + 1
});
});
}
return null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSportyResponseDiagnostic: owner order, do not change. */
function ihSportyResponseDiagnostic(js, res, url) {
var keys = [];
try {
keys = js && typeof js === "object" ? Object.keys(js).slice(0, 12) : [];
} catch (_e) {}
var code = js && (js.bizCode != null ? js.bizCode : js.code != null ? js.code : js.status);
var message = js && (js.message || js.msg || js.innerMsg || js.error || js.errMsg || js.reason || js.detail);
var route = /\/sporty\/list(?:\?|$)/i.test(String(url)) ? "fixture-list" : /\/sporty\/event(?:\?|$)/i.test(String(url)) ? "event-detail" : "SportyBet";
return route + " response schema not recognised; HTTP " + Number(res && res.status || 0) + "; keys=" + (keys.join(",") || "none") + (code != null ? "; code=" + String(code).slice(0, 40) : "") + (message != null ? "; message=" + String(message).slice(0, 140) : "");
}
/* END LOCKED INPUT */
var IH_SPORTY_RATE_LIMIT_MSG = "market lines temporarily unavailable — retry shortly";
function ihLinesLog(level,msg,data){try{if(typeof AFDB!=="undefined"&&AFDB&&typeof AFDB.log==="function")AFDB.log(level,"LINES",String(msg||""),data===undefined?null:data)}catch(_linesLogE){}}
/* LOCKED INPUT ihSportyEventFlags: owner order, do not change. */
function ihSportyEventFlags(js) {
js = js && typeof js === "object" ? js : null;
var _data = js && js.data && typeof js.data === "object" ? js.data : null;
var _markets = Array.isArray(js && js.markets) ? js.markets : Array.isArray(_data && _data.markets) ? _data.markets : null;
var _count = js && js.marketCount != null ? Number(js.marketCount) : _markets ? _markets.length : NaN;
return {
unavailable: !!(js && js.marketsUnavailable === true),
partial: !!(js && js.marketsPartial === true),
stale: !!(js && js.stale === true),
source: String(js && js.source || ""),
count: Number.isFinite(_count) ? _count : _markets ? _markets.length : 0
};
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSportySelectionSnapshot: owner order, do not change. */
function ihSportySelectionSnapshot() {
try {
var fs = document.getElementById("fixtureSelect"), ls = document.getElementById("leagueSelect");
return { gen: Number(window.__ihMatchGen || 0), fixture: String(fs && fs.value || ""), league: String(ls && ls.value || "") };
} catch (_e) { return { gen: Number(window.__ihMatchGen || 0), fixture: "", league: "" }; }
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSportySelectionStillCurrent: owner order, do not change. */
function ihSportySelectionStillCurrent(snapshot) {
if (!snapshot) return true;
try {
var fs = document.getElementById("fixtureSelect"), ls = document.getElementById("leagueSelect");
return Number(window.__ihMatchGen || 0) === snapshot.gen && String(fs && fs.value || "") === snapshot.fixture && String(ls && ls.value || "") === snapshot.league;
} catch (_e) { return Number(window.__ihMatchGen || 0) === snapshot.gen; }
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSportyTimingStart: owner order, do not change. */
function ihSportyTimingStart(route, url, attempt) {
var state = window.__ihSportyReqTiming = window.__ihSportyReqTiming || { seq: 0, lastStartAt: 0, lastDoneAt: 0, inFlight: 0 };
var now = Date.now(), previousStart = Number(state.lastStartAt || 0), previousDone = Number(state.lastDoneAt || 0);
var mark = { id: ++state.seq, route: route, url: String(url || ""), startAt: now, sincePrevStartMs: previousStart ? now - previousStart : null, sincePrevResponseMs: previousDone ? now - previousDone : null, attempt: attempt };
state.lastStartAt = now;
state.inFlight++;
ihLinesLog("TIMING", "worker request start → " + route, { requestId: mark.id, attempt: attempt, requestStartEpochMs: now, sincePrevStartMs: mark.sincePrevStartMs, sincePrevResponseMs: mark.sincePrevResponseMs, inFlight: state.inFlight, url: mark.url, measurement: "engine page → Worker; not upstream SportyBet timing" });
return mark;
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSportyTimingFinish: owner order, do not change. */
function ihSportyTimingFinish(mark, response, error) {
if (!mark) return;
var state = window.__ihSportyReqTiming = window.__ihSportyReqTiming || { seq: 0, lastStartAt: 0, lastDoneAt: 0, inFlight: 0 };
var now = Date.now(), status = response && Number(response.status) || 0, headers = response && response.headers;
state.inFlight = Math.max(0, Number(state.inFlight || 1) - 1);
state.lastDoneAt = Math.max(Number(state.lastDoneAt || 0), now);
var header = function(name) { try { return headers && headers.get ? headers.get(name) : null; } catch (_e) { return null; } };
ihLinesLog("TIMING", "worker response ← " + mark.route, { requestId: mark.id, requestStartEpochMs: mark.startAt, responseEpochMs: now, workerRoundTripMs: now - mark.startAt, httpStatus: status, sincePrevStartMs: mark.sincePrevStartMs, sincePrevResponseMs: mark.sincePrevResponseMs, inFlight: state.inFlight, xSportyUpstream: header("X-Sporty-Upstream"), upstreamHttpStatus: header("X-Sporty-Upstream-Status"), upstreamRequestStartEpochMs: Number(header("X-Sporty-Request-Start")) || null, upstreamResponseEndEpochMs: Number(header("X-Sporty-Response-End")) || null, upstreamDurationMs: Number(header("X-Sporty-Duration-Ms")) || null, upstreamAttempts: Number(header("X-Sporty-Attempts")) || null, cacheStatus: header("X-Cache"), serverTiming: header("Server-Timing"), error: error ? String(error && error.message || error).slice(0, 160) : null, measurement: "engine page → Worker plus Worker-reported upstream SportyBet timing when present" });
}
/* END LOCKED INPUT */
/* Design: a line request is never held or queued on the phone. One immediate second try after a dropped connection or a
   server error; a refused request fails at once and the page says so. */
