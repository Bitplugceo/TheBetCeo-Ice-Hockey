/* PART of index.html. Inside , piece 4 of 7. */
  function sigChanged(a, b) { return !!a && !!b && Object.keys(Object.assign({}, a, b)).some(function (k) { return Number(a[k]) !== Number(b[k]); }); } /* a market that is gone counts too */
  function recheckSaved(dk) {
    var changed = 0, reBook = 0;
    scopeGames(dk).forEach(function (g) {
      if (!g || ["play", "noplay", "projection"].indexOf(g.status) < 0 || hasStarted(g)) return;
      if (g.status === "play" && g.best && !g.best.book && !g.bkTried) { g.status = "pending"; g.bkTried = 1; reBook++; return; }
      var L = linesOfGame(g), sig = L ? sigOfLines(L.lines) : null; if (!sig) return;
      if (!g.sig) g.sig = sig; else if (sigChanged(g.sig, sig)) { g.status = "pending"; g.err = ""; changed++; }
    });
    ctx.chkDay = dayKeyOf(S.cfg.day); ctx.chkNote = [changed ? changed + " to predict again (line moved)" : "", reBook ? reBook + " older play" + (reBook === 1 ? "" : "s") + " to run once more for booking" : ""].filter(Boolean).join(" · ");
  }

  async function runLoop(fresh) {
    if (ctx.running) return;
    ctx.running = true; root.__ihAutoParlayRunning = true; ctx.want = true; S.run.forgot = 0; ctx.lastErr = "";
    var dk = dayKeyOf(S.cfg.day);
     
    if (fresh) {
      S.run.discovered = {};
      scopeGames(dk).forEach(function (g) { if (g.forgot || ["error", "nodata", "noline", "projection", "noplay", "gone"].indexOf(g.status) >= 0) { g.forgot = 0; g.status = "pending"; g.err = ""; } });
    }
    S.run.active = true; save(); render(); acquireWake();
     
    try {
      await Promise.race([Promise.all([pullSaved(), ihSportyGetList(ihWorkerBase(), IH_SP_LOOKUP_PAGES, false).catch(function () {}), loadDay(S.cfg.day).catch(function () {}), typeof root.ihALInit === "function" ? root.ihALInit() : null]), sleep(8000)]);
      for (var i = 0; i < S.cfg.leagues.length && ctx.want; i++) {  
        var lg = S.cfg.leagues[i], dkey = lg + "|" + dk;
        if (S.run.discovered[dkey]) continue;
         
        try { var turn = ctx.clears; await discover(lg, dk); if (turn === ctx.clears) S.run.discovered[dkey] = 1; }
        catch (e) { S.run.info[dkey] = { n: 0, fresh: 0, err: String(e && e.message || e).slice(0, 100), at: Date.now() }; ctx.lastErr = (ctx.lastErr ? ctx.lastErr + "; " : "") + "Games of " + leagueLabel(lg) + " could not be loaded, tap Predict again"; }
        save(); render();
      }
       
      if (ctx.want && fresh) { try { recheckSaved(dk); } catch (eRc) { ctx.lastErr = ctx.lastErr || String(eRc && eRc.message || eRc); /* what was said about the match list stays */ } save(); render(); }
       
      var reused = 0;
      for (;;) {
        if (!ctx.want) break;
        var g = pendingFor(dk)[0]; if (!g) break;
        var turns = "";
        try { turns = await predictOne(g); } catch (e) { setErr(g, e && e.message || e); }
         
        if (g.status === "pending" && ctx.want && turns !== "again") { g.status = "error"; g.err = g.err || "Skipped"; }
        if (g.src === "saved" || g.src === "tracked" || g.status === "noline") { if (++reused % 20 === 0) { save(); render(); await sleep(0); } }
        else { save(); render(); try { if (typeof renderTrackedPicks === "function") renderTrackedPicks(); } catch (e) {} await sleep(0); }
      }
    } finally {
      var finished = ctx.want;  
      ctx.running = false; root.__ihAutoParlayRunning = false; if (S.run.forgot) S.games = {}; ctx.want = false; S.run.active = false; save(); releaseWake(); render();
      /* Design: a game that had no line now shows its ready prediction again. */
      fillSoon();
      if (finished) { try { var _c = counts(dayKeyOf(S.cfg.day)); window.ihApDone && window.ihApDone(_c.total ? _c.play + " play" + (_c.play === 1 ? "" : "s") + " found from " + _c.total + " games" : ctx.lastErr ? ctx.lastErr : "No games found " + (S.cfg.day ? "tomorrow" : "today") + " in the chosen leagues"); } catch (eN) {} }
    }
  }
   
  function pauseRun() { ctx.want = false; S.run.active = false; save(); render(); }

   
   
  function counts(dk) {
    var c = { total: 0, play: 0, noplay: 0, nodata: 0, noline: 0, error: 0, pending: 0, gone: 0, projection: 0 };
    scopeGames(dk).forEach(function (g) { c.total++; if (c[g.status] != null) c[g.status]++; });
     
    c.noplay += c.projection;
    return c;
  }
   
