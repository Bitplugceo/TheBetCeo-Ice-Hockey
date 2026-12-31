/* PART of index.html. Inside installIHAutonomousLearner, piece 15 of 16. */
  function ihBrRepairLegacyActuals() {
    let fixed = 0; const touched = [];
    g_ihAL.batches.forEach((b) => {
      if (!b || b.source !== "legacy-tracker-import" || !b.markets || !b.markets[0]) return;
      const m = b.markets[0], mk = String(m.marketKey || "").toLowerCase();
      if (!/^(q[1-4]|h2)$/.test(mk)) return;
      const orig = b.sourceSnapshots && b.sourceSnapshots.legacyTrackedPick; if (!orig) return;
      const nv = ihALLegacyActualValue(orig, mk, b.roleA);
      if (nv != null && nv !== m.actualValue) { m.actualValueBeforeRepair = m.actualValue; m.actualValue = nv; fixed++; touched.push(b); }
    });
    if (fixed) { ihALInvalidateCaches(true); touched.forEach((b) => ihALSaveBatch(b)); ihALSaveMeta(); ihBrLog("Repaired " + fixed + " legacy period actual values (old parser kept one team's goals instead of the combined total)."); ihBrSave(); }
    return fixed;
  }
  function ihBrCapAudit() {
    const live = g_ihAL.batches.filter((b) => b && !b.source), day = Date.now() - 864e5;
    const mk = live.reduce((a, b) => a + (b.markets || []).length, 0), np = live.reduce((a, b) => a + (b.markets || []).filter((m) => m.decision === "NO PLAY").length, 0);
    return { runs: live.length, events: new Set(live.map((b) => b.eventKey)).size, markets: mk, noPlay: np, last24: live.filter((b) => b.capturedAtMs >= day).length,
      parlay: live.filter((b) => b.origin === "auto_parlay").length, preKick: live.filter((b) => b.eventIdVerified && b.eventDateMs && b.capturedAtMs < b.eventDateMs).length,
      last: live.reduce((m, b) => Math.max(m, b.capturedAtMs || 0), 0), legacy: g_ihAL.batches.length - live.length };
  }
  window.ihBrain = { run: ihBrRun, state: ihBr, render: ihBrRender, repair: ihBrRepairLegacyActuals };
  window.__ihLegacyLedgerRenderCache = window.__ihLegacyLedgerRenderCache || { html: null, revision: -1, promise: null };
  window.ihLegacyLedgerEnsureLoaded = function (details, force) {
    const d = details || document.getElementById("ihLegacyLedgerDetails");
    const currentHost = () => document.getElementById("ihLegacyLedgerContent");
    let host = currentHost();
    if (!host) return Promise.resolve(false);
    if (!force && (!d || d.open !== true)) return Promise.resolve(false);
    const cache = window.__ihLegacyLedgerRenderCache;
    const revision = Number(window.__ihLegacyLedgerRevision) || 0;
    const attach = () => {
      const liveHost = currentHost();
      if (!liveHost || !liveHost.isConnected) return false;
      const nowRevision = Number(window.__ihLegacyLedgerRevision) || 0;
      if (cache.html == null || cache.revision !== nowRevision) {
        cache.html = ihRenderLearnerPage();
        cache.revision = nowRevision;
      }
      liveHost.innerHTML = cache.html;
      liveHost.dataset.loaded = "1"; liveHost.dataset.loading = "0";
      liveHost.removeAttribute("aria-busy");
      return true;
    };
    if (host.dataset.loaded === "1" && cache.revision === revision) return Promise.resolve(true);
    if (cache.promise) return cache.promise.then(() => attach()).catch(() => false);
    host.dataset.loading = "1"; host.setAttribute("aria-busy", "true");
    cache.promise = Promise.resolve(window.__ihALBridge && window.__ihALBridge.init ? window.__ihALBridge.init() : null)
      .then(() => new Promise((resolve) => {
        const defer = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (fn) => setTimeout(fn, 0);
        defer(() => { try { resolve(attach()); } catch (e) {
          const liveHost = currentHost();
          if (liveHost) { liveHost.textContent = "Legacy ledger failed to render: " + String(e && e.message || e); liveHost.dataset.loading = "0"; liveHost.removeAttribute("aria-busy"); }
          resolve(false);
        }});
      }))
      .finally(() => { cache.promise = null; });
    return cache.promise;
  };
  window.renderConfigsPanel = function () {
    const panel = document.getElementById("trackerAnalyticsPanel"); if (!panel) return;
    try { if (typeof syncTrackerModalView === "function") syncTrackerModalView(); } catch (_e) {}
    try { panel.classList.remove("tracker-hidden"); } catch (_e) {} if (panel.style) panel.style.display = "block";
    panel.innerHTML = ihBrRender() + '<details id="ihLegacyLedgerDetails" style="margin-top:12px;border:1px solid #2e4a7a;background:#0f172a" ontoggle="if(this.open&&window.ihLegacyLedgerEnsureLoaded)window.ihLegacyLedgerEnsureLoaded(this,false)"><summary style="color:#7dd3fc;padding:12px 10px;min-height:46px;display:flex;align-items:center;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent">Full learning ledger (results, history and export)</summary><div id="ihLegacyLedgerContent" style="padding:8px 0">Open to load the full legacy ledger.</div></details>';
  };
   
  function ihBrTick() { try { if (!g_ihAL.batches.length || ihBrBusy) return; if (window.ihHeavy.busy() && window.ihHeavy.owner() !== "brain") return; const __rev = Number(window.__ihLegacyLedgerRevision) || 0, __now = Date.now(); if (!ihBr.run.running && __rev === ihBrLastRev && __now - ihBrLastFpAt < 300000) return; ihBrLastRev = __rev; ihBrLastFpAt = __now;
const sig = ihoHash(JSON.stringify(ihBrRows().map(({ batch: b, market: m }) => [ b.eventKey, b.eventDateMs, b.capturedAtMs, b.teamAName, b.teamBName, b.league, b.competitionId, m.marketKey, m.side, m.decision, m.result, m.actualValue, m.line, m.edge, m.baseThreshold, m.confidence, m.configFingerprint, m.modelVersion, m.appliedCorrection ]))) + "|" + ihBrEngineFp().fp; if (ihBr.run.running || sig !== ihBr.sigFull) { ihBr.sigFull = sig; ihBrRun(false); } } catch (_e) {} }
  setTimeout(function () { ihALInit().then(function () { setTimeout(function () { try { ihBrRepairLegacyActuals(); } catch (_e) {} ihBrTick(); }, 3500); setInterval(ihBrTick, 60000); }); }, 0);

   
  window.__ihALHardcodedDefaults = IH_AL_HARDCODED_DEFAULTS;
  ihALInit().then(() => {
    if (ihALPendingWrites.length) {
      const pending = ihALPendingWrites.splice(0);
      pending.forEach((b) => ihALPutBatch(b));
    }
    if (g_ihAL.batches.length) { ihALScheduleTraining(); }
    ihALScheduleLegacyMigration();
  });
})();

