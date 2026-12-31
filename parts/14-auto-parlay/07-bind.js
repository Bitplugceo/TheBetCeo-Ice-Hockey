/* PART of index.html. Inside , piece 7 of 7. */
function bindMulti() {
  rndLoad(); renderRand(); bkLoad(); renderBookings();
  if (!ctx.codesHeard && root.addEventListener) { ctx.codesHeard = true; root.addEventListener("storage", function (e) { if (!e) return; if (e.key === BK_KEY) { bkLoad(); renderBookings(); } else if (e.key === RND_KEY) { rndLoad(); renderRand(); updateMultiHint(); } }); } /* booked or cleared in another tab */
  var bw = $("apBookingsWrap");
  if (bw) bw.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="bk-clear"]') : null; if (!b) return;
    if (ctx.bookBusy || ctx.multiBusy) { root.alert("A booking is running. Clear the list when it is done."); return; }
    if (root.confirm("Clear all booked codes from this list? The codes stay valid on SportyBet; this only removes them from here.")) bkReset();
  });
  var sp = $("apSplitBtn"), sh = $("apShuffleBtn"), go = $("apMultiGo"), x = $("apMultiX"), mi = $("apMultiMinus"), pl = $("apMultiPlus"), inp = $("apMultiN"), rw = $("apRandWrap"), out = $("apSplitOut");
  if (sp) sp.addEventListener("click", function () { setMultiMode("split"); });
  if (sh) sh.addEventListener("click", function () { setMultiMode("rand"); });
  if (x) x.addEventListener("click", function () { if (multiMode) setMultiMode(multiMode); });
  if (mi) mi.addEventListener("click", function () { setMultiN(multiN() - 1); });
  if (pl) pl.addEventListener("click", function () { setMultiN(multiN() + 1); });
  if (inp) {
    inp.addEventListener("input", function () { inp.value = inp.value.replace(/\D/g, "").slice(0, 2); if (inp.value) setMultiN(parseInt(inp.value, 10) || 1); });
    inp.addEventListener("blur", function () { setMultiN(multiN()); });
  }
  if (go) go.addEventListener("click", function () { if (multiMode === "rand") runRandom(false); else if (multiMode === "split") runSplit(); });
  if (out) out.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-act="rand-partial"]') : null; if (b) runRandom(true); });
  if (rw) rw.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="rand-clear"]') : null; if (!b) return;
    if (ctx.bookBusy || ctx.multiBusy) { root.alert("A booking is running. Clear the list when it is done."); return; }
    if (root.confirm("Clear all random codes? The games used in them become available to the next shuffle again.")) { rndReset(); var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
  });
}
   
  function copyText(t, done) {
   
    function fallback() {
       
      try {
        var ta = document.createElement("textarea"), was = document.activeElement;
        ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.left = "-9999px";
        document.body.appendChild(ta); var ok = false;
        try { ta.select(); ok = document.execCommand("copy"); } catch (_c) {} finally { ta.remove(); try { if (was && was !== document.body) was.focus({ preventScroll: true }); } catch (_f) {} }
        done(!!ok);
      } catch (e) { done(false); }
    }
     
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { done(true); }, fallback); return; }
    } catch (e) {   }
    fallback();
  }

  

  function openLeagues() {
    ctx.readyCount = null;
    var m = $("apLeagueModal"), q = $("apLeagueSearch");
    ctx.leaguesWere = S.cfg.leagues.slice().sort().join("|"); q.value = "";
    m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    drawLeagues("");
  }
   
  function closeLeagues() {
    var m = $("apLeagueModal");
    m.classList.remove("open"); m.setAttribute("aria-hidden", "true");
    S.cfg.leagues = S.cfg.leagues.filter(function (v, i, a) { return a.indexOf(v) === i; });
    if (ctx.leaguesWere !== S.cfg.leagues.slice().sort().join("|")) S.run.forgot = 0; /* looking at the list without a change does not fill a table that was emptied */ save(); render(); fillSoon();
  }
   
   
  function drawLeagues(q) {
    q = String(q || "").toLowerCase().trim();
    drawLeaguesAll(q);
  }
   
  function setLeague(v, on) { var i = S.cfg.leagues.indexOf(v); if (on && i < 0) S.cfg.leagues.push(v); if (!on && i >= 0) S.cfg.leagues = S.cfg.leagues.filter(function (x) { return x !== v; }); }
   
  function openPanel() {
    var m = $("apModal"); m.classList.add("open"); m.setAttribute("aria-hidden", "false"); render(); try { allPrefetch(); } catch (e) {}
    apRefill(); fillSoon();
  }
  /* the games of this day that the middle-line rule took back are filled again, once */
  function apRefill() {
    var dk = dayKeyOf(S.cfg.day); if (!S.refill || !S.refill[dk] || ctx.running) return;
    delete S.refill[dk]; save(); if (!counts(dk).pending) return;
    ctx.chkDay = dayKeyOf(S.cfg.day); ctx.chkNote = "filled again: middle lines only"; runLoop(false).catch(function (e) { ctx.lastErr = String(e && e.message || e); render(); });
  }

  function closePanel() {
    var m = $("apModal"); m.classList.remove("open"); m.setAttribute("aria-hidden", "true");
    render(); try { if (typeof renderTrackedPicks === "function") renderTrackedPicks(); } catch (e) {}
  }

   
  function clearAll() {  
    ctx.want = false; ctx.clears = (ctx.clears || 0) + 1; S.cfg = freshCfg();
S.games = {}; ctx.tableSel = []; ctx.bookKey = ""; ctx.loadedKey = "";
var bo0 = $("apBookOut"); if (bo0) bo0.innerHTML = "";
S.run.active = false; S.run.discovered = {}; S.run.info = {}; ctx.lastErr = "";
    var so0 = $("apSplitOut"); if (so0) so0.innerHTML = "";
    save(); render();
  }
   
  function forgetAll() {

    if (!root.confirm("Delete ALL saved predictions? The table is empty then, and stays empty until you tap Predict or choose leagues. Your selected leagues, settings and booking codes stay. (Your tracker is not touched.)")) return;
    ctx.want = false;
    var keepCfg = JSON.parse(JSON.stringify(S.cfg));
    S.games = {}; S.savedMin = Date.now(); S.run.discovered = {}; S.run.info = {}; S.run.active = false;
    /* Design: The table stays empty until Predict is tapped or leagues are chosen; nothing else fills it. */
    S.run.forgot = 1;
    S.cfg = keepCfg;
    ctx.tableSel = []; ctx.chkNote = ""; ctx.bookKey = ""; ctx.loadedKey = "";
    var bo = $("apBookOut"); if (bo) bo.innerHTML = "";
    var so1 = $("apSplitOut"); if (so1) so1.innerHTML = "";
    save(); render();
  }
   
   
  function bind() {
    var hb = $("trackerAutoParlayBtn"); if (hb) hb.addEventListener("click", openPanel);
    $("apClose").addEventListener("click", closePanel);
    $("apPill").addEventListener("click", openPanel);
    $("apPill").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPanel(); } });
     
    function setLegs(n) { S.cfg.legs = clampInt(n, 1, SlipMix.MAX, S.cfg.legs); S.cfg.noCap = 1; save(); render(); }
    $("apLegsMinus").addEventListener("click", function () { setLegs(SlipMix.step(S.cfg.legs, -1, (ctx.tableSel || []).length)); });
    $("apLegsPlus").addEventListener("click", function () { setLegs(SlipMix.step(S.cfg.legs, 1, (ctx.tableSel || []).length)); });
     
    $("apLegs").addEventListener("input", function () {
      var raw = String($("apLegs").value || "").trim();
      if (!/^\d{1,3}$/.test(raw)) return;
      var n = parseInt(raw, 10);
      if (n >= 1 && n <= SlipMix.MAX && n !== S.cfg.legs) setLegs(n);
    });
    $("apLegs").addEventListener("change", function () { setLegs(SlipMix.typed($("apLegs").value)); $("apLegs").value = SlipMix.box(S.cfg.legs); });
     
    function setDay(d) {
      if (ctx.running) { var st = $("apStatus"); if (st) st.textContent = "Wait until this run is finished, then change the day."; return; }
      S.cfg.day = d; save(); render();
      var modal = $("apLeagueModal");
       
      if (modal && modal.classList.contains("open")) {
        drawLeagues(($("apLeagueSearch") && $("apLeagueSearch").value) || "");
      }
      apRefill(); fillSoon();
    }
     
     
    $("apDayBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      var menu = $("apDayMenu");
      menu.classList.toggle("open"); $("apDayBtn").setAttribute("aria-expanded", menu.classList.contains("open") ? "true" : "false");
    });
     
    $("apDayMenu").addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("button");
      if (!b) return;
      setDay(Number(b.dataset.d) === 1 ? 1 : 0);
      $("apDayMenu").classList.remove("open"); $("apDayBtn").setAttribute("aria-expanded", "false");
    });
     
    document.addEventListener("click", function () {
      var menu = $("apDayMenu"); if (menu) menu.classList.remove("open"); $("apDayBtn").setAttribute("aria-expanded", "false");
    });
     
    $("apSettingsBtn").addEventListener("click", function () {
      var s = $("apSettings"); if (!s) return;
      s.classList.toggle("open");
      $("apSettingsBtn").classList.toggle("on", s.classList.contains("open")); $("apSettingsBtn").setAttribute("aria-expanded", s.classList.contains("open") ? "true" : "false");
    });
     
    function seg(id, fn) { $(id).addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("button"); if (!b) return; fn(b); save(); render(); }); }
    seg("apGradeSeg", function (b) { S.cfg.minGrade = b.dataset.g; });
    seg("apRankSeg", function (b) { S.cfg.rankBy = b.dataset.r === "TIME" ? "TIME" : "WIN" ; });
     
    $("apSortTime").addEventListener("click", function () {
      ctx.sortTime = ctx.sortTime !== true;
      $("apSortTime").classList.toggle("on", ctx.sortTime === true);
      $("apSortTime").setAttribute("aria-pressed", ctx.sortTime === true ? "true" : "false");
      render();
    });
    $("apLeaguesBtn").addEventListener("click", openLeagues);
    $("apLeagueDone").addEventListener("click", closeLeagues);
    $("apLeagueSearch").addEventListener("input", function () { drawLeagues($("apLeagueSearch").value); });
    $("apLeagueList").addEventListener("change", function (e) { var t = e.target; if (t && t.type === "checkbox") { setLeague(t.value, t.checked); save(); updateLeagueCount(); } });
     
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
  root.IHAutoParlay = { saved: function (id) { var b = String(id == null ? "" : id).replace(/^sr:match:/i, ""); return b && (SV.rows[b] || SV.rows["sr:match:" + b]) || null; }, _dayKey: dayKeyOf, _render: function () { render(); }, _book: { preflightLegs: preflightLegs, validateLegs: validateLegs, bookSafe: bookSafe, bookSlip: bookSlip, snapKey: function () { return slipSnapshotKey(makeSlipSnapshot(slipSel())); } }, _state: function () { return S; }, attachSportyBook: apAttachSportyBook, drawLeagues: drawLeagues, leagueTier: leagueTier, linesOfGame: linesOfGame, savedResultFor: savedResultFor, saved: SV, pullSaved: pullSaved, fillReady: fillReady, fields: AP_FIELD, validate: ihBookmakerValidateLiveSelection, candKey: candKey, parlayText: parlayText, slipStats: slipStats, open: openPanel, isFullPlay: isFullPlay, bestOfGame: bestOfGame, pickLabel: pickLabel, marketLabel: marketLabel, _t: { load: function () { S = load(); return S; }, state: function () { return S; }, runLoop: runLoop, ctx: ctx, predictOne: predictOne, discover: discover, pendingFor: pendingFor, dayKeyOf: dayKeyOf, clearAll: clearAll, forgetAll: forgetAll, recheckSaved: recheckSaved, sigOfLines: sigOfLines, sigChanged: sigChanged, renderBook: renderBook } };
  if (typeof document !== "undefined" && document.addEventListener) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init(); }
})(typeof window !== "undefined" ? window : globalThis);
