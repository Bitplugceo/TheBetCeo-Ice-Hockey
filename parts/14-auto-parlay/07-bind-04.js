/* PART of index.html. Inside , piece 7 of 7. */
    (function bindLeagueAZ() {
      var az = $("apLeagueAZ"), list = $("apLeagueList"); if (!az || !list) return;
      var dragging = false, lastJ = "";
      function jump(L) { var h = $("apLL_" + L); if (h) { h.style.position = "static"; var top = h.offsetTop; h.style.position = ""; list.scrollTop = top; } }
      function go(y) {
        if (!az.children.length) return;
        var letters = Array.prototype.map.call(az.children, function (b) { return b.dataset.l; }), r = az.getBoundingClientRect(), i = Math.floor((y - r.top) / (r.height / letters.length));
        i = Math.max(0, Math.min(letters.length - 1, i));
        var L = letters[i], k;
        if (!$("apLL_" + L)) {
          for (k = i; k < letters.length && !$("apLL_" + letters[k]); k++);
          if (k >= letters.length) for (k = i; k >= 0 && !$("apLL_" + letters[k]); k--);
          L = letters[k];
        }
        if (L && L !== lastJ) { lastJ = L; jump(L); }
      }
      az.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest("b[data-l]") : null; if (b && !b.classList.contains("off")) jump(b.dataset.l); });
      az.addEventListener("touchstart", function (e) { var t = e.touches && e.touches[0]; if (t) { dragging = true; lastJ = ""; go(t.clientY); } }, { passive: true });
      az.addEventListener("touchmove", function (e) { var t = e.touches && e.touches[0]; if (t && dragging) go(t.clientY); }, { passive: true });
      az.addEventListener("touchend", function () { dragging = false; lastJ = ""; }, { passive: true });
      az.addEventListener("touchcancel", function () { dragging = false; lastJ = ""; }, { passive: true });
      if (window.PointerEvent) {
        az.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; dragging = true; lastJ = ""; try { az.setPointerCapture(e.pointerId); } catch (_e) {} go(e.clientY); }, { passive: true });
        az.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch" && dragging) go(e.clientY); }, { passive: true });
        az.addEventListener("pointerup", function () { dragging = false; lastJ = ""; }, { passive: true });
        az.addEventListener("pointercancel", function () { dragging = false; lastJ = ""; }, { passive: true });
      }
    })();
    $("apLeagueAll").addEventListener("click", function () {
      var boxes = $("apLeagueList").querySelectorAll("input");
      if (!boxes.length) return;
      /* Design: leagues chosen before stay chosen, also when the search hides them. */
      Array.prototype.forEach.call(boxes, function (cb) { cb.checked = true; setLeague(cb.value, true); }); save(); updateLeagueCount();
    });
    $("apLeagueNone").addEventListener("click", function () {
Array.prototype.forEach.call($("apLeagueList").querySelectorAll("input[value]"), function(cb) {
cb.checked = false;
setLeague(cb.value, false);
});
      save(); updateLeagueCount();
    });
    $("apStart").addEventListener("click", function () {
      var resumePending = counts(dayKeyOf(S.cfg.day)).pending > 0;
      runLoop(!resumePending).catch(function (e) { ctx.lastErr = String(e && e.message || e); render(); });
    });
    $("apPause").addEventListener("click", pauseRun);
     
    bindMulti();
    $("apClear").addEventListener("click", clearAll);
    $("apForget").addEventListener("click", forgetAll);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && ctx.running) acquireWake(); });
  }
    


  
  
  
  
  
  

 
  function init() {
    if (!$("apModal") || S) return;
    S = load(); S.run.active = false; save(true);  
    bind(); render();
    root.__ihApShowAllRows = function () { try { ctx.showAllRows = true; render(); } catch (_eShowAll) {} };
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (ePers) {}  
    hydrateFromIdb();
    setInterval(function () { try { var m = $("apModal"); if (m && m.classList.contains("open") && !ctx.running && !document.hidden) { render(); } } catch (e) {} }, 60000);  
  }
/* Design: a tap on a match name opens its full prediction page (shared/match-open.js). */
MatchOpen.start({
  leave: function () { var on = !!(ctx.running || ctx.want); if (on) pauseRun(); var m = $("apModal"), t = $("trackerModal"); if (m && m.classList.contains("open")) closePanel(); if (t && t.classList.contains("open")) $("trackerCloseBtn").click(); return on; },
  busy: function () { return !!(ctx.running || root.__engineRunInProgress); },
  load: async function (x, day) {
    /* the league first, on its own: its change event asks for today's list a moment later, and that list may not come over the one of the match */
    var ls = $("leagueSelect");
    if (!Array.prototype.some.call(ls.options, function (o) { return o.value === x.league; })) await root.ihRenderDayLeagues(day);
    if (ls.value !== x.league) {
      root.__ihParlaySuppressAutoload = true;
      try { ls.value = x.league; ls.dispatchEvent(new Event("input", { bubbles: true })); ls.dispatchEvent(new Event("change", { bubbles: true })); await new Promise(function (r) { setTimeout(r, 200); }); }
      finally { root.__ihParlaySuppressAutoload = false; }
    }
    return ensureFixtures(x.league, day, !(x.id && hasFixture(x.league, x.id)));
  },
  run: function () { $("runBtn").click(); }
});
  root.IHAutoParlay = { saved: function (id) { var b = String(id == null ? "" : id).replace(/^sr:match:/i, ""); return b && (SV.rows[b] || SV.rows["sr:match:" + b]) || null; }, _dayKey: dayKeyOf, _render: function () { render(); }, _book: { preflightLegs: preflightLegs, validateLegs: validateLegs, bookSafe: bookSafe, translateBook: translateBook, displayOddsOf: displayOddsOf, bookSlip: bookSlip, bangCode: bangCode, snapKey: function () { return slipSnapshotKey(makeSlipSnapshot(slipSel())); } }, _state: function () { return S; }, attachSportyBook: apAttachSportyBook, drawLeagues: drawLeagues, leagueTier: leagueTier, linesOfGame: linesOfGame, savedResultFor: savedResultFor, saved: SV, pullSaved: pullSaved, fillReady: fillReady, fields: AP_FIELD, validate: ihBookmakerValidateLiveSelection, candKey: candKey, parlayText: parlayText, slipStats: slipStats, open: openPanel, isFullPlay: isFullPlay, bestOfGame: bestOfGame, pickLabel: pickLabel, marketLabel: marketLabel, _t: { load: function () { S = load(); return S; }, state: function () { return S; }, runLoop: runLoop, ctx: ctx, predictOne: predictOne, discover: discover, pendingFor: pendingFor, dayKeyOf: dayKeyOf, clearAll: clearAll, forgetAll: forgetAll, recheckSaved: recheckSaved, sigOfLines: sigOfLines, sigChanged: sigChanged, renderBook: renderBook } };
  if (typeof document !== "undefined" && document.addEventListener) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init(); }
})(typeof window !== "undefined" ? window : globalThis);
