/* PART of index.html. Inside , piece 1 of 7. */

  var IDB_NAME = "IH_AUTOPARLAY_DB", IDB_STORE = "kv", _idbP = null, _idbLatest = null, _idbT = null, _lsFailed = false;
  function idbOpen() {
    if (_idbP) return _idbP;
    _idbP = Promise.resolve(root.__ihNamespaceMigration).then(function () {
      return new Promise(function (res, rej) {
        try {
          var rq = root.indexedDB.open(IDB_NAME, 1);
          rq.onupgradeneeded = function () { try { rq.result.createObjectStore(IDB_STORE); } catch (e) {} };
          rq.onsuccess = function () { rq.result.onclose = function () { _idbP = null; }; res(rq.result); };
          rq.onerror = function () { rej(rq.error || new Error("IndexedDB open failed")); };
          rq.onblocked = function () { rej(new Error("IndexedDB blocked")); };
        } catch (e) { rej(e); }
      });
    });
    _idbP.catch(function () { _idbP = null; });
    return _idbP;
  }
  function idbPut(json) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(json, LS_KEY);
        tx.oncomplete = function () { res(); };
        tx.onerror = tx.onabort = function () { rej(tx.error || new Error("IndexedDB write failed")); };
      });
    });
  }
  function idbGet() {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var rq = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(LS_KEY);
        rq.onsuccess = function () { res(rq.result == null ? null : rq.result); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }
  var _idbDirty = false, _idbTries = 0;
  function idbFlush() {
    _idbT = null;
    var json = _idbLatest; if (json == null) return;
    idbPut(json).then(function () { if (json === _idbLatest) _idbDirty = false; _idbTries = 0; if (_lsFailed && ctx.lastErr === "Could not save memory (storage full?)") ctx.lastErr = ""; },
      function () { if (_lsFailed) ctx.lastErr = "Could not save memory (storage full?)"; if (!_idbT) _idbT = setTimeout(idbFlush, Math.min(6e4, 2e3 * Math.pow(2, _idbTries++))); });
  }
  function save(keepStamp) {
    var json;
    try { if (!keepStamp) S.savedAt = Date.now(); json = JSON.stringify(S); } catch (e) { return; }
    try { localStorage.setItem(LS_KEY, json); _lsFailed = false; } catch (e) { _lsFailed = true; }
    _idbLatest = json;
    _idbDirty = true; _idbTries = 0;
    if (!_idbT) _idbT = setTimeout(idbFlush, 300);
  }
   
  function hydrateFromIdb() {
    idbGet().then(function (json) {
      if (!json || !S || ctx.running) return;
      var o = null; try { o = JSON.parse(json); } catch (e) { o = null; }
      if (!o || typeof o !== "object" || o.v !== 1 || !(Number(o.savedAt) > Number(S.savedAt || 0))) return;
      S = load(o); S.run.active = false; save(true); render();
    }).catch(function () {});
  }
  root.addEventListener && root.addEventListener("pagehide", function () { try { if (_idbT || _idbDirty) { clearTimeout(_idbT); _idbT = null; idbFlush(); } } catch (e) {} });
  document.addEventListener && document.addEventListener("visibilitychange", function () { try { if (document.visibilityState === "hidden" && (_idbT || _idbDirty)) { clearTimeout(_idbT); _idbT = null; idbFlush(); } } catch (e) {} });

   
  var GRADE_RANK = { "A": 8, "B": 5, "C": 1 };
   
  function gradeRank(g) { var k = typeof ihNormalizeGradeLabel === "function" ? ihNormalizeGradeLabel(g) : String(g || "").trim().toUpperCase(); return GRADE_RANK[k] != null ? GRADE_RANK[k] : (/^A[+-]?$/.test(k) ? 8 : /^B[+-]?$/.test(k) ? 5 : 0); }
   
  function usedLine(p) { var ok = typeof ihStrictFinite === "function" ? ihStrictFinite : fin; return ok(p.displayLineUsed) ? Number(p.displayLineUsed) : (ok(p.line) ? Number(p.line) : NaN); }
   
   
  function isFullPlay(p) {
    if (!p || typeof p !== "object") return false;
    var pk = String(p.pick || "").trim().toUpperCase();
    var dp = String(p.displayPick || p.bufferedPickText || p.pick || "").trim().toUpperCase();
    if (!pk || pk === "NO PLAY" || pk === "NAN" || pk === "—" || pk === "–" || pk === "-") return false;
    if (!dp || dp === "NO PLAY" || dp === "NAN" || dp === "—" || dp === "–" || dp === "-") return false;
    if (/^LEAN\b/.test(pk) || /^LEAN\b/.test(dp) || String(p.recommendationTier || "").toLowerCase() === "lean") return false;
    if (p.fullModel === false || p.projectionOnly === true || p.isShadow === true) return false;
     
    if (String(p.validationStatus || "").toUpperCase() === "ERROR") return false;
    if (!fin(p.winProbability) || !(Number(p.winProbability) > 0 && Number(p.winProbability) <= 1) || fin(p.pushProbability) && !(Number(p.pushProbability) >= 0 && Number(p.pushProbability) < 1)) return false; /* a chance lies between 0 and 1 */
    var mkLine = String(p.marketKey || "").toLowerCase();
    if (mkLine === "winner") return false; /* a winner alone is never played here */
    var ln = usedLine(p);
    if (!isFinite(ln) || (mkLine === "handicap" ? false : ln <= 0)) return false;
    return true;
  }
   
  function strength(p) {
    var w = fin(p.qLo) ? Number(p.qLo) * (1 - (fin(p.pushProbability) ? Number(p.pushProbability) : 0)) : Number(p.winProbability), push = fin(p.pushProbability) ? Number(p.pushProbability) : 0; /* Batch 3: rank on qLo */
        return push >= 0 && push < 1 ? Math.min(1, Math.max(0, w / (1 - push))) : w;
  }
   
  function edgeMult(p) { var e = Math.abs(Number(p.highEdgeMultiple)); return isFinite(e) ? e : 0; }
   
  function cmpPick(a, b) { return (Number(!!b.p.isLock) - Number(!!a.p.isLock)) || (b.s - a.s) || (gradeRank(b.p.confidence) - gradeRank(a.p.confidence)) || (edgeMult(b.p) - edgeMult(a.p)); }
   
