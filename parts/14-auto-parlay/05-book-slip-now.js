/* PART of index.html. Inside , piece 5 of 7. */
  function slipSnapshotKey(sel) {
    return JSON.stringify((Array.isArray(sel) ? sel : []).map(function (g) {
      var b = g && g.best || {}, k = b.book || {};
      return [String(g && g.key || ""), String(g && g.home || ""), String(g && g.away || ""), String(g && g.eventDate || ""), String(b.marketKey || ""), String(b.pick || ""), String(b.line == null ? "" : b.line), String(k.eventId || ""), String(k.marketId || ""), String(k.specifier || ""), String(k.outcomeId || ""), String(b.market || ""), String(b.side || ""), String(b.grade || ""), b.win == null ? "" : Number(b.win).toFixed(4), String(b.reach == null ? "" : JSON.stringify(b.reach)), String(b.projection == null ? "" : b.projection)];
    }));
  }
   

  /* the slip holds as many games as "Parlay legs" says, from the top of the table; the split and random codes keep all of them */
function slipSel() { return (Array.isArray(ctx.tableSel) ? ctx.tableSel : []).slice(0, S.cfg.legs); }
/* total catalogue odds of the slip's main lines, display only: never a gate,
   rank or decision; null (omitted) when any leg carries no catalogue odds */
