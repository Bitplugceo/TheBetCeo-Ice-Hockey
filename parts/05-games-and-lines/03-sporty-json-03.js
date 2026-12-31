/* PART of index.html. */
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
