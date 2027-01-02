/* PART of index.html. Inside , piece 7 of 7. */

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

    if (!root.confirm("Delete ALL saved predictions and booking codes? The table is empty then, and stays empty until you tap Predict or choose leagues. Your selected leagues and settings stay. (Your tracker is not touched.)")) return;
    ctx.want = false;
    var keepCfg = JSON.parse(JSON.stringify(S.cfg));
    S.games = {}; S.savedMin = Date.now(); S.run.discovered = {}; S.run.info = {}; S.run.active = false;
    /* Design: The table stays empty until Predict is tapped or leagues are chosen; nothing else fills it. */
    S.run.forgot = 1;
    S.cfg = keepCfg;
    ctx.tableSel = []; ctx.chkNote = ""; ctx.bookKey = ""; ctx.loadedKey = "";
    var bo = $("apBookOut"); if (bo) bo.innerHTML = "";
    var so1 = $("apSplitOut"); if (so1) so1.innerHTML = "";
    /* Owner 2 Jan 2027 (all engines): Forget all predictions clears the codes too */
    try { bkReset(); } catch (_bk) {}
    try { rndReset(); } catch (_rnd) {}
    save(); render();
  }
   
   
