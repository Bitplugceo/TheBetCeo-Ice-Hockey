/* PART of index.html. Inside installIHAutonomousLearner, piece 2 of 16. */
  function ihALPutBatch(batch) {
    if (!batch || !batch.id) return Promise.resolve(false);
    if (batch.__ihALApproxBytes) { if (!ihALSizeEstimateDirty && ihALApproxBytesById.has(batch.id)) ihALUpdateBatchSizeEstimate(batch); else delete batch.__ihALApproxBytes; } /* it changed, so its size is measured again */
    try { if (window.ihDurable) window.ihDurable.mirrorBatch(batch); } catch (_dm) {}
    if (ihALDB) {

      return new Promise((resolve) => {
        ihALPutQueue.push({ batch, resolve });
        if (ihALPutScheduled) return;
        ihALPutScheduled = true;
        const run = () => {
          const items = ihALPutQueue.splice(0, 100);
          if (!items.length) { ihALPutScheduled = false; return Promise.resolve(); }
          return new Promise((done) => {
            const db = ihALDB;
            const fin = (ok) => { if (!ok) items.forEach((i) => ihALLost.add(i.batch.id)); items.forEach((i) => i.resolve(ok)); done(); };
            if (!db) { fin(false); return; }
            try {
              const tx = db.transaction(["batches"], "readwrite"), store = tx.objectStore("batches");
              items.forEach((i) => store.put(i.batch));
              tx.oncomplete = function () { fin(true); };
              tx.onerror = function () { g_ihAL.fallbackWarning = "A batch could not be saved. Export the learner data soon."; fin(false); };
              tx.onabort = function () { fin(false); };
            } catch (_e) { fin(false); if (_e && _e.name === "InvalidStateError") ihALDropped(db); }
          }).then(() => { if (ihALPutQueue.length) return run(); ihALPutScheduled = false; });
        };
        ihALWriteChain = ihALWriteChain.then(run, run);
      });
    }
     
    ihALLost.add(batch.id);
    return new Promise((resolve) => {
      ihALFallbackBatchWriteQueue.delete(batch.id);
      ihALFallbackBatchWriteQueue.set(batch.id, batch);
      ihALFallbackBatchWriteResolvers.push(resolve);
      if (ihALFallbackBatchWriteTimer == null) ihALFallbackBatchWriteTimer = setTimeout(ihALFlushFallbackBatchWrites, 80);
    });
  }
  function ihALSaveBatch(batch) { try { ihRLQueue(batch); } catch (_rq) {} return ihALPutBatch(batch); }
   
  function ihALRecomputeBatch(batch) {
    batch.markets = (Array.isArray(batch.markets) ? batch.markets : []).filter((m) => m && typeof m === "object");
    batch.settledMarketCount = batch.markets.filter((m) => !!m.result).length;
    batch.trainingEligibleCount = batch.markets.filter((m) => ihALRecordPregameEligible(batch, m) && m.actualValue != null).length;
    batch.status = !batch.markets.length ? "NO MARKETS" : batch.markets.every((m) => !!m.result || !!m.settlementNote) ? "SETTLED / REVIEWED" : (batch.settledMarketCount ? "PARTLY SETTLED" : "PENDING");
  }
  async function ihALDeleteBatches(ids, fromServer) {
    const set = new Set((ids || []).filter(Boolean).map(String));
if (!set.size) return 0;
    if (!fromServer) { try { set.forEach((id) => ihRL.q.delete(String(id))); ihRLTomb(Array.from(set)); } catch (_t) {} }
    for (let i = g_ihAL.batches.length - 1; i >= 0; i--) if (g_ihAL.batches[i] && set.has(String(g_ihAL.batches[i].id))) g_ihAL.batches.splice(i, 1);
try {
for (let i = ihALPutQueue.length - 1; i >= 0; i--) if (ihALPutQueue[i] && ihALPutQueue[i].batch && set.has(String(ihALPutQueue[i].batch.id))) { try { ihALPutQueue[i].resolve(false); } catch (_r) {} ihALPutQueue.splice(i, 1); } } catch (_q) {}
    try { for (let i = ihALPendingWrites.length - 1; i >= 0; i--) if (ihALPendingWrites[i] && set.has(String(ihALPendingWrites[i].id))) ihALPendingWrites.splice(i, 1); } catch (_p) {}
    try { set.forEach((id) => ihALFallbackBatchWriteQueue.delete(id)); } catch (_f) {}
    let stored = true;
    const list = Array.from(set); list.forEach((id) => { ihALLost.delete(id); if (!ihALDB) ihALGone.add(String(id)); });
    ihALGoneSave();
    if (ihALDB) {
      const del = () => new Promise((resolve) => {
        const db = ihALDB; if (!db) { resolve(false); return; }
        let i = 0;
        const next = () => {
          if (i >= list.length) { resolve(true); return; }
          const part = list.slice(i, i + 200); i += 200;
          try {
            const tx = db.transaction(["batches"], "readwrite"), store = tx.objectStore("batches");
            part.forEach((id) => store.delete(id));
            /* a deletion the storage refused is remembered for the next save */
            tx.oncomplete = next; tx.onerror = tx.onabort = function () { list.forEach((id) => ihALGone.add(String(id))); ihALGoneSave(); resolve(false); };
          } catch (_e) { list.forEach((id) => ihALGone.add(String(id))); ihALGoneSave(); resolve(false); }
        };
        next();
      });
      ihALWriteChain = ihALWriteChain.then(del, del);
      stored = await ihALWriteChain !== false;
if (stored && list.some(id => ihALGone.has(id))) {
list.forEach(id => ihALGone.delete(id));
try { localStorage.setItem("IH_AL_GONE_V1", JSON.stringify(Array.from(ihALGone))); } catch (_g) {}
}
}
try {
const key = "IH_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", rows = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(rows) && rows.length) localStorage.setItem(key, JSON.stringify(rows.filter(r => r && !set.has(String(r.id)))));
    } catch (_ls) {}
    try { if (window.ihDurable) { await window.ihDurable.flush(); await window.ihDurable.deleteBatches(list); } } catch (_d) {}
    ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty();
    return stored ? set.size : 0;
  }
   
