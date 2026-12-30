/* PART of index.html. */
var IH_SPORTY_BET_FIELDS = [
  ["225", "ftMarket", "FT total"],
  ["227", "teamAMarket", "Team A total"],
  ["228", "teamBMarket", "Team B total"],
  ["__qx_p1", "p1Market", "P1 total"],
  ["__qx_p2", "q2Market", "P2 total"],
  ["__qx_p3", "q3Market", "P3 total"],
  ["__qx_ot", "q4Market", "OT total"],
  ["__qx_p1a", "teamAQ1Market", "Team A P1"],
  ["__qx_p1b", "teamBQ1Market", "Team B P1"],
  ["__qx_hq", "hqMarket", "Highest Period"],
  ["__qx_lq", "lqMarket", "Lowest Period"]];
var IH_SPORTY_BET_QX_IDS = { q1: ["__qx_p1"], q2: ["__qx_p2"], q3: ["__qx_p3"], q4: [], q1a: [], q1b: [], hq: [], lq: [] };
var IH_SPORTY_BET_KINDS = { "225": "ft", "227": "a", "228": "b", "__qx_p1": "q1", "__qx_p2": "q2", "__qx_p3": "q3", "__qx_ot": "q4", "__qx_p1a": "q1a", "__qx_p1b": "q1b", "__qx_hq": "hq", "__qx_lq": "lq" };
var IH_SPORTY_BET_ALT_IDS = { "225": ["18"], "227": ["19"], "228": ["20"] };
var IH_SPORTY_BET_SPONSOR = {};
var IH_SPORTY_BET_LEGACY_FALLBACK = true;
var IH_WORKER_BASE_URL = "https://thebetceo-icehockey.dianatiaseca06.workers.dev";
function ihWorkerBase() {
return (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : IH_WORKER_BASE_URL;
}
/* LOCKED INPUT ihSportyIsEstimatedMarket: owner order, do not change. */
function ihSportyIsEstimatedMarket(m) {
if (!m || typeof m !== "object") return false;
if (m.derived === true) return true;
return /\(est\)\s*$/i.test(String(m.desc || m.name || m.description || ""));
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihBookmakerCompactOutcomes: owner order, do not change. */
function ihBookmakerCompactOutcomes(m) {
var arr = m && (m.outcomes || m.outcomeList || m.selections);
if (!Array.isArray(arr)) return undefined;
return arr.map(function(o) {
if (!o || typeof o !== "object") return null;
return {
id: o.id,
desc: o.desc,
description: o.description,
name: o.name,
label: o.label,
status: o.status,
isActive: o.isActive,
active: o.active,
paid: o.paid
};
}).filter(Boolean);
}
/* END LOCKED INPUT */
function ihTodayTomorrow(e) {
var t = Number(e && e.estimateStartTime);
if (!Number.isFinite(t) || t <= 0) return false;
var now = new Date, end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2).getTime();
return t >= now.getTime() - 3 * 36e5 && t < end;
}
/* a time in the future has no age: what carries it is read again */
function ihYounger(at, ms) { var age = Date.now() - Number(at || 0); return age >= 0 && age < ms; }
var IH_SP_LIST_KEEP_MS = 6 * 36e5, _ihSpListCache = null, _ihSpListInflight = null, _ihSpEventCache = Object.create(null), _ihSpEventInflight = Object.create(null);
try {
var _bbSpListPersisted = JSON.parse(localStorage.getItem("IH_SP_LIST_CACHE_V1") || "null");
if (_bbSpListPersisted && _bbSpListPersisted.at && Array.isArray(_bbSpListPersisted.events) && ihYounger(_bbSpListPersisted.at, IH_SP_LIST_KEEP_MS)) _ihSpListCache = _bbSpListPersisted;
} catch (_bbSpPersistLoadE) {}
var IH_SP_LIST_TTL = 5 * 60 * 1e3, IH_SP_EVENT_TTL = 60 * 1e3, IH_SP_LOOKUP_PAGES = 8;
/* LOCKED INPUT ihSportyFlattenEvents: owner order, do not change. */
function ihSportyFlattenEvents(js) {
return (Array.isArray(js && js.data && js.data.tournaments) ? js.data.tournaments : []).filter(function(t) { return t && typeof t === "object"; }).reduce(function(a, t) {
const categoryObj = t && t.category && typeof t.category === "object" ? t.category : null;
const sportObj = t && t.sport && typeof t.sport === "object" ? t.sport : null;
const category = t && (t.categoryName || categoryObj && categoryObj.name || (typeof t.category === "string" ? t.category : "") || t.country || "");
const sportName = t && (t.sportName || sportObj && sportObj.name || (typeof t.sport === "string" ? t.sport : ""));
return a.concat((Array.isArray(t.events) ? t.events : []).filter(function(e) { return e && typeof e === "object"; }).map(function(e) {
e.__tn = String(t.name || t.tournamentName || "");
e.__tid = String(t.id || t.tournamentId || "");
e.__tcat = String(category || "");
e.__tsport = String(sportName || "");
e.__tournamentLabel = String(t.label || t.displayName || t.name || t.tournamentName || "");
e.__categoryId = String(categoryObj && categoryObj.id || t.categoryId || "");
e.__sportId = String(sportObj && sportObj.id || t.sportId || "");
return e;
}));
}, []);
}
/* END LOCKED INPUT */
var IH_SP_EVENT_CACHE_MAX = 400;
function ihSpListQuality(entry) {
if (!entry || !Array.isArray(entry.events)) return -1;
return (entry.complete ? 2 : entry.capped ? 0 : 1) * 1e13 + (Number(entry.at) || 0);
}
function ihSpListStore(next) {
try {
if (ihSpListQuality(next) >= ihSpListQuality(typeof _ihSpListCache !== "undefined" ? _ihSpListCache : null)) _ihSpListCache = next;
} catch (_spQ) {
try {
_ihSpListCache = next;
} catch (_spQ2) {}
}
try {
var _bbSpPersist = _ihSpListCache;
if (_bbSpPersist && Array.isArray(_bbSpPersist.events) && _bbSpPersist.events.length <= 2500 && _bbSpPersist.at) localStorage.setItem("IH_SP_LIST_CACHE_V1", JSON.stringify({
at: _bbSpPersist.at,
total: _bbSpPersist.total,
pages: _bbSpPersist.pages,
complete: _bbSpPersist.complete,
totalPages: _bbSpPersist.totalPages,
failedPages: _bbSpPersist.failedPages,
capped: _bbSpPersist.capped,
events: _bbSpPersist.events
}));
} catch (_spPersistE) {}
return next;
}
function ihSpEventStore(key, entry) {
try {
_ihSpEventCache[String(key)] = entry;
var _keys = Object.keys(_ihSpEventCache);
if (_keys.length > IH_SP_EVENT_CACHE_MAX) {
_keys.sort(function(a, b) {
return (Number(_ihSpEventCache[a] && _ihSpEventCache[a].at) || 0) - (Number(_ihSpEventCache[b] && _ihSpEventCache[b].at) || 0);
});
while (_keys.length > IH_SP_EVENT_CACHE_MAX) {
var _oldKey = _keys.shift();
try {
delete _ihSpEventCache[_oldKey];
} catch (_spDel) {}
}
}
} catch (_spEv) {}
}
