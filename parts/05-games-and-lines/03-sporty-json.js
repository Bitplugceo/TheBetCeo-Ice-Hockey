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
/* LOCKED INPUT ihSportyJson: owner order, do not change. */
async function ihSportyJson(url, opts) {
opts = opts || {};
var _url = String(url || ""), _started = Date.now();
var _isMarketRoute = /\/sporty\/(?:list|event)(?:\?|$)/i.test(_url);
var _routeKind = /\/sporty\/list(?:\?|$)/i.test(_url) ? "list" : /\/sporty\/event(?:\?|$)/i.test(_url) ? "event" : "";
var _callSite = String(opts && opts.callSite || "").slice(0, 80) || null;
var tries = _isMarketRoute ? 2 : Math.max(1, Number(opts.tries) || 1);
if(_routeKind)ihLinesLog("FETCH","request → "+_routeKind,{url:_url,tries:tries,callSite:_callSite});
/* the feed asked for quiet about this very question: it is not asked again before that time is over. Other games and pages are asked as always, their lines may be ready on the server */
var _quiet = window.__ihSpQuiet = window.__ihSpQuiet || new Map, _quietKey = _url.replace(/[?&](?:_|fresh|t)=[^&]*/g, ""), _quietLeft = Number(_quiet.get(_quietKey)) - Date.now();
if (_isMarketRoute && _quietLeft > 0) { var _qe = new Error(IH_SPORTY_RATE_LIMIT_MSG + " (asked for quiet; again in " + Math.ceil(_quietLeft / 1000) + "s)"); _qe.ihRateLimited = true; _qe.retryAfterSeconds = Math.ceil(_quietLeft / 1000); throw _qe; }
var lastErr = null, needData = opts.needData !== false;
for (var i = 0; i < tries && (i === 0 || Date.now() - _started < 4000); i++) {
try {
var u = _url + (_url.indexOf("?") >= 0 ? "&" : "?") + "_=" + Date.now() + "x" + i;
var _timingMark = ihSportyTimingStart(_routeKind || "other", _url, i + 1), res;
try {
res = await ihFetchT(u, {
headers: (function() { var _h = { Accept: "application/json" }; if (_routeKind && _callSite) _h["X-Engine-Call-Site"] = _callSite; return _h; })(),
cache: "no-store"
}, Number(opts.timeout) || 1e4);
ihSportyTimingFinish(_timingMark, res, null);
} catch (_fetchTimingError) {
ihSportyTimingFinish(_timingMark, null, _fetchTimingError);
throw _fetchTimingError;
}
var js = await res.json().catch(function(_je) {
if (_je && _je.ihExpectedNetwork) throw _je;
return null;
});
var _status = Number(res.status);
var _biz = js && js.bizCode != null ? Number(js.bizCode) : null;
var _rateText = String(js && (js.error || js.message || js.msg || js.innerMsg || js.errMsg || js.reason || js.detail) || "");
if (_status === 429 || _biz === 42900 || js && js.error === "rate_limited" || _biz === 19411 || !(res.ok && (_biz === 1e4 || js && js.ok === true)) && /rate.?limit/i.test(_rateText)) {
var _raHeader = 0;
try {
_raHeader = Number(res.headers && typeof res.headers.get === "function" ? res.headers.get("Retry-After") : 0) || 0;
} catch (_raE) {
_raHeader = 0;
}
var _retryAfter = _raHeader > 0 ? _raHeader : Number(js && js.retryAfter) || 0;
var _rateWhy = "HTTP " + _status + (_biz != null ? ", bizCode " + _biz : "") + (js && js.reason ? ", reason " + js.reason : "");
ihLinesLog("ERROR","request refused — "+_routeKind,{url:_url,httpStatus:_status,bizCode:_biz,workerError:String(_rateText||"").slice(0,200),retryAfterSec:_retryAfter,source:String(js && js.source || "") || null});
lastErr = new Error(IH_SPORTY_RATE_LIMIT_MSG + " (" + _rateWhy + ")");
lastErr.ihRateLimited = true;
lastErr.retryAfterSeconds = _retryAfter;
if (_isMarketRoute && _retryAfter > 0) { if (_quiet.size > 300) _quiet.clear(); _quiet.set(_quietKey, Date.now() + Math.min(_retryAfter, 120) * 1000); }
break;
}
if (_status === 404 || _biz === 40400 || js && js.error === "event_unavailable") {
lastErr = new Error("Skipped — line feed event closed or not found (genuine absence)");
lastErr.ihEventUnavailable = true;
ihLinesLog("WARN","event unavailable — "+_routeKind,{url:_url,httpStatus:_status,bizCode:_biz,workerError:String(_rateText||"").slice(0,200)});
break;
}
if (_status === 502 || _biz === 50200 || js && js.error === "upstream_unrecognized_envelope") {
lastErr = new Error("Line feed upstream response unreadable — logged and skipped (HTTP " + _status + (js && js.upstreamStatus != null ? "; upstreamStatus " + js.upstreamStatus : "") + (js && js.contentType ? "; contentType " + js.contentType : "") + (js && js.topLevelKeys != null ? "; topLevelKeys " + String(js.topLevelKeys).slice(0, 120) : "") + (js && js.responseBytes != null ? "; responseBytes " + js.responseBytes : "") + (js && js.reason ? "; reason " + js.reason : "") + ")");
lastErr.ihUpstreamUnrecognized = true;
ihLinesLog("WARN","upstream response unreadable — "+_routeKind,{url:_url,httpStatus:_status,bizCode:_biz,reason:js && js.reason || null,upstreamStatus:js && js.upstreamStatus || null});
break;
}
var _strictEnvelope = !!(js && (_biz === 1e4 || js.ok === true && js.data != null));
var _routePayload = _routeKind ? ihSportyFindPayload(js, _routeKind) : null;
var _canNormalize = !!(_routePayload && _biz == null && js && js.ok !== false && js.success !== false && !/rate.?limit/i.test(_rateText));
if (res.ok && _routeKind === "event" && js && _biz === 1e4 && js.ok === true && (Array.isArray(js.markets) || js.marketsUnavailable === true)) {
if (!js.data || typeof js.data !== "object") js.data = js;
if (Array.isArray(js.markets) && !Array.isArray(js.data.markets)) {
try {
js.data.markets = js.markets;
} catch (_dmE) {}
}
ihLinesLog("FETCH","event markets ok",{url:_url,markets:Number(ihSportyEventFlags(js).count)});
return js;
}
if (res.ok && _routeKind && _routePayload && (_strictEnvelope || _canNormalize)) {
if (!_strictEnvelope || !js.data || _routeKind === "list" && !Array.isArray(js.data.tournaments) || _routeKind === "event" && !Array.isArray(js.data.markets)) {
var _normal = {};
try {
Object.keys(js || {}).forEach(function(k) {
_normal[k] = js[k];
});
} catch (_copy) {}
_normal.bizCode = 1e4;
_normal.data = _routePayload;
js = _normal;
}
return js;
}
var _acceptedEnvelope = !!(js && (_biz === 1e4 || js.ok === true && js.data != null));
var _hasRequiredData = !needData || js && js.data != null;
if (res.ok && _acceptedEnvelope && _hasRequiredData) {
if(_routeKind==="list")ihLinesLog("FETCH","list page ok",{url:_url});
return js;
}
if (_biz != null && _biz !== 1e4) {
lastErr = new Error(_rateText || "Line feed rejected the request (bizCode " + _biz + ")");
} else if (Number(res.status) === 200 && !js) {
lastErr = new Error("HTTP 200 returned an empty or non-JSON response from the line feed service");
} else if (Number(res.status) === 200 && _routeKind && !_routePayload) {
lastErr = new Error(ihSportyResponseDiagnostic(js, res, _url) + "; expected " + (_routeKind === "list" ? "tournaments[]" : "markets[]"));
} else if (Number(res.status) === 200 && !_acceptedEnvelope) {
lastErr = new Error(ihSportyResponseDiagnostic(js, res, _url) + "; valid data envelope missing");
} else if (Number(res.status) === 200 && !_hasRequiredData) {
lastErr = new Error("HTTP 200 line feed response did not contain the required data object");
} else {
lastErr = new Error(_rateText || "Line feed HTTP " + res.status + (res.statusText ? " " + res.statusText : ""));
}
if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) break;
} catch (e) {
lastErr = e;
if (e && (e.ihRateLimited || e.ihEventUnavailable || e.ihUpstreamUnrecognized || e.ihMarketsUnavailable || e.ihRequestSuperseded)) break;
}
}
if (lastErr && !(lastErr.ihRateLimited || lastErr.ihEventUnavailable || lastErr.ihUpstreamUnrecognized || lastErr.ihMarketsUnavailable)) ihLinesLog("WARN","request failed — "+(_routeKind||"sporty"),{url:_url,message:String(lastErr && lastErr.message || lastErr).slice(0,300)});
throw lastErr || new Error("Line feed request failed");
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSportyGetList: owner order, do not change. */
async function ihSportyGetList(base, maxPages, force) {
maxPages = Math.max(1, Math.min(8, Number(maxPages || IH_SP_LOOKUP_PAGES) || 8));
if (!force && _ihSpListCache && ihYounger(_ihSpListCache.at, IH_SP_LIST_TTL) && (_ihSpListCache.complete || Number(_ihSpListCache.pages) >= maxPages)) return _ihSpListCache;
if (_ihSpListInflight) { var _joined = await _ihSpListInflight.catch(function() { return null; }); if (!force && _joined && (_joined.complete || Number(_joined.pages) >= maxPages)) return _joined; if (!force && _ihSpListCache && ihYounger(_ihSpListCache.at, IH_SP_LIST_TTL) && (_ihSpListCache.complete || Number(_ihSpListCache.pages) >= maxPages)) return _ihSpListCache; }
var _mine = async function() {
var startedAt = Date.now(), all = [], failedPages = [];
/* Design: page 1 says how many games exist, so every later page is asked for at the same moment instead of one after another. */
var ask = function(page) {
return ihSportyJson(base + "/sporty/list?page=" + page, { needData: false, timeout: 1e4, callSite: "ihSportyGetList" });
};
var take = function(js) {
var readAt = Date.now() - (js && js.stale === true ? Number(js.staleAgeMs) || 0 : 0), at = Math.min(readAt, Number(js && js.builtAt) || readAt);
var rows = ihSportyFlattenEvents(js);
rows.forEach(function(ev) { ev.__at = at; });
all = all.concat(rows);
return rows.length;
};
var first = await ask(1), n1 = take(first), total = Number(first && (first.totalNum || first.data && first.data.totalNum)) || 0;
var all1 = first && first.endOfData === true || first && first.hasMore === false, pages = all1 ? 1 : Math.max(1, Math.ceil(total / Math.max(1, Number(first && first.pageSize) || n1 || 1))), last = Math.min(maxPages, pages), cut = pages > last || !all1 && last === 1 && !!first && first.hasMore === true; /* cut: the list is longer than what was read */
var rest = [];
for (var page = 2; page <= last; page++) rest.push(page);
await Promise.all(rest.map(function(n) {
return ask(n).then(take, function(ePage) {
failedPages.push(n);
ihLinesLog("WARN","fixture list page "+n+" failed",{error:String(ePage && ePage.message || ePage).slice(0,250)});
});
}));
var seen = Object.create(null), events = [];
all.forEach(function(event) {
var eventId = event && event.eventId != null ? String(event.eventId).trim() : "";
if (!eventId) return;
if (seen[eventId]) return;
if (eventId) seen[eventId] = 1;
events.push(event);
});
var result = {
at: Date.now(),
events: events,
total: total,
pages: last - failedPages.length,
complete: failedPages.length === 0 && !(first && first.partial === true) && !cut,
totalPages: last,
failedPages: failedPages,
capped: cut && failedPages.length === 0,
ms: Date.now() - startedAt
};
ihLinesLog(result.complete ? "FETCH" : "WARN","fixture list "+(result.complete?"complete":"incomplete"),{pages:last,failedPages:failedPages.slice(),uniqueEvents:events.length,totalNum:total,ms:result.ms});
return ihSpListStore(result);
}();
_ihSpListInflight = _mine;
try {
return await _mine;
} finally {
if (_ihSpListInflight === _mine) _ihSpListInflight = null;
}
}
/* END LOCKED INPUT */
/* Design: one place finds a fixture in the fixture list. SportyBet's event id is the Sportradar match id, so a listed game
   that carries it is the same game; otherwise teams and start time must agree. */
