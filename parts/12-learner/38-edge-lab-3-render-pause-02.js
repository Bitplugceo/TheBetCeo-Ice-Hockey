/* PART of index.html. Inside ihEdgeLabModule, piece 3 of 3. */
  function render() {
    var body = $("elBody"); if (!body) return;
    var tabs = $("elTabs"); if (tabs) Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("on", b.getAttribute("data-t") === tab); });
    var html = "";
    try {
      var ext = extraTabs.filter(function (t) { return t.id === tab; })[0];
      html = ext ? ext.fn() : tab === "clv" ? renderClv() : tab === "rec" ? renderRecords() : tab === "cal" ? renderCal() : renderPause();
    }
    catch (e) { html = '<div class="el-card"><p class="el-p">Could not build this view: ' + esc(e && e.message || e) + "</p></div>"; }
    body.innerHTML = html;
    try { var ext2 = extraTabs.filter(function (t) { return t.id === tab; })[0]; if (ext2 && ext2.after) ext2.after(body); } catch (_ea) {}
    var cn = $("elCapNow"); if (cn) cn.onclick = async function () { cn.disabled = true; cn.textContent = "Capturing…"; try { await captureClosing(); } catch (e) {} render(); };
  }
  function ensureOverlay() {
    var el = $("ihEdgeLab"); if (el) return el;
    el = document.createElement("div"); el.id = "ihEdgeLab"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="el-head"><span class="el-title">📈 Edge Lab</span><button type="button" class="el-x" id="elClose">✕</button></div>' +
      '<div class="el-tabs" id="elTabs"></div>' +
      '<div class="el-body" id="elBody"></div>';
    document.body.appendChild(el);
    buildTabs();
    $("elClose").addEventListener("click", close);
    $("elTabs").addEventListener("click", function (e) { var t = e.target && e.target.getAttribute && e.target.getAttribute("data-t"); if (t) { tab = t; render(); var b = $("elBody"); if (b) b.scrollTop = 0; } });
    return el;
  }
  function open(which) {
if (which) tab = [ "clv", "rec", "cal", "pause" ].includes(which) || extraTabs.some(function(t) { return t.id === which; }) ? which : "clv";
    var el = ensureOverlay(); el.classList.add("open"); el.setAttribute("aria-hidden", "false");
    var b = $("elBody"); if (b) b.innerHTML = '<div class="el-card"><p class="el-p">Loading…</p></div>';
    setTimeout(render, 30);
  }
  function close() { var el = $("ihEdgeLab"); if (el) { el.classList.remove("open"); el.setAttribute("aria-hidden", "true"); } }
  window.ihEdgeLab = {
    open: open, close: close, refresh: render, pauseFor: pauseFor, scopes: scopes, captureNow: captureClosing, config: CFG,
    releaseAll: releaseAll, releaseEpoch: releaseEpoch,
    registerTab: registerTab,
    setAsyncRefresher: function (fn) { asyncRefresher = fn; },
    scopeSig: scopeSig, setScopeCache: function (map, sig) { scopeCache = { sig: sig || scopeSig(), at: Date.now(), map: map, good: true }; },
    helpers: { num: num, lc: lc, esc: esc, pct: pct, fx: fx, sgn: sgn, cls: cls, table: table, label: label, tally: tally, ledgerRows: ledgerRows, alState: alState, calibration: calibration, clvData: clvData, clvField: CLV_FIELD, clvSwap: CLV_SWAP, pickSide: pickSide, sideDir: sideDir, parseLines: parseLines, loadEvent: loadEvent, wilson: wilson, groupBy: groupBy },
    _pure: { trialOf: trialOf, trials: trials, TRIAL: TRIAL, ledgerRows: ledgerRows, ownRows: ownRows, tally: tally, wilson: wilson, replayScope: replayScope, computeScopes: computeScopes, calibration: calibration, triggerCheck: triggerCheck, recoverCheck: recoverCheck, pct: pct, label: label, winReset: winReset, winPush: winPush, triggerFromState: triggerFromState, DAY: DAY }
  };
  window.ihApplyAutoPauseGate = applyGate;
  window.ihEdgeLabReleaseAll = function () { return window.ihEdgeLab.releaseAll(); };
  if (typeof document !== "undefined") {
    var wire = function () {
      var btn = $("trackerEdgeLabBtn"); if (btn) btn.addEventListener("click", function () { open(); });
      document.addEventListener("click", function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest("[data-ihRelOpen]")) { relChooserOpen = true; relMsg = ""; render(); return; }
        if (t.closest("[data-ihRelClose]")) { relChooserOpen = false; relMsg = ""; render(); return; }
        if (t.closest("[data-ihRelAll]")) { releaseAll(); relChooserOpen = false; relMsg = "Released every paused market. All pause counters restarted from zero."; render(); return; }
        var rb = t.closest("[data-ihRelScope]");
        if (rb) {
          var key = rb.getAttribute("data-ihRelScope") || "";
          releaseScope(key);
          var tr = rb.closest ? rb.closest("tr") : null;
          var lbl = tr && tr.cells && tr.cells[0] ? tr.cells[0].textContent : key;
          relMsg = "Released " + lbl + ". It is back in play and its pause counter restarted from zero.";
          render();
        }
      });
      setTimeout(function () { try { if (typeof window.ihIdle === "function") window.ihIdle(function () { scopes(false); }, 0); } catch (e) {} }, 20000);
      setTimeout(function () { if (!window.ihBgOk || window.ihBgOk()) captureClosing(); }, 30000);
      setInterval(function () { if (!window.ihBgOk || window.ihBgOk()) captureClosing(); }, 90000);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(function () { if (!window.ihBgOk || window.ihBgOk()) captureClosing(); }, 12000); });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
  }
})();
