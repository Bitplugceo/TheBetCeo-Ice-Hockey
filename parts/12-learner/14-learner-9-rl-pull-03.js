/* PART of index.html. Inside installIHAutonomousLearner, piece 9 of 16. */
  async function ihRLTomb(ids) {
    if (!ids || !ids.length || !ihRLEligible()) return;
    for (let i = 0; i < ids.length; i += 200) { try { await ihRLReq("POST", "delete", "", JSON.stringify({ ids: ids.slice(i, i + 200) })); } catch (_e) {} }
  }
  function ihRLStart() {
    if (ihRL.started) return;
    ihRL.started = true;
    if (window.IH_SHADOW) return;
    setInterval(function () { if (!document.hidden) ihRLPull(false); }, 120000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) ihRLPull(false); else if (ihRL.q.size && ihRLOn()) ihRLFlush(); });
    setTimeout(function () { ihRLPull(true); }, 6000);
  }
  setTimeout(ihRLStart, 12000);
  /* Design: The whole-slate run starts from what was already learnt; nothing is learnt twice. */
  var IH_LB_LS = /^(IH_OMEGA_STATE_V1|IH_GOD_AUTONOMY_V1|IH_BRAIN_V2|IH_VERIFIED_TUNINGS|IH_CALIBRATION_METRICS|IH_EDGELAB_RELEASE_ALL_V1|IH_EDGELAB_RELEASE_SCOPES_V1|IH_EL_SETTINGS_V1|IH_EL_ALERTED)$/;
  var IH_LB_RETIRE_MS = 120 * 86400000, ihLBOut = null;
  function ihLBRank(b) {
    const ms = Array.isArray(b.markets) ? b.markets : [];
    return [b.eventDateMs && b.capturedAtMs && b.capturedAtMs < b.eventDateMs ? 1 : 0, ms.some(ihALHasLine) ? 1 : 0, ms.filter((m) => m && m.result).length, Number(b.capturedAtMs) || 0];
  }
  function ihLBBetter(a, b) { const x = ihLBRank(a), y = ihLBRank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i]; return String(a.id) > String(b.id); }
  function ihLBSelect(batches, now) {
    const best = new Map(), keep = [], left = [];
    batches.forEach((b) => {
      if (!b || !b.id || !Array.isArray(b.markets)) return;
      const t = Number(b.eventDateMs || b.capturedAtMs || 0);
      if (t > 0 && now - t > IH_LB_RETIRE_MS) return;
      if (b.source || !b.eventKey) { keep.push(b); return; }
      const k = String(b.league || "") + "|" + String(b.eventKey), cur = best.get(k);
      if (!cur) best.set(k, b); else if (ihLBBetter(b, cur)) { left.push(cur); best.set(k, b); } else left.push(b);
    });
    return { keep: keep.concat(Array.from(best.values())), left: left };
  }
  window.ihLearnerBase = {
    lsPattern: IH_LB_LS.source,
    restore: async function (base) {
      await ihALInit();
      if (base && base.meta && typeof base.meta === "object") { ihALMergeMeta(base.meta); ihALSaveMeta(); }
      if (base && base.seen && typeof base.seen === "object") ihRLSeenSave(Object.assign({}, base.seen, ihRLSeen()));
      ihRL.skip = base && base.skip && typeof base.skip === "object" ? base.skip : {};
      return { meta: !!(base && base.meta), seen: Object.keys(ihRLSeen()).length, skip: Object.keys(ihRL.skip).length };
    },
    addBatches: async function (rows) {
      await ihALInit();
      const have = new Map(g_ihAL.batches.map((b) => [b && b.id, b])), intern = new Map(), stats = { added: 0, merged: 0, markets: 0, results: 0, bad: 0, cloud: true };
      (Array.isArray(rows) ? rows : []).forEach((r) => { try { ihALMergeIncoming(r, have, intern, null, stats); } catch (_m) { stats.bad++; } });
      return stats;
    },
    finishLoad: function () {
      ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty();
      let repaired = 0; try { repaired = ihALRepairLegacyIdentity(); } catch (_lr) {}
      return { batches: g_ihAL.batches.length, repaired: repaired };
    },
    train: async function () {
      const before = g_ihAL.lastTrainingAt, t0 = Date.now();
      while (Date.now() - t0 < 300000) {
        await ihALTrainAll(true);
        if (g_ihAL.lastTrainingAt && g_ihAL.lastTrainingAt !== before && !ihALTrainingBusy) break;
        await new Promise((r) => setTimeout(r, 4000));
      }
      const sm = g_ihAL.lastTrainingSummary || {};
      return { trainedAt: g_ihAL.lastTrainingAt || null, status: sm.status || null, eligibleRows: sm.eligibleRows != null ? sm.eligibleRows : null, ms: Date.now() - t0 };
    },
    prepareExport: function () {
      const sel = ihLBSelect(g_ihAL.batches, Date.now()), up = {}, seen = ihRLSeen(), skip = Object.assign({}, ihRL.skip || {});
      sel.left.forEach((b) => { skip[b.id] = Number(seen[b.id]) || Date.now(); });
      sel.keep.forEach((b) => { delete skip[b.id]; });
      const ls = {};
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (IH_LB_LS.test(k)) { const v = localStorage.getItem(k); if (v && v.length < 3000000) ls[k] = v; } } } catch (_l) {}
      ihLBOut = sel.keep;
      return { v: 1, kind: "ih-learner-base", at: Date.now(), n: sel.keep.length, left: sel.left.length, meta: ihALMetaObject(), seen: seen, skip: skip, ls: ls };
    },
    exportChunk: function (i, n) { return JSON.stringify((ihLBOut || []).slice(i, i + n)); }
  };
