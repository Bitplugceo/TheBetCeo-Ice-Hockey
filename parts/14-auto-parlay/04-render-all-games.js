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
   
  function render() {
    if (!$("apModal")) return;
    var dk = dayKeyOf(S.cfg.day), c = counts(dk), running = ctx.running;
    if (document.activeElement !== $("apLegs")) $("apLegs").value = S.cfg.legs;  

     
    var dayBtn = $("apDayBtn");
    if (dayBtn) dayBtn.textContent = (S.cfg.day === 0 ? "Today" : "Tomorrow") + " ▾";
    var dayMenu = $("apDayMenu");
     
    if (dayMenu) {
       
      Array.prototype.forEach.call(dayMenu.querySelectorAll("button"), function (b) {
        b.className = Number(b.dataset.d) === S.cfg.day ? "on" : ""; b.setAttribute("aria-pressed", b.className === "on" ? "true" : "false");
      });
    }

     
     
    function markSeg(id, pred) {
      var el = $(id); if (!el) return;
      Array.prototype.forEach.call(el.children, function (b) { b.className = pred(b) ? "on" : ""; b.setAttribute("aria-pressed", b.className === "on" ? "true" : "false"); });
    }
    markSeg("apGradeSeg", function (b) { return b.dataset.g === S.cfg.minGrade; });
    markSeg("apRankSeg", function (b) { return b.dataset.r === (S.cfg.rankBy || "WIN"); });
    markSeg("apEvSeg", function (b) { return b.dataset.e === SlipMix.level(S.cfg.ev); });

    $("apLeaguesBtn").textContent = S.cfg.leagues.length ? "Leagues (" + S.cfg.leagues.length + ")" : "Leagues";
    $("apStart").disabled = running || !S.cfg.leagues.length;
    $("apPause").disabled = !running || !ctx.want;
    $("apStart").textContent = running ? ctx.want ? "Running…" : "Pausing…" : (c.pending ? "▶ Resume" : "▶ Predict");

    var done = c.total - c.pending, pct = c.total ? Math.round(done / c.total * 100) : (running ? 2 : 0);
    var status = $("apStatus");
     
    if (status) {
      if (running && c.total) {
         
        status.innerHTML = "<b>" + pct + "%</b> · " + done + "/" + c.total + " processed · ✅ " + c.play + " play · ⛔ " + c.noplay + " no play"
          + (c.pending ? " · ⏳ " + c.pending + " left" : "")
          + (c.nodata ? " · ⚠ " + c.nodata + " no data" : "")
          + (c.noline ? " · ⏭ " + c.noline + " no lines (skipped)" : "") + (c.gone ? " · 🚫 " + c.gone + " dropped (started / not in match list)" : "")
          + (c.error ? " · ❌ " + c.error + " failed" : "") + (ctx.lastErr ? " · ⚠ " + esc(ctx.lastErr) : "");
      }   else if (running && !c.total) {
        status.innerHTML = "<b>…</b> Discovering games in selected leagues…";
      }   else if (c.total) {
         
        status.innerHTML = "<b>" + pct + "%</b> · " + done + "/" + c.total + " processed · ✅ " + c.play + " play · ⛔ " + c.noplay + " no play"
          + (c.nodata ? " · ⚠ " + c.nodata + " no data" : "")
          + (c.noline ? " · ⏭ " + c.noline + " no lines (skipped)" : "") + (c.gone ? " · 🚫 " + c.gone + " dropped (started / not in match list)" : "")
          + (c.error ? " · ❌ " + c.error + " failed" : "") + (ctx.lastErr ? " · ⚠ " + esc(ctx.lastErr) : "")
          + (ctx.chkNote && ctx.chkDay === dayKeyOf(S.cfg.day) ? " · 🔄 " + ctx.chkNote : "");
      }   else if (ctx.lastErr) {
        status.textContent = "Error: " + ctx.lastErr;
      }   else {
        status.textContent = S.cfg.leagues.length ? "Ready — tap Predict to scan selected leagues." : "Choose leagues and tap Predict.";
      }
    }
    var bar = $("apBar") && $("apBar").querySelector("i");
     
    if (bar) {
      bar.style.width = Math.max(running && !c.total ? 4 : 0, pct) + "%";
      bar.style.opacity = running || c.total ? "1" : "0.35";
    }

    var pill = $("apPill");
     
    if (pill) {
      var open = $("apModal").classList.contains("open");
      pill.className = running && !open ? "show" : "";
      pill.textContent = "🎯 Auto Parlay · " + done + "/" + c.total;
    }

    renderAllGames(dk, c);
    try { renderBook(); } catch (eBk) {}
  }

   
  function lineOf(b) {
    if (!b) return "NaN";
    if (typeof b.line === "number" && isFinite(b.line) || typeof b.line === "string" && b.line.trim() !== "" && isFinite(Number(b.line))) return String(Number(b.line));
    var t = String(b.pick || "");
    var m = t.match(/-?\d+(?:\.\d+)?/g);
    return m && m.length ? m[m.length - 1] : "NaN";
  }
   
   
  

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
    groups = SlipMix.table(groups, S.cfg.legs, S.cfg.ev, ctx.sortTime === true || S.cfg.rankBy === "TIME"); var evOut = groups.filter(function (gr) { return gr.off; }).length;
    ctx.tableSel = groups.filter(function (gr) { return !gr.off; }).map(function (gr) {
      var lockPick = gr.main;
      var cal = { p: fin(lockPick.win) ? Number(lockPick.win) : 0, raw: fin(lockPick.win) ? Number(lockPick.win) : 0,
        adj: 0, pen: 0, n: 0, nDir: 0, tier: leagueTier(gr.g.league), lg: String(gr.g.league || ""),
        dir: dirOfCand(lockPick), ck: candKey(lockPick) };
      return Object.assign({}, gr.g, { best: lockPick, cal: cal });
    });

    

    function liveStatusRows() {
      if (ctx.fullView === true) return [];
      return all.filter(function (g) {
        return g && ["pending", "error", "nodata", "noline", "gone"].indexOf(g.status) >= 0 && (ctx.running || g.status !== "pending"); /* what failed stays in the table with its reason when the run is over */
      }).map(function (g) {
        var st = g.status === "pending" ? "PENDING" : g.status === "error" ? "ERROR" : g.status === "noline" ? "NO LINES — SKIPPED" : g.status === "gone" ? "DROPPED" : "NO DATA";
        return '<tr class="apStatusRow"><td>' + esc(fmtTime(g)) + '</td><td>' + esc(g.leagueLabel || g.league || 'NaN') + '</td><td>'
          + esc((g.home || '?') + ' vs ' + (g.away || '?')) + '</td><td colspan="4" style="opacity:.65">' + st
          + (g.err ? ' · ' + esc(g.err) : '') + '</td><td>NaN</td></tr>';
      });
    }
    ctx.shown = groups.length;
    var liveRows = liveStatusRows();
    if (!groups.length && !liveRows.length) {
      ctx.tableSel = [];
      wrap.innerHTML = '<div class="apEmpty">No picks available.' + (hardHiddenGames ? ' ' + esc(hardHiddenGames + " game" + (hardHiddenGames === 1 ? "" : "s") + " left out in Hard: the meetings or the last five games are against the pick.") : '') + '</div>';
      return;
    }

    /* the lock of the game; when a setting hides that pick, the pick that is shown first carries it */
    function isLocked(b, g) { var gr = groups.filter(function (x) { return x.g === g; })[0]; if (!gr) return false; var real = gr.picks.filter(function (x) { return x.lock; })[0]; return real ? b === real : b === gr.main && [].concat(g.alts || [], g.best || []).some(function (x) { return x && !!(x.lock || x.c && x.c.lock); }); } /* a game without a lock shows none */
    function row(it, g, isBackup, rank, pickCount) {
      var b = it;
      var match = MatchOpen.link({ league: g.league, id: g.value, home: g.home, away: g.away, start: startMs(g) });
       
      if (!isBackup && ctx.fullView !== true && Number(pickCount) > 1) {
        match += '<span class="apMk">' + Number(pickCount) + ' markets qualified</span>';
      }
      var first = isBackup
        ? '<td>↳ Backup<br>' + esc(fmtTime(g)) + '</td><td>' + esc(g.leagueLabel || g.league || 'NaN') + '</td><td>' + MatchOpen.link({ league: g.league, id: g.value, home: g.home, away: g.away, start: startMs(g) }) + '</td>'
        : '<td>' + (rank ? '<b>#' + Number(rank) + '</b><br>' : '') + esc(fmtTime(g)) + '</td><td>' + esc(g.leagueLabel || g.league || 'NaN') + '</td><td>' + match + '</td>';
      return '<tr' + (isBackup ? ' class="apSub"' : (b.lock ? ' class="apTop apMain"' : ' class="apMain"')) + '>'
        + first
        + '<td>' + esc(marketLabel(b, g)) + '</td>'
        + '<td>' + esc(lineOf(b)) + '</td>'
        + '<td>' + esc(pickLabel(b, g)) + (isLocked(b, g) ? ' <span class="lock">🔒</span>' : "") + (b.lineNote ? '<div class="line-note" style="font-size:9px;font-weight:600;opacity:.75;white-space:normal">' + esc(b.lineNote) + '</div>' : '') + (!b.lineNote && !isBackup && _moved(g) ? '<div class="line-note" style="font-size:9px;font-weight:600;opacity:.75;white-space:normal">The line moved, tap Predict</div>' : '') + '</td>'
        + '<td>' + esc(b.grade || 'NaN') + DataQuality.html(b) + '</td>'
        + '<td class="apWin">' + (fin(b.win) ? Math.round(Number(b.win) * 100) + '%' : 'NaN') + '</td></tr>';
    }

    var rows = [];
    groups.forEach(function (gr, i) {
      

      rows.push(row(gr.main, gr.g, false, i + 1, new Set(gr.picks.map(function(p) { return String(p && p.marketKey || ""); })).size));
      if (ctx.fullView === true) {
        gr.backups.forEach(function (b) { rows.push(row(b, gr.g, true, 0, 0)); });
      }
    });
    if (ctx.fullView !== true && liveRows.length) rows.push.apply(rows, liveRows);
     
    var countHead = (ctx.fullView !== true && groups.length) ? '<div class="apSectionTitle">' + "Qualifying plays · " + groups.length + " · Selected legs · " + slipSel().length + " (" + (ctx.sortTime === true || S.cfg.rankBy === "TIME" ? "TIME" : "WIN") + SlipMix.said(evOut, S.cfg.ev) + ")" + '</div>' : '';
    wrap.innerHTML = countHead + '<div class="apTblWrap"><table id="apAllTbl"' + (ctx.fullView === true ? ' class="apFull"' : '') + '><thead><tr>'
      + '<th>Time</th><th>League</th><th>Match</th><th>Market</th><th>Line</th><th>Pick</th><th>Grade</th><th>Win%</th>'
      + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }

   
  function makeSlipSnapshot(sel) {
    return Object.freeze((Array.isArray(sel) ? sel : []).map(function (g) {
      g = g || {}; var b = g.best || {}, k = b.book || {};
      var bk = Object.freeze({ eventId: String(k.eventId || ""), marketId: String(k.marketId || ""), specifier: k.specifier == null ? null : String(k.specifier), outcomeId: String(k.outcomeId || "") });
      var best = Object.freeze({ market: b.market, marketKey: String(b.marketKey || ""), pick: String(b.pick || ""), side: String(b.side || ""), line: b.line, reach: b.reach, dq: b.dq || null, grade: b.grade, win: b.win, projection: b.projection == null ? null : b.projection, book: bk });
      return Object.freeze({ key: String(g.key || ""), value: String(g.value || ""), league: String(g.league || ""), leagueLabel: String(g.leagueLabel || g.league || ""), home: String(g.home || ""), away: String(g.away || ""), eventDate: String(g.eventDate || ""), best: best });
    }));
  }