function slipOddsOf(snapshot) {
  try {
    var total = 1;
    for (var i = 0; i < snapshot.length; i++) {
      var g = snapshot[i], o = displayOddsOf({ game: g, book: g && g.best && g.best.book });
      if (!(o > 1)) return null;
      total *= o;
    }
    return snapshot.length && total > 1 ? total : null;
  } catch (_e) { return null; }
}
function renderBook() {
    var bar = $("apBookBar"), out = $("apBookOut"), sum = $("apBookSum"); if (!bar) return;
    var sel = slipSel();
    var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
    if (ctx.bookKey !== key) { ctx.bookKey = key; if (ctx.bookTapTimer) { clearTimeout(ctx.bookTapTimer); ctx.bookTapTimer = null; ctx.bookTapKey = ""; } if (out) out.innerHTML = ""; var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
    renderMultiTools((ctx.tableSel || []).length);
    var anyPlay = false;
    try { anyPlay = ctx.shown > 0 && scopeGames(dayKeyOf(S.cfg.day)).some(function (g) { return g && g.status === "play" && (g.best || (Array.isArray(g.alts) && g.alts.length)); }); } catch (_e) { anyPlay = false; }
    var layout = "sportybet-single-double-bangbet-v3|" + (sel.length ? "slip" : "none") + "|" + (anyPlay ? "t" : "-");
    if (bar.dataset.h !== layout) {
      bar.dataset.h = layout;
      var toggle = anyPlay ? '<button type="button" class="apTool" id="apAllToggle" title="All predictions and backups" aria-label="All predictions and backups" aria-pressed="false"><span>☰</span><small>C</small></button>' : "";
      bar.innerHTML = (sel.length ? '<button type="button" class="apTool pri" id="apBook">🎫 Book on SportyBet</button>' + toggle + '<button type="button" class="apTool" id="apCopySlip">📋 Copy slip</button>' : toggle);
    }
    var tg = $("apAllToggle");
    if (tg) {
      var onNow = ctx.fullView === true;
      tg.className = "apTool" + (onNow ? " on" : "");
      tg.setAttribute("aria-pressed", onNow ? "true" : "false");
      tg.onclick = function () { ctx.fullView = ctx.fullView !== true; render(); };
    }
    if (!sel.length) { if (sum) sum.textContent = ""; return; }
    /* Owner 2 Jan 2027 (all engines): header exactly 'Slip · 3 Legs · Odds 5.29';
       total odds before booking, display only, omitted when any leg has none. */
    var slipOdds = slipOddsOf(snapshot);
    if (sum) sum.textContent = "Slip · " + snapshot.length + " Leg" + (snapshot.length === 1 ? "" : "s") + (slipOdds ? " · Odds " + slipOdds.toFixed(2) : "");
    var bk = $("apBook");
    if (bk && ctx.bookBusy && !bk.disabled) { bk.disabled = true; bk.textContent = "Checking the legs…"; } /* made anew while a booking runs */
    if (bk) bk.onclick = function () {
      /* Owner 2 Jan 2027 (#57): single tap SportyBet only, double tap Bangbet only.
         The first tap waits 350ms; a second tap on the same button inside that
         window cancels the SportyBet booking and books Bangbet instead, so one
         gesture never makes both codes. */
      if (ctx.bookBusy || ctx.multiBusy) return;
      if (ctx.bookTapTimer && ctx.bookTapKey === key) {
        clearTimeout(ctx.bookTapTimer); ctx.bookTapTimer = null; ctx.bookTapKey = "";
        bookSlip(snapshot, bk, $("apBookOut"), key, "bangbet");
        return;
      }
      ctx.bookTapKey = key;
      ctx.bookTapTimer = setTimeout(function () {
        ctx.bookTapTimer = null; ctx.bookTapKey = "";
        bookSlip(snapshot, $("apBook") || bk, $("apBookOut"), key, "sportybet");
      }, 350);
    };
    var cp = $("apCopySlip");
    if (cp) cp.onclick = function () { copyText(parlayText(sel, dayKeyOf(S.cfg.day)), function (ok) { cp.textContent = ok ? "✅ Copied" : "Copy not available"; clearTimeout(cp._back); cp._back = setTimeout(function () { cp.textContent = "📋 Copy slip"; }, 1800); /* only the newest tap turns the words back */ }); };
  }

   

   
   
  function slipStats(sel) {
    var combined = 1, raw = 1, groups = {};
     
    sel.forEach(function (g) {
      var c = g.cal || { p: g.best.win, raw: g.best.win, lg: g.league, dir: dirOfCand(g.best) };
      combined *= c.p; raw *= c.raw;
      var gk = String(c.lg || g.league) + "|" + String(c.dir || "");
      groups[gk] = (groups[gk] || 0) + 1;
    });
     
    var stress = sel.reduce(function (p, g) {
      var c = g.cal || { p: g.best.win, lg: g.league, dir: dirOfCand(g.best) }, k = groups[String(c.lg || g.league) + "|" + String(c.dir || "")] || 1;
      return p * Math.max(0, c.p - 0.02 - 0.01 * Math.min(k - 1, 3));
    }, 1);
    /* Batch 6: internal copula ranking on lower-bound EV; the joint
       numbers stay internal and are never rendered. */
    var rankScore = null;
    try {
      if (window.IHBatch6) rankScore = window.IHBatch6.parlayJoint(sel.map(function (g) {
        var b = g.best || {};
        return { q: Number(b.win), qLo: fin(b.qLo) ? Number(b.qLo) : Number(b.win),
          league: g.league, dir: dirOfCand(b) }; /* no price: odds decide nothing */
      })).rankScore;
    } catch (_e) { rankScore = null; }
    return { combined: combined, raw: raw, stress: stress, rankScore: rankScore };
  }
   
   
   
  function parlayText(sel, dk) {
    var st = slipStats(sel), lines = [];
    lines.push("AUTO PARLAY · " + (S && S.cfg && S.cfg.day === 1 ? "Tomorrow" : "Today") + " · " + sel.length + " leg" + (sel.length === 1 ? "" : "s"));
     
    sel.forEach(function (g, i) {
      var b = g.best;
      lines.push((i + 1) + ". " + fmtTime(g) + " · " + (g.leagueLabel || g.league) + " · " + g.home + " vs " + g.away);
      lines.push("   " + marketLabel(b, g) + ": " + pickLabel(b, g) + " · " + (b.grade ? "grade " + b.grade + " · " : "") + (fin(b.win) ? Math.round(Number(b.win) * 100) + "%" : "NaN"));
    });
     
    /* Batch 6: joint chance/price/return are never shown; the
       copula joint is internal ranking only (IHBatch6.parlayJoint). */
    lines.push(window.IHBatch6 ? window.IHBatch6.parlayDisplay() : "Combined chance is not shown.");
    return lines.join("\n");
  }
 
