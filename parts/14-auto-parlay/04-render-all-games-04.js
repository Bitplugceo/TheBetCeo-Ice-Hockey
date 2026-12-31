/* PART of index.html. Inside , piece 4 of 7. */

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
        + '<td class="apWin">' + (fin(b.win) ? Math.round(Number(b.win) * 100) + '%' + (fin(b.qLo) && fin(b.qHi) ? ' (' + Math.round(Number(b.qLo) * 100) + '–' + Math.round(Number(b.qHi) * 100) + '%)' : '') : 'NaN') + '</td></tr>';
    }

    var rows = [];
    groups.forEach(function (gr, i) {
      

      rows.push(row(gr.main, gr.g, false, i + 1, new Set(gr.picks.map(function(p) { return String(p && p.marketKey || ""); })).size));
      if (ctx.fullView === true) {
        gr.backups.forEach(function (b) { rows.push(row(b, gr.g, true, 0, 0)); });
      }
    });
    if (ctx.fullView !== true && liveRows.length) rows.push.apply(rows, liveRows);
     
    var countHead = (ctx.fullView !== true && groups.length) ? '<div class="apSectionTitle">' + "Qualifying plays · " + groups.length + " · Selected legs · " + slipSel().length + " (" + (ctx.sortTime === true || S.cfg.rankBy === "TIME" ? "TIME" : "WIN") + SlipMix.said(evOut) + ")" + '</div>' : '';
    wrap.innerHTML = countHead + '<div class="apTblWrap"><table id="apAllTbl"' + (ctx.fullView === true ? ' class="apFull"' : '') + '><thead><tr>'
      + '<th>Time</th><th>League</th><th>Match</th><th>Market</th><th>Line</th><th>Pick</th><th>Grade</th><th>Win%</th>'
      + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }

   
  function makeSlipSnapshot(sel) {
    return Object.freeze((Array.isArray(sel) ? sel : []).map(function (g) {
      g = g || {}; var b = g.best || {}, k = b.book || {};
      var bk = Object.freeze({ eventId: String(k.eventId || ""), marketId: String(k.marketId || ""), specifier: k.specifier == null ? null : String(k.specifier), outcomeId: String(k.outcomeId || "") });
      var best = Object.freeze({ evp: Number(b.evp != null ? b.evp : b.pAdj != null ? b.pAdj : b.win), market: b.market, marketKey: String(b.marketKey || ""), pick: String(b.pick || ""), side: String(b.side || ""), line: b.line, reach: b.reach, dq: b.dq || null, grade: b.grade, win: b.win, projection: b.projection == null ? null : b.projection, book: bk });
      return Object.freeze({ key: String(g.key || ""), value: String(g.value || ""), league: String(g.league || ""), leagueLabel: String(g.leagueLabel || g.league || ""), home: String(g.home || ""), away: String(g.away || ""), eventDate: String(g.eventDate || ""), best: best });
    }));
  }
