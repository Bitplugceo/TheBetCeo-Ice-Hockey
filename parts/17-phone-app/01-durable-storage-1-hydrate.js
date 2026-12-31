/* PART of index.html. Inside ihDurableInstall, piece 1 of 2. */

(function ihDurableInstall() {
  "use strict";
  if (window.ihDurable) return;
  var DB_NAME = "IH_DURABLE_V1", DB_VER = 1;
  var BIG = { "IH_TEAM_RESULTS_V1": true, "IH_PERIOD_STORE_V1": true };
  var SKIP_PREFIX = ["IH_LEARNER_KV_", "snapshot_", "IH_DUR_"];
  var SKIP_EXACT = { "engineVolCache_v1": 1 };
  var TRIM_GAMES = 1500;
  var ls = null;
  try { ls = window.localStorage; ls.length; } catch (_e) { ls = null; }
  var origSet = null, origGet = null, origRem = null, origClear = null;
  var st = { hydrated: false, idbOk: false, persisted: null, bigGames: 0, bigPeriodGames: 0, lsKeysMirrored: 0, ledgerMirror: 0, restored: [], ledgerRecovered: 0, lastBackup: 0, lastFlushAt: 0, error: "" };
  var dirty = {}, early = {}, overflow = {}, dirtyTimer = null;
  var bigMem = {}, bigPending = {}, bigIdbTimer = null, bigLsTimer = null, bigCountT = {};
   
  var ledgerQ = {}, ledgerTimer = null, metaQ = null;
  var dirtyFlushP = null, ledgerFlushP = null, bigRetryT = {}, pendingDeletesMem = {};
  /* the unlock and the cloud key are never copied to the large storage */
  var NO_COPY = /^(IH_LOCK_TOKEN|IH_CLOUD_TOKEN|engineUnlock)/, TOMB_KEY = "IH_DUR_TOMBSTONES", PENDING_DELETES_KEY = "IH_DUR_PENDING_DELETES";
  function tombs() { try { return parse(lsGet(TOMB_KEY)) || {}; } catch (_e) { return {}; } }
  function setTombs(o) { try { if (Object.keys(o).length) lsSet(TOMB_KEY, JSON.stringify(o)); else if (origRem) origRem.call(ls, TOMB_KEY); } catch (_e) {} }
  function addTomb(k) { if (skipKey(k) || NO_COPY.test(k)) return; var t = tombs(); t[k] = 1; setTombs(t); }
  function pendingDeletes() { var o = {}; try { var saved = parse(lsGet(PENDING_DELETES_KEY)) || {}; Object.keys(saved).forEach(function (k) { o[k] = 1; }); } catch (_e) {} Object.keys(pendingDeletesMem).forEach(function (k) { o[k] = 1; }); return o; }
  function savePendingDeletes(o) {
    pendingDeletesMem = {}; Object.keys(o || {}).forEach(function (k) { pendingDeletesMem[k] = 1; });
    try {
      if (Object.keys(o).length) { try { lsSet(PENDING_DELETES_KEY, JSON.stringify(o)); } catch (_full) { ["IH_SP_LIST_CACHE_V1", "IH_SR_HOCKEY_LEAGUES_V1", "IH_ADV_CACHE_V1"].forEach(function (k) { try { if (origRem) origRem.call(ls, k); } catch (_e) {} }); lsSet(PENDING_DELETES_KEY, JSON.stringify(o)); } }
      else if (ls && origRem) origRem.call(ls, PENDING_DELETES_KEY);
      return true;
    } catch (_e) { st.error = "pending_deletes_not_saved"; return false; }
  }
  var dbP = null, hydrateP = null, hasOwn = Object.prototype.hasOwnProperty;

  function skipKey(k) { if (SKIP_EXACT[k]) return true; for (var i = 0; i < SKIP_PREFIX.length; i++) if (k.indexOf(SKIP_PREFIX[i]) === 0) return true; return false; }
  function lsGet(k) { try { return origGet ? origGet.call(ls, k) : (ls ? ls.getItem(k) : null); } catch (_e) { return null; } }
  function lsSet(k, v) { return origSet.call(ls, k, v); }
  function now() { return Date.now(); }

   
  function openDb() {
    if (dbP) return dbP;
    dbP = new Promise(function (res) {
      if (!window.indexedDB) { res(null); return; }
      var rq, done = false;
      function fin(v) { if (!done) { done = true; res(v); if (!v) setTimeout(function () { dbP = null; }, 30000); } }
      var to = setTimeout(function () { fin(null); }, 7000);
      Promise.all([window.__ihNamespaceMigration, window.phoneRoom && window.phoneRoom.ready]).then(function () {
        if (done) return;
        try { rq = indexedDB.open(DB_NAME, DB_VER); } catch (_e) { clearTimeout(to); fin(null); return; }
        attachOpenHandlers();
      }, function () { clearTimeout(to); fin(null); });
      function attachOpenHandlers() {
        if (!rq) return;
      rq.onupgradeneeded = function () {
        var d = rq.result;
        try { if (!d.objectStoreNames.contains("ls")) d.createObjectStore("ls"); } catch (_e) {}
        try { if (!d.objectStoreNames.contains("ledger")) d.createObjectStore("ledger", { keyPath: "id" }); } catch (_e) {}
        try { if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta"); } catch (_e) {}
      };
      rq.onsuccess = function () { clearTimeout(to); var d = rq.result; d.onversionchange = function () { try { d.close(); } catch (_e) {} dbP = null; }; d.onclose = function () { dbP = null; }; st.idbOk = true; if (st.error === "IndexedDB open failed") st.error = ""; fin(d); };
      rq.onerror = function () { clearTimeout(to); st.error = "IndexedDB open failed"; fin(null); };
      rq.onblocked = function () { clearTimeout(to); fin(null); };
      }
    });
    return dbP;
  }
  /* Design: a phone closes this connection now and then; the next save opens it again. One that could not be opened is tried again after half a minute. */
  function tx(storeNames, mode, fn, again) {
    return openDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) {
        var out = null, t;
        try { t = db.transaction(storeNames, mode); } catch (_e) { if (!again && _e && _e.name === "InvalidStateError") { dbP = null; res(tx(storeNames, mode, fn, true)); } else res(null); return; }
        try { out = fn(t); } catch (_e) { res(null); return; }
        t.oncomplete = function () { res(out === undefined ? true : out); };
        t.onerror = t.onabort = function () { res(null); };
      });
    });
  }
  function reqP(r) { return new Promise(function (res) { r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; }); }

   
