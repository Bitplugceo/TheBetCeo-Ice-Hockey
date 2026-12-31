/* PART of index.html. */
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