/* LOCKED INPUT ihListedEvent: owner order, do not change. */
function ihListedEvent(events, q) {
var sr = String(q.srId || "").replace(/^sr:match:/, "").trim();
var hit = sr ? (events || []).filter(function(ev) {
if (!ev) return false;
var sb = String(ev.sbEventId || (/sportybet/.test(String(ev.provider || "")) ? ev.eventId : "") || "").replace(/^sr:match:/, "");
return sb === sr && (!q.startMs || Math.abs(Number(ev.estimateStartTime) - q.startMs) <= 6 * 36e5);
})[0] : null;
if (hit) return { event: hit, memKey: "sr|" + sr, exact: true };
var pool = q.startMs ? events || [] : (events || []).filter(ihTodayTomorrow);
var m = ihBookmakerMatchEvent(pool, q.engA, q.engB, q.startMs || null, { srMatchId: "", league: q.league });
return m && !m.ambiguous && m.score >= .9 && m.event && m.event.eventId ? { event: m.event, memKey: m.memKey, exact: false } : null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSportyPageEvent: owner order, do not change. */
function ihSportyPageEvent(env, ev, fetchedAt) {
var d = env.data, flags = ihSportyEventFlags(env), qa = env.quoteAgeMs == null || env.quoteAgeMs === "" ? NaN : Number(env.quoteAgeMs);
var age = Number.isFinite(qa) && qa >= 0 ? qa : null;
var markets = d.markets.filter(function(m) {
return m && !ihSportyIsEstimatedMarket(m);
}).map(function(m) {
return {
id: m.id,
_rid: m._rid,
specifier: m.specifier,
status: m.status,
suspended: m.suspended === true,
cbMain: m.cbMain === true,
cbKey: m.cbKey,
desc: m.desc || m.name || m.description || "",
outcomes: ihBookmakerCompactOutcomes(m)
};
});
return {
ok: true,
event: ev,
quoteAgeMs: age,
stale: flags.stale,
marketsPartial: flags.partial,
source: flags.source,
marketsUnavailable: false,
marketCount: markets.length,
data: {
homeTeamName: d.homeTeamName || ev.homeTeamName || "",
awayTeamName: d.awayTeamName || ev.awayTeamName || "",
estimateStartTime: d.estimateStartTime || ev.estimateStartTime || null,
status: d.status || d.matchStatus || d.statusName || "",
markets: markets,
_ihFetchedAt: fetchedAt,
_cloudbetStale: flags.stale === true,
_cloudbetQuoteAgeMs: age,
_ihProvider: String(env.provider || d.provider || "")
}
};
}
/* END LOCKED INPUT */
