/* PART of index.html. Inside installIHOmega, piece 12 of 12. */
  window.renderConfigsPanel = function () {
    const panel = document.getElementById("trackerAnalyticsPanel");
    try {
       
      if (panel && panel.querySelector(".ihom-info-overlay.open")) return;
      const detailsState = captureDetailsState(panel);
      const pageY = window.scrollY || window.pageYOffset || 0;
      const panelScrollTop = panel ? panel.scrollTop : 0;
      if (typeof prevRender === "function") prevRender.apply(this, arguments);
      if (!panel) return;
      let dashboardHost = panel.querySelector("#ihomDashboardHost");
      if (!dashboardHost) {
        dashboardHost = document.createElement("div"); dashboardHost.id = "ihomDashboardHost";
        panel.insertBefore(dashboardHost, panel.firstChild);
      }
      dashboardHost.innerHTML = render();
      restoreDetailsState(panel, detailsState);
      const legacyDetails = panel.querySelector("#ihLegacyLedgerDetails");
      if (legacyDetails && legacyDetails.open && window.ihLegacyLedgerEnsureLoaded) window.ihLegacyLedgerEnsureLoaded(legacyDetails, false);
      ensureLearnerInfoButtons(panel);
      panel.scrollTop = panelScrollTop;
      if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(() => { try { window.scrollTo(window.scrollX || 0, pageY); } catch (_e) {} });
    } catch (e) { noteError("OMEGA render: " + String(e && e.message || e), "omega"); }
  };

   

  window.ihOmega = { copyText: async (btn, text) => {
    const label = btn.dataset.label || (btn.dataset.label = btn.textContent);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
      else { const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); if (!ok) throw new Error("copy refused"); }
      btn.textContent = "Copied";
    } catch (_copy) { btn.textContent = "Copy failed"; }
    setTimeout(() => { btn.textContent = label; }, 2000);
  }, version: VERSION, state: () => S, learnerReport: ihLearnerChangeReport, run: runJob, recoverHistory: recoverHistoricalLedger, recoveryState: () => window.__ihOmegaHistoricalRecoveryState || null, tick, render, calibrate, refitCalibration, catchUpSettle, storageGuard, hardcodePack, onCapture, memPredict, resolveTeam, labRows, checkEra, showInfo, closeInfo, rememberSection: (key, isOpen) => { sectionOpen[String(key)] = !!isOpen; }, setLevel: (n) => { const lv = clamp(Number(n) || 1, 1, 3); if (lv === S.level) return; S.level = lv; log("Autopilot level set to " + S.level + "."); saveNow(); refreshUi(); }, _internals: { Walk, evalTheta, loadFacts, fixtureUt, runLab, runNow: function () { return runJob(true); }, watchdog, playRows, histEventRow, histBatchKey } };

   
  /* learner settlement is scheduled in its own right: every five minutes and when the app comes back to the front, whether or not the omega job/boot finished (catchUpSettle itself waits for the records and throttles) */
  setInterval(function () { try { catchUpSettle(false); } catch (_e) {} }, 300000);
  try { document.addEventListener("visibilitychange", function () { if (!document.hidden) { try { catchUpSettle(false); } catch (_e) {} } }); } catch (_e) {}
  (function boot() {
    let tries = 0;
    const iv = setInterval(() => {
      tries++;
if (tries > 120 && tries % 20) return;
if (alReady()) {
clearInterval(iv);
{
          Promise.resolve(window.ihDurable && window.ihDurable.ready ? window.ihDurable.ready() : true).catch(() => false).then(() => {
            try { FB = null; loadFacts(true); checkEra(); } catch (_e) {}
            const historyRecovery = recoverHistoricalLedger();
            setTimeout(() => { try { tick(); } catch (_e) {} }, 20000);
            historyRecovery.catch(e => ({ broken: String(e && e.message || e) })).then(recovery => {
try {
window.__ihOmegaHistoricalRecoveryState = recovery && recovery.broken ? { status: "ERROR", error: recovery.broken } : histRecoverySummary(recovery); if (recovery && Number(recovery.pendingBeforeRun) > 0) { FB = null; loadFacts(true); S.lab.lastSig = ""; } refreshUi(true); } catch (_e) {}
            });
            setInterval(tick, 60000);
            document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
          });
        }
      }
    }, 500);
  })();
})();

