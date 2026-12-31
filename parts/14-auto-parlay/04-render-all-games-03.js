/* PART of index.html. Inside , piece 4 of 7. */

  function renderAllGames(dk, c) {
    /* LOCKED NOTE #8: chosen by the owner, see LOCKED-NOTES.md. */
    function _moved(g) { try { return !!(apMoved(g)); } catch (_m) { return false; } } /* predicted at another line than the bookmaker has now: nothing is predicted again by itself, it is only said */
    var wrap = $("apAllWrap"); if (!wrap) return;
    var all = scopeGames(dk).slice();
    if (!all.length) { ctx.tableSel = []; wrap.innerHTML = '<div class="apEmpty">' + (!S.cfg.leagues.length ? "Choose a league. Its ready games stand here at once." : S.run.forgot ? "All predictions are forgotten. Tap Predict to analyse the games again." : ctx.filling || ctx.running ? "Looking for ready games…" : "No ready games for " + (S.cfg.day ? "tomorrow" : "today") + " in the chosen leagues. Tap Predict to check them.") + '</div>'; return; }

    function apStoredHasH2HFail(g) {
      var stored = [];
      if (g && Array.isArray(g.alts)) stored = stored.concat(g.alts);
      if (g && g.best) stored.push(g.best);
      return stored.some(ihH2HHides);
    }

    function candidates(g) {
      



      var src = [];
      function addCandidate(v) {
        if (!v) return;
        var c = v.c && typeof v.c === "object" ? Object.assign({}, v.c) :
          (v.pick && typeof v === "object" ? Object.assign({}, v) : null);
        if (!c) return;
        if (!fin(c.win) && fin(v.p)) c.win = Number(v.p);
        var legacyGrade = String(c.grade || c.confidenceDisplay || c.confidence || c.confidenceGrade || "").trim();
        var normalizedLegacyGrade = ihNormalizeGradeLabel(legacyGrade);
        if (/^(?:A|B|C|D)[+-]?$/i.test(legacyGrade)) {
          c.grade = normalizedLegacyGrade; c.confidence = normalizedLegacyGrade;
          c.confidenceDisplay = normalizedLegacyGrade; c.confidenceGrade = normalizedLegacyGrade;
        }  
        var pick = String(c.pick || "").trim();
        if (!pick || /^NO PLAY$/i.test(pick) || /^LEAN\b/i.test(pick) || !fin(c.win)) return;
        src.push(c);
      }
      if (Array.isArray(g.alts)) g.alts.forEach(addCandidate);
      addCandidate(g.best);
      var seen = {};
      src = src.filter(function (x) {
        if (gradeRank(x.grade) < gradeRank(S.cfg.minGrade || "B")) return false;
        if (ihH2HHides(x)) return false;
        var k = String(x.marketKey || "") + "|" + String(x.pick || "") + "|" + String(x.line == null ? "" : x.line);
        if (seen[k]) return false; seen[k] = 1; return true;
      });
      return src.sort(function (a, b) {
        return (Number(!!b.lock) - Number(!!a.lock))
          || (Number(b.win) - Number(a.win))
          || (gradeRank(b.grade) - gradeRank(a.grade));
      });
    }

    var hardHiddenGames = 0;
    var groups = all.map(function (g) {
      var picks = g && g.status === "play" ? candidates(g) : [];
      if (g && g.status === "play" && !picks.length && apStoredHasH2HFail(g)) hardHiddenGames++;
      var main = picks.filter(function (x) { return !!x.lock; })[0] || picks[0] || null;
      return { g: g, picks: picks, main: main, backups: main ? picks.filter(function (x) { return x !== main; }) : [] };
    }).filter(function (gr) { return !!gr.main; });

    groups.sort(function (a, b) {
      var al = !!(a.main && a.main.lock), bl = !!(b.main && b.main.lock);
      if (al !== bl && !(ctx.sortTime === true || S.cfg.rankBy === "TIME")) return al ? -1 : 1; /* Kickoff: by the start alone. Strongest: the LOCK games first, then by the chance */
      var ap = a.main && fin(a.main.win) ? Number(a.main.win) : -1;
      var bp = b.main && fin(b.main.win) ? Number(b.main.win) : -1;
      if (ctx.sortTime === true || S.cfg.rankBy === "TIME") return (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15) || (bp - ap);
      return (bp - ap) || ((startMs(a.g) || 9e15) - (startMs(b.g) || 9e15));
    });

     
    /* LOCKED NOTE #47: chosen by the owner, see LOCKED-NOTES.md. */
    groups = SlipMix.table(groups, S.cfg.legs, ctx.sortTime === true || S.cfg.rankBy === "TIME"); var evOut = groups.filter(function (gr) { return gr.off; }).length;
    ctx.tableSel = groups.filter(function (gr) { return !gr.off; }).map(function (gr) {
      var lockPick = gr.main;
      var cal = { p: fin(lockPick.win) ? Number(lockPick.win) : 0, raw: fin(lockPick.win) ? Number(lockPick.win) : 0,
        adj: 0, pen: 0, n: 0, nDir: 0, tier: leagueTier(gr.g.league), lg: String(gr.g.league || ""),
        dir: dirOfCand(lockPick), ck: candKey(lockPick) };
      return Object.assign({}, gr.g, { best: lockPick, cal: cal });
    });

    
