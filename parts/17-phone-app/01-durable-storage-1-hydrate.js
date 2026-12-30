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

   
  function note(k) {
    if (skipKey(k) || BIG[k] || NO_COPY.test(k)) return;
    dirty[k] = 1; if (!st.hydrated) early[k] = 1;
    if (!dirtyTimer) dirtyTimer = setTimeout(function () { dirtyTimer = null; flushDirty(); }, 1500);
  }
  function currentVal(k) { if (hasOwn.call(overflow, k)) return overflow[k]; return lsGet(k); }
  function flushDirty() {
    if (dirtyFlushP) return dirtyFlushP.then(function (ok) { return ok && Object.keys(dirty).length ? flushDirty() : ok; });
    dirtyFlushP = flushDirtyNow();
    dirtyFlushP.then(function () { dirtyFlushP = null; }, function () { dirtyFlushP = null; });
    return dirtyFlushP;
  }
  function flushDirtyNow() {
    var keys = Object.keys(dirty); if (!keys.length) return Promise.resolve(true);
    dirty = {};
    return tx(["ls"], "readwrite", function (t) {
      var s = t.objectStore("ls");
      keys.forEach(function (k) { var v = currentVal(k); if (v == null) s.delete(k); else s.put({ v: String(v), t: now() }, k); });
    }).then(function (ok) { if (ok) { st.lastFlushAt = now(); if (lsGet(TOMB_KEY)) { var tb = tombs(), changed = false; keys.forEach(function (k) { if (!dirty[k] && tb[k]) { delete tb[k]; changed = true; } }); if (changed) setTombs(tb); } } else keys.forEach(function (k) { dirty[k] = 1; }); return !!ok; });
  }

  if (ls && typeof Storage !== "undefined" && Storage.prototype) {
    origSet = Storage.prototype.setItem; origGet = Storage.prototype.getItem; origRem = Storage.prototype.removeItem; origClear = Storage.prototype.clear;
    Storage.prototype.setItem = function (k, v) {
      if (this !== ls) return origSet.apply(this, arguments);
      var key = String(k);
       
      try { var r = origSet.apply(this, arguments); delete overflow[key]; if (key !== TOMB_KEY && lsGet(TOMB_KEY)) { var tb = tombs(); if (tb[key]) { delete tb[key]; setTombs(tb); } } note(key); return r; }
      catch (e) { if (!skipKey(key) && !BIG[key]) { overflow[key] = String(v); note(key); } throw e; }
    };
    Storage.prototype.getItem = function (k) {
      if (this === ls && hasOwn.call(overflow, k)) return overflow[k];
      return origGet.apply(this, arguments);
    };
    Storage.prototype.removeItem = function (k) {
      if (this !== ls) return origRem.apply(this, arguments);
      var key = String(k); delete overflow[key];
      var r = origRem.apply(this, arguments);
      if (BIG[key]) { addTomb(key); deleteBig(key); }
      else if (!NO_COPY.test(key)) { addTomb(key); note(key); }
      return r;
    };
    Storage.prototype.clear = function () {
      if (this !== ls) return origClear.apply(this, arguments);
      var keys = []; try { for (var i = 0; i < ls.length; i++) keys.push(ls.key(i)); } catch (_e) {}
      Object.keys(overflow).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
      overflow = {}; var r = origClear.apply(this, arguments);
      Object.keys(BIG).forEach(function (k) { addTomb(k); deleteBig(k); });
      keys.forEach(function (k) { if (k && !BIG[k]) { addTomb(k); note(k); } });
      return r;
    };
  }

   
  function parse(s) { try { var o = JSON.parse(s); return o && typeof o === "object" ? o : null; } catch (_e) { return null; } }
  function mergeStores(list) {
    var out = { games: {}, teams: {} };
    list.forEach(function (o) {
      if (!o) return;
      Object.keys(o).forEach(function (k) { if (k !== "games" && k !== "teams") out[k] = o[k]; });
      if (o.games && typeof o.games === "object" && !Array.isArray(o.games)) Object.keys(o.games).forEach(function (id) { out.games[id] = o.games[id]; });
      if (o.teams && typeof o.teams === "object" && !Array.isArray(o.teams)) Object.keys(o.teams).forEach(function (id) { out.teams[id] = o.teams[id]; });
    });
    return out;
  }
  function trimmedCopy(str) {
    var o = parse(str); if (!o || !o.games) return str;
    var ids = Object.keys(o.games); if (ids.length <= TRIM_GAMES) return str;
    ids.sort(function (a, b) { return ((o.games[b] && o.games[b].t) || 0) - ((o.games[a] && o.games[a].t) || 0); });
    var keep = {}, used = {}; ids.slice(0, TRIM_GAMES).forEach(function (id) { keep[id] = o.games[id]; var g = o.games[id]; if (g) { used[g.h] = 1; used[g.a] = 1; } });
    var teams = {}; if (o.teams) Object.keys(o.teams).forEach(function (id) { if (used[id]) teams[id] = o.teams[id]; });
    o.games = keep; o.teams = teams; return JSON.stringify(o);
  }
  function scheduleBigWrites(k) {
    if (!st.hydrated) return;
    

    if (!bigIdbTimer) bigIdbTimer = setTimeout(function () {
      bigIdbTimer = null;
      Object.keys(BIG).forEach(function (key) { if (bigMem[key] != null) writeBigIdb(key); });
    }, 1200);
    if (!st.idbOk && !bigLsTimer) bigLsTimer = setTimeout(function () {
      bigLsTimer = null;
      Object.keys(BIG).forEach(function (key) { if (bigMem[key] != null) writeBigLs(key); });
    }, 2500);
  }
  function writeBigIdb(k) {
    var v = bigMem[k]; if (v == null) return Promise.resolve(false);
    return tx(["ls"], "readwrite", function (t) { t.objectStore("ls").put({ v: v, t: now() }, k); }).then(function (ok) {
      if (ok) {
        st.lastFlushAt = now();
        

        try { if (ls && origRem) origRem.call(ls, k); } catch (_e) {}
      } else { writeBigLs(k); if (!bigRetryT[k]) bigRetryT[k] = setTimeout(function () { bigRetryT[k] = null; if (bigMem[k] != null) scheduleBigWrites(k); }, 30000); }
      return !!ok;
    });
  }
  function writeBigLs(k) {
    var v = bigMem[k]; if (v == null || !ls) return;
    var c = trimmedCopy(v);
    try { lsSet(k, c); } catch (_e) { st.error = "ls_write_failed"; /* the older copy stays: it is the last one that can be read */ }
  }
  function deleteBig(k) {
    delete bigMem[k]; delete bigPending[k]; delete overflow[k];
    if (bigRetryT[k]) { clearTimeout(bigRetryT[k]); bigRetryT[k] = null; }
    tx(["ls"], "readwrite", function (t) { t.objectStore("ls").delete(k); });
  }
  function getBig(k) {
    if (!BIG[k]) return null;
    if (bigMem[k] != null) return bigMem[k];
    return lsGet(k);
  }
  function setBig(k, str) {
    if (!BIG[k]) return false;
    if (lsGet(TOMB_KEY)) { var tb = tombs(); if (tb[k]) { delete tb[k]; setTombs(tb); } }
     
    str = String(str); bigMem[k] = str;     try { if (k === "IH_TEAM_RESULTS_V1") { if (!st.bigGames && str.length > 50) st.bigGames = 1; } else if (k === "IH_PERIOD_STORE_V1") { if (!st.bigPeriodGames && str.length > 50) st.bigPeriodGames = 1; }
      if (!bigCountT[k]) bigCountT[k] = setTimeout(function () { bigCountT[k] = null; try { var s2 = bigMem[k]; var p2 = s2 ? parse(s2) : null, n2 = p2 && p2.games ? Object.keys(p2.games).length : 0; if (k === "IH_TEAM_RESULTS_V1") st.bigGames = n2; else if (k === "IH_PERIOD_STORE_V1") st.bigPeriodGames = n2; } catch (_e2) {} }, 20000); } catch (_e) {}
    var o = null;
    if (!st.hydrated) { bigPending[k] = str; }
    else { scheduleBigWrites(k); }
    return true;
  }

   
  function hydrate() {
    if (hydrateP) return hydrateP;
    hydrateP = openDb().then(function (db) {
      if (!db) { st.hydrated = true; return; }
      return tx(["ls"], "readonly", function (t) {
        var s = t.objectStore("ls"), out = { keys: [], vals: [] };
        var c = s.openCursor();
        c.onsuccess = function () { var cur = c.result; if (cur) { out.keys.push(cur.key); out.vals.push(cur.value); cur.continue(); } };
        return out;
      }).then(function (all) {
        var restored = [], stale = [], gone = tombs();
        if (all) {
          var big = {};
          all.keys.forEach(function (k, i) {
            var rec = all.vals[i]; if (!rec || typeof rec.v !== "string") return;
            if (NO_COPY.test(k) || gone[k]) { stale.push(k); return; }
            if (BIG[k]) { big[k] = rec.v; return; }
            if (skipKey(k) || !ls) return;
            var cur = lsGet(k);
            if (cur == null && early[k] && !hasOwn.call(overflow, k)) return;
            var want = cur == null || (early[k] && cur.length < 2000 && rec.v.length > 20000);
            if (want && !hasOwn.call(overflow, k)) {
              try { lsSet(k, rec.v); } catch (_e) { overflow[k] = rec.v; }
              restored.push(k);
            }
          });
          if (stale.length) tx(["ls"], "readwrite", function (t) { var s = t.objectStore("ls"); stale.forEach(function (k) { s.delete(k); }); }).then(function (ok) { if (ok && lsGet(TOMB_KEY)) { var tb = tombs(); stale.forEach(function (k) { delete tb[k]; }); setTombs(tb); } });
          st.lsKeysMirrored = all.keys.length;
          Object.keys(BIG).forEach(function (k) {
            var merged = mergeStores([parse(big[k]), parse(lsGet(k)), parse(bigPending[k])]);
            var n = Object.keys(merged.games).length;
            if (n || big[k] != null || lsGet(k) != null) {
               
              bigMem[k] = JSON.stringify(merged); if (k === "IH_TEAM_RESULTS_V1") st.bigGames = n; else if (k === "IH_PERIOD_STORE_V1") st.bigPeriodGames = n;
              st.hydrated = true;
              if (st.idbOk) writeBigIdb(k); else writeBigLs(k);
            }
          });
        }
        st.hydrated = true;
        st.restored = restored;
        if (restored.length) {
          var last = 0; try { last = Number(sessionStorage.getItem("IH_DUR_RELOAD")) || 0; } catch (_e) {}
          if (now() - last > 120000) {
            try { sessionStorage.setItem("IH_DUR_RELOAD", String(now())); } catch (_e) {}
            try { console.warn("[ihDurable] restored " + restored.length + " keys from durable copy; reloading once."); } catch (_e) {}
            setTimeout(function () { try { location.reload(); } catch (_e) {} }, 150);
          }
        }
        askPersist();
      });
    }).catch(function (e) { st.hydrated = true; st.error = String(e && e.message || e); });
    return hydrateP;
  }

  function askPersist() {
    try {
      if (navigator.storage && navigator.storage.persisted) {
        navigator.storage.persisted().then(function (p) {
          st.persisted = !!p;
          if (!p && navigator.storage.persist) navigator.storage.persist().then(function (g) { st.persisted = !!g; }).catch(function () {});
        }).catch(function () {});
      }
    } catch (_e) {}
  }
  try {
    var once = function () { askPersist(); document.removeEventListener("click", once, true); document.removeEventListener("touchend", once, true); };
    document.addEventListener("click", once, true); document.addEventListener("touchend", once, true);
  } catch (_e) {}

   
  function mirrorBatch(b) {
    if (!b || !b.id) return;
    var pend = pendingDeletes(); if (pend[String(b.id)]) { delete pend[String(b.id)]; savePendingDeletes(pend); }
    ledgerQ[b.id] = b;
    if (!ledgerTimer) ledgerTimer = setTimeout(flushLedger, 1500);
  }
  function mirrorMeta(meta) { metaQ = meta; if (!ledgerTimer) ledgerTimer = setTimeout(flushLedger, 1500); }
  function flushLedger() {
    if (ledgerFlushP) return ledgerFlushP.then(function (ok) { return ok && (Object.keys(ledgerQ).length || metaQ) ? flushLedger() : ok; });
    ledgerFlushP = flushLedgerNow();
    ledgerFlushP.then(function () { ledgerFlushP = null; }, function () { ledgerFlushP = null; });
    return ledgerFlushP;
  }
  function flushLedgerNow() {
    ledgerTimer = null;
    var q = ledgerQ, m = metaQ; ledgerQ = {}; metaQ = null;
    var ids = Object.keys(q); if (!ids.length && !m) return Promise.resolve(true);
    return tx(["ledger", "meta"], "readwrite", function (t) {
      var s = t.objectStore("ledger"); ids.forEach(function (id) { s.put(q[id]); });
      if (m) t.objectStore("meta").put(m, "ledgerMeta");
    }).then(function (ok) { if (!ok) { ids.forEach(function (id) { if (!ledgerQ[id]) ledgerQ[id] = q[id]; }); if (m && !metaQ) metaQ = m; } else st.lastFlushAt = now(); return !!ok; });
  }
   
  function deleteBatches(ids) {
    ids = (ids || []).filter(Boolean);
    ids.forEach(function (id) { delete ledgerQ[id]; });
    if (!ids.length) return Promise.resolve(true);
    var pend = pendingDeletes(); ids.forEach(function (id) { pend[String(id)] = 1; }); savePendingDeletes(pend);
    var step = function (from) {
      if (from >= ids.length) return Promise.resolve(true);
      var part = ids.slice(from, from + 200);
      return tx(["ledger"], "readwrite", function (t) { var s = t.objectStore("ledger"); part.forEach(function (id) { s.delete(id); }); }).then(function (ok) { return ok ? step(from + 200) : false; });
    };
    return step(0).then(function (ok) { if (ok) { var p2 = pendingDeletes(); ids.forEach(function (id) { delete p2[String(id)]; }); savePendingDeletes(p2); return countLedger().then(function () { return true; }); } return false; });
  }
   
  function countLedger() {
    return tx(["ledger"], "readonly", function (t) { return reqP(t.objectStore("ledger").count()); }).then(function (n) { if (n != null) st.ledgerMirror = Number(n) || 0; });
  }
  function written(ok) { if (!ok) throw new Error("The second copy of the learner's runs could not be written."); }
