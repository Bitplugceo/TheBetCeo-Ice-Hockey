/* PART of index.html. Inside ihDurableInstall, piece 1 of 2. */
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
