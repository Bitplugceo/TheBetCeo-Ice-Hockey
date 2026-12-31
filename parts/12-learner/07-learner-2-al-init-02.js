/* PART of index.html. Inside installIHAutonomousLearner, piece 2 of 16. */
  async function ihALPurgeUnsettled(dropFn) {
     
    const touched = new Set(); let marked = 0, noPlayMarked = 0;
    g_ihAL.batches.forEach((b) => {
      if (!b || !Array.isArray(b.markets)) return;
      b.markets.forEach((m) => {
        if (m && !m.result && !m.quarantined && dropFn(b, m)) {
          m.quarantined = true; marked++; if (String(m.decision || "") !== "PLAY") noPlayMarked++;
          if (!m.settlementNote) m.settlementNote = "Quarantined: no result obtainable from the feed.";
          touched.add(b);
        }
      });
    });
    touched.forEach((b) => { ihALRecomputeBatch(b); ihALSaveBatch(b); });
    if (marked) { g_ihAL.lastNotice = "Quarantined " + marked + " unsettleable market(s) (" + noPlayMarked + " NO PLAY). Kept, not deleted."; ihALInvalidateCaches(true); ihALSaveMeta(); ihALNotify(); }
    return { markets: marked, noPlay: noPlayMarked, batchesDeleted: 0, batchesTrimmed: touched.size };
  }
  
  function ihALEstimateBatchBytes(batch) {
    


    if (!batch || typeof batch !== "object") return 1024;
try { const j = JSON.stringify(batch); if (j) return Math.max(1024, Math.ceil(j.length * 1.7)); } catch (_eSize) {}
let units = 1800;
    const addText = (v, scale) => { if (typeof v === "string") units += Math.min(v.length, 12000) * (scale || 1); };
    [batch.id, batch.eventId, batch.eventKey, batch.league, batch.teamAName, batch.teamBName,
      batch.homeTeam, batch.awayTeam, batch.capturedAt, batch.eventDate].forEach((v) => addText(v, 1));
    const source = batch.sourceSnapshots || {};
    Object.keys(source).slice(0, 40).forEach((k) => {
      units += 80;
      const v = source[k];
      if (Array.isArray(v)) {
        units += Math.min(v.length, 160) * 100;
        v.slice(0, 160).forEach((r) => { if (r && typeof r === "object") { addText(r.label, 1); addText(r.value, 1); } });
      } else if (v && typeof v === "object") units += Math.min(Object.keys(v).length, 220) * 60;
      else addText(v, 1);
    });
    (Array.isArray(batch.markets) ? batch.markets : []).forEach((m) => {
      units += 1000;
      if (!m || typeof m !== "object") return;
      [m.marketKey, m.marketName, m.pick, m.originalPick, m.reason, m.settlementNote, m.modelVersion].forEach((v) => addText(v, 1));
      const f = m.features;
      if (f && typeof f === "object") {
        const keys = Object.keys(f).slice(0, 160);
        units += keys.length * 70;
        keys.forEach((k) => { const v = f[k]; if (typeof v === "string") addText(v, 1); else if (Array.isArray(v)) units += Math.min(v.length, 60) * 12; else if (v && typeof v === "object") units += Math.min(Object.keys(v).length, 120) * 18; });
      }
    });
    return Math.max(1024, Math.ceil(units * 1.7));
  }
  function ihALRefreshSizeEstimate() {
    if (!ihALSizeEstimateDirty) return;
    try {
      const next = new Map();
      let total = 0;
      g_ihAL.batches.forEach((b) => {
        if (!b || !b.id) return;
const estimate = Math.max(1024, ihALEstimateBatchBytes(b));
        b.__ihALApproxBytes = estimate;
        next.set(b.id, estimate);
        total += estimate;
      });
      ihALApproxBytesById = next;
      g_ihAL.storageBytesEstimate = total;
      ihALSizeEstimateDirty = false;
    } catch (_e) { g_ihAL.storageBytesEstimate = 0; }
  }
  function ihALUpdateBatchSizeEstimate(batch) {
    if (ihALSizeEstimateDirty) return; /* Design: the size of all records is measured when the Configs page shows it, not after every change */
    if (!batch || !batch.id) return;
    const oldBytes = Number(ihALApproxBytesById.get(batch.id)) || 0;
    const nextBytes = ihALEstimateBatchBytes(batch);
    batch.__ihALApproxBytes = nextBytes;
    ihALApproxBytesById.set(batch.id, nextBytes);
    g_ihAL.storageBytesEstimate = Math.max(0, Number(g_ihAL.storageBytesEstimate) - oldBytes + nextBytes);
  }
  function ihALNotify() {
    window.__ihLegacyLedgerRevision = (Number(window.__ihLegacyLedgerRevision) || 0) + 1;
    ihALInvalidateCaches(false);
    if (typeof renderConfigsPanel === "function" && typeof isTrackerConfigsView === "function" && isTrackerConfigsView()) {
      try { renderConfigsPanel(); } catch (_e) {}
    }
  }
  let ihALUnread = 0;
  function ihALNotRead(resolve) {
    ihALUnread++; g_ihAL.dbStatus = "IndexedDB read failed; what stands there is kept";
    g_ihAL.fallbackWarning = "The learner's storage could not be read. Nothing in it is changed; it is read again by itself.";
    const db = ihALDB; ihALDB = null; try { if (db) { db.onclose = null; db.close(); } } catch (_e) {}
    ihALNotify(); resolve(false);
    if (ihALUnread < 6) setTimeout(function () { ihALInitPromise = null; ihALInit(); }, 3000 * ihALUnread);
  }
