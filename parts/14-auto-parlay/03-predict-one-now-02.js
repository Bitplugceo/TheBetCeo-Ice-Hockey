/* PART of index.html. Inside , piece 3 of 7. */
  function apFinishGame(g, picks, meta) {
    /* the published pick stands, with the line of now beside it */
    try { var A1 = {}, ids1 = [g.value, g.eventId].filter(Boolean); (picks || []).forEach(function (p) { if (p && p.fromTracked !== true) A1[String(p.marketKey || "").toLowerCase()] = root.ihOnePick.answer(p, Number(meta && meta.savedAt) || Date.now()); }); g.pub = root.ihOnePick.stamp(ids1); picks = root.ihOnePick.publish(picks, ids1, Object.keys(A1).length ? function (mk) { return A1[mk]; } : null); } catch (_pub) {}
    try { apAttachSportyBook(picks, meta, g); } catch (_bkId) {}
    var res = bestOfGame(picks, meta);
    g.projections = picks.map(function (p) {
      if (!p || typeof p !== "object") return null;
      var proj = fin(p.proj) ? Number(p.proj) : (fin(p.projection) ? Number(p.projection) : (fin(p.projectedTotal) ? Number(p.projectedTotal) : (fin(p.meanProjection) ? Number(p.meanProjection) : NaN)));
      var ln = usedLine(p), rawPick = String(p.displayPick || p.bufferedPickText || p.pick || "NO PLAY").trim();
      var isNoPlay = !rawPick || /^NO PLAY$/i.test(rawPick);
      if (!isFinite(proj) && !isNoPlay && !p.projectionOnly) return null;
      return { market: marketName(p), marketKey: String(p.marketKey || ""), line: isFinite(ln) ? ln : null, projection: isFinite(proj) ? proj : null, pick: rawPick || "NO PLAY", grade: ihNormalizeGradeLabel(p.confidenceDisplay || p.confidence || ""), win: fin(p.winProbability) ? Number(p.winProbability) : null, q: fin(p.q) ? Number(p.q) : null, qLo: fin(p.qLo) ? Number(p.qLo) : null, qHi: fin(p.qHi) ? Number(p.qHi) : null, lock: !!p.isLock, reason: String(p.noPlayReason || p.whyPick || p.note || "") };
    }).filter(Boolean);
    g.at = Date.now(); g.err = ""; g.eventId = String(meta.eventId || g.value || "");
    if (meta.eventDate && !g.eventDate) g.eventDate = String(meta.eventDate);
    var L = linesOfGame(g); g.sig = L ? sigOfLines(L.lines) : null;
    if (res.best) {
      g.status = "play";
      g.best = res.best;
      g.alts = res.alts && res.alts.length ? res.alts : [res.best];
    }   else {
      g.status = g.projections && g.projections.length ? "projection" : "noplay";
      g.best = null;
      g.alts = [];
      g.err = "No actionable pick cleared the engine's own eligibility rules";
    }
  }
  function apTrackedPicksFor(g, show) {
    var st = null; try { st = AppState.tracker.state; } catch (_e) { st = null; }
    var rows = st && Array.isArray(st.activePicks) ? st.activePicks : []; if (!rows.length || !g) return null;
    var tn = function (v) { return String(v == null ? "" : v).toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); };
    var ids = [g.value, g.eventId, g.srMatchId, g.sbId].map(function (v) { return String(v == null ? "" : v).replace(/^sr:match:/i, "").trim(); }).filter(Boolean);
    var lgKey = function (v) { return typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(v) : String(v).toLowerCase().trim(); };
    var ko = startMs(g), h = tn(g.home), a = tn(g.away), byMk = {}, corrected = false;
    rows.forEach(function (p) {
      if (!p || p.lean || p.isShadow === true || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
      if (engineRule.hard() && ((p.meetingsForm || p.lastFive) && (p.meetingsForm || p.lastFive).rule === "MEETINGS_AND_FORM" ? (p.meetingsForm || p.lastFive).status !== "PASS" : p.auto === true)) return; /* made in Normal, or by the background run before this rule */
      if (p.league && g.league && lgKey(p.league) !== lgKey(g.league)) return;
      var id = String(p.eventId == null ? "" : p.eventId).replace(/^sr:match:/i, "").trim(), same = !!id && ids.indexOf(id) >= 0;
      if (!show && (Date.parse(String(p.createdAt || "")) || Number(p.autoCapturedAt) || 0) < S.savedMin) return;
      if (!same && h && a) { var t = Date.parse(String(p.eventDate || "")); same = tn(p.homeTeam) === h && tn(p.awayTeam) === a && isFinite(ko) && isFinite(t) && Math.abs(t - ko) < 6 * 3600e3; }
      if (!same) return;
      /* a pick made with the teams the other way round would name the wrong team here */
      if (((p.snapshot || {}).fixtureMeta || {}).homeAwayReversedWarning === true || h && a && tn(p.homeTeam) === a && tn(p.awayTeam) === h) return;
      if (p.lineCorrected) corrected = true;
      var at = Date.parse(String(p.createdAt || "")) || Number(p.autoCapturedAt) || 0, mk = String(p.marketKey || "");
      if (!byMk[mk] || (at || Infinity) < (byMk[mk].at || Infinity)) /* one without a time is not the first */ byMk[mk] = { p: p, at: at }; /* the pick made first counts */
    });
    var keys = Object.keys(byMk); if (!keys.length || corrected) return null; /* a pick that went back to the middle line was not checked there: the whole game is predicted */
    var first = byMk[keys[0]].p, t0 = Date.parse(String(first.eventDate || ""));
    if (isFinite(t0) && t0 <= Date.now()) return null;
    var picks = keys.map(function (k) { var t = byMk[k].p, txt = String(t.predictionText || t.displayPick || t.pick || "").trim(); return Object.assign({}, t, { name: t.marketName || t.name || String(t.marketKey || "").toUpperCase(), pick: txt, displayPick: txt, confidenceDisplay: t.confidenceDisplay || t.confidenceGrade || t.confidence || "", fromTracked: true }); });
    var L = linesOfGame(g);
    if (L) picks = picks.filter(function (p) { return !!legOf(p, L.lines, "1"); });
    if (!picks.some(isFullPlay)) return null;
    return { picks: picks, meta: { eventId: String(g.value || first.eventId || ""), homeTeam: first.homeTeam || g.home, awayTeam: first.awayTeam || g.away, eventDate: first.eventDate } };
  }

  function apMoved(g) { var L = linesOfGame(g), sig = L ? sigOfLines(L.lines) : null; return !!sig && (!g.sig || sigChanged(g.sig, sig)); }
  /* Design: a chosen league fills the table by itself with what is ready: the background run's predictions and the open picks. Nothing is predicted here, and a game without
     anything ready waits for Predict without being shown as unfinished. */
  var fillTurn = 0; document.addEventListener("engine-mode", function () { fillTurn++; });
  async function fillReady() {
    if (!S || S.run.forgot || ctx.running || ctx.filling || !S.cfg.leagues.length || !$("apModal").classList.contains("open")) return 0;
    ctx.filling = true; var dk = dayKeyOf(S.cfg.day), n = 0, had = {}, fillTag = engineRule.tag(), wish = function () { return [dayKeyOf(S.cfg.day), S.cfg.leagues.join(), engineRule.tag(), fillTurn].join("|"); }, asked = wish(), stop = function () { return ctx.running || S.run.forgot || dk !== dayKeyOf(S.cfg.day); };
    try {
      await Promise.race([Promise.all([pullSaved(), ihSportyGetList(ihWorkerBase(), IH_SP_LOOKUP_PAGES, false).catch(function () {}), loadDay(S.cfg.day).catch(function () {}), typeof root.ihALInit === "function" ? root.ihALInit() : null]), sleep(8000)]);
      Object.keys(S.games).forEach(function (k) { had[k] = 1; });
      for (var i = 0; i < S.cfg.leagues.length && !stop(); i++) { try { await discover(S.cfg.leagues[i], dk); } catch (_d) { var _say = "Games of " + leagueLabel(S.cfg.leagues[i]) + " could not be loaded, tap Predict again"; if (String(ctx.lastErr).indexOf(_say) < 0) ctx.lastErr = (ctx.lastErr ? ctx.lastErr + "; " : "") + _say; } }
      var list = stop() ? [] : scopeGames(dk);
      for (var j = 0; j < list.length && !stop(); j++) {
        var g = list[j]; if (hasStarted(g)) { if (!had[g.key]) delete S.games[g.key]; continue; }
        var again = g.status !== "play" && g.status !== "noplay" && g.status !== "projection" || (g.src === "saved" || g.src === "tracked") && (Date.now() - Number(g.at) > 6e5 || Number((SV.rows[g.value] || {}).at || 0) !== Number(g.svAt || 0) || apMoved(g) || g.pub !== root.ihOnePick.stamp([g.value, g.eventId].filter(Boolean)));
        if (!again) continue;
        var x = null, src = "saved"; try { x = savedResultFor(g, true); if (!x) { src = "tracked"; x = apTrackedPicksFor(g, true); } } catch (_g) { console.warn("[auto parlay] a game could not be read", g.key, _g); continue; } /* one game that can not be read does not stop the others */
        if (x) { var tag = engineRule.tag(); g.src = src; g.svAt = Number((SV.rows[g.value] || {}).at || 0); apFinishGame(g, x.picks, x.meta); if (tag !== engineRule.tag()) apWaitAgain(g); else g.forgot = S.savedMin && (x.at || 0) < S.savedMin ? 1 : 0; n++; } else if (g.status === "pending" && !had[g.key]) delete S.games[g.key];
        if (j % 20 === 19) await sleep(0);
      }
      if (!S.run.forgot) save(); /* also what only went out or was brought up to date */ if (n) render();
    } finally { ctx.filling = false; if (S && S.run.forgot) S.games = {}; if (S) render(); }
    if (fillTag !== engineRule.tag() && S && !S.run.forgot) fillSoon(); /* the mode changed while filling: what it reset waits to be filled in the new mode */
    else if (S && !S.run.forgot && asked !== wish()) fillSoon(); /* another day, other leagues or a mode that went there and back while filling: the new choice is filled too */
    return n;
  }
  function fillSoon() { fillReady().catch(function (e) { ctx.lastErr = String(e && e.message || e); }); }

  function pendingFor(dk) {
    var order = S.cfg.leagues;
     
    return Object.keys(S.games).map(function (k) { return S.games[k]; }).filter(function (g) {
      return g.status === "pending" && g.dayKey === dk && order.indexOf(g.league) >= 0;
    }).sort(function (a, b) { return (order.indexOf(a.league) - order.indexOf(b.league)) || ((startMs(a) || 9e15) - (startMs(b) || 9e15)); });
  }
   
  function scopeGames(dk) {
    return Object.keys(S.games).map(function (k) { return S.games[k]; }).filter(function (g) { return g.dayKey === dk && S.cfg.leagues.indexOf(g.league) >= 0; });
  }

   
