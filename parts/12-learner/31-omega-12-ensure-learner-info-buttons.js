/* PART of index.html. Inside installIHOmega, piece 12 of 12. */
  let uiT = 0;
  function refreshUi(throttle) {
    try {
      if (document.querySelector(".ihom-info-overlay.open")) return;
      if (document.hidden) return;
      if (throttle && nowMs() - uiT < (((S.job && S.job.running) || settleBusy) ? 8000 : 700)) return;
      uiT = nowMs();
      if (document.querySelector(".ihom") && typeof window.renderConfigsPanel === "function") window.renderConfigsPanel();
    } catch (_e) {}
  }
  function captureDetailsState(panel) {
    const state = Object.create(null), counts = Object.create(null);
    if (!panel) return state;
    Array.from(panel.querySelectorAll("details")).forEach((el, index) => {
      let key;
      if (el.id) key = "id:" + el.id;
      else if (el.dataset && el.dataset.section) key = "section:" + el.dataset.section;
      else {
        const summary = el.querySelector("summary");
        const label = String(summary ? summary.textContent : "details").replace(/\s+/g, " ").trim();
        counts[label] = (counts[label] || 0) + 1;
        key = "summary:" + label + "#" + counts[label];
      }
      state[key] = !!el.open;
    });
    return state;
  }
  function restoreDetailsState(panel, state) {
    if (!panel || !state) return;
    const counts = Object.create(null);
    Array.from(panel.querySelectorAll("details")).forEach((el) => {
      let key;
      if (el.id) key = "id:" + el.id;
      else if (el.dataset && el.dataset.section) key = "section:" + el.dataset.section;
      else {
        const summary = el.querySelector("summary");
        const label = String(summary ? summary.textContent : "details").replace(/\s+/g, " ").trim();
        counts[label] = (counts[label] || 0) + 1;
        key = "summary:" + label + "#" + counts[label];
      }
      if (Object.prototype.hasOwnProperty.call(state, key)) el.open = state[key];
    });
  }
  function ensureLearnerInfoButtons(panel) {
    if (!panel) return;
    const selector = ".ihal-card,.ihal-stat,.ihal-hero,.ihal-notice,.ihbr .hero,.ihbr .k,.ihbr .sec";
    Array.from(panel.querySelectorAll(selector)).forEach((card) => {
      if (card.querySelector(":scope > .ihom-info-auto") || card.querySelector(":scope > .ihom-info-btn") || card.querySelector(":scope > summary > .ihom-info-auto")) return;
      const heading = card.querySelector(".ihal-card-title,.ihal-stat .label,.ihal-overline,.ihbr .sec > h3,.ihbr .hero h2,.ihbr .k span:first-child,h2,h3,strong,b") || card.querySelector(".ihal-stat .sub,.ihal-card-sub,.ihal-intro,.muted");
      let label = String(heading ? heading.textContent : "Section information").replace(/\s+/g, " ").trim();
      if (!label) label = "Section information";
      label = label.slice(0, 110);
      const keyBase = "learner_info_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 64);
      
      const descNode = card.querySelector(".ihal-card-sub,.ihal-stat .sub,.ihal-intro,.ihal-note,.ihbr .muted,p") || (card.classList.contains("ihal-notice") ? card : null);
      const desc = String(descNode ? descNode.textContent : "").replace(/\s+/g, " ").trim().slice(0, 650);
const key = (keyBase || "learner_info_section") + "_" + (Array.from(label + "|" + desc).reduce((h, c) => (h * 31 + c.codePointAt(0)) | 0, 0) >>> 0).toString(36);
      INFO[key] = {
        title: label + " — information",
        body: "<p>" + esc(desc || ("This panel presents learner or backtester information for “" + label + "”.")) + "</p><p>Use the displayed counts, validation state and evidence together. These diagnostics are descriptive; they do not guarantee future prediction outcomes. Opening this help does not change engine settings or stored results.</p>"
      };
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ihom-info-auto";
      button.textContent = "ℹ️";
      button.setAttribute("aria-label", "Information about " + label);
      button.setAttribute("title", "Information about " + label);
      button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        showInfo(key);
      });
      const directSummary = card.matches("details") ? card.querySelector(":scope > summary") : null;
      if (directSummary) {
         
        directSummary.appendChild(button);
      } else {
        card.insertBefore(button, card.firstChild);
      }
    });
  }
  const prevRender = window.renderConfigsPanel;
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

