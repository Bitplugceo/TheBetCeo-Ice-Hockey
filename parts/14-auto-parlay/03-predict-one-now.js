/* PART of index.html. Inside , piece 3 of 7. */
  /* Design: a saved prediction is used as it is while it was made by the formula that plays now, in the same mode, and every line it was made on is still
     the main line; otherwise the match is predicted again. League pauses are applied as they stand now. */
  function savedResultFor(g, show) {
    var x = [g.value, g.eventId, g.srMatchId, g.sbId].map(function (v) { return String(v == null ? "" : v).replace(/^sr:match:/i, "").trim(); }).filter(Boolean).map(function (id) { return SV.rows[id] || SV.rows["sr:match:" + id]; }).filter(Boolean)[0], L = linesOfGame(g), now = Date.now();
    if (!x || !Array.isArray(x.picks) || !x.picks.length || !(Number(x.start) > now) || !(now - Number(x.at) <= 6 * 3600e3) || Number(x.at) > now + 3600e3 || !show && Number(x.at) < S.savedMin || x.mode !== engineRule.tag() || !root.ihFastRepredict.current(x)) return null;
    if (x.picks.some(function (p) { return p && p.play === true && !PriceRule.price(p.pd); })) return null; /* a pick saved without its price (before the owner's order of 31 December 2026): predicted again */
    if (L) {
      var have = {}, moved = false;
      x.picks.forEach(function (p) { var f = AP_FIELD[p.k], q = L.lines[f], m = fin(p.ml) ? Number(p.ml) : fin(p.line) ? Number(p.line) : NaN; if (!f || !isFinite(m)) return; have[f] = 1; if (q && Number(q.line) !== m) moved = true; });
      if (moved || Object.keys(AP_FIELD).some(function (k) { var f = AP_FIELD[k]; return L.lines[f] && !have[f] && ihAutoFieldShown($(f)); })) return null;
    }
    var picks = x.picks.map(function (p) {
      var play = p.play === true && (!L || !!L.lines[AP_FIELD[p.k]]), o = { marketKey: p.k, name: p.n || String(p.k).toUpperCase(), pick: play ? p.pick : "NO PLAY", displayPick: play ? p.pick : "NO PLAY", line: p.line, displayLineUsed: p.line, reach: p.rc || null, dq: p.dq || null, side: p.s || "", confidence: p.g || "", confidenceGrade: p.g || "", confidenceDisplay: p.g || "",
        winProbability: p.prob, paid: PriceRule.price(p.pd) || undefined, pushProbability: fin(p.pu) ? Number(p.pu) : 0, effectiveThreshold: p.th, edge: p.edge, proj: p.proj, isLock: p.lk === true, noPlayReason: p.why || "", meetingsForm: p.h ? { h2h: { status: p.h } } : null, fromSaved: true };
      if (fin(p.ml) && Number(p.ml) !== Number(p.line)) o.midLine = Number(p.ml);
      if (play && typeof root.ihApplyAutoPauseGate === "function") { try { root.ihApplyAutoPauseGate(o, g.league); } catch (_p) { ihGateFailed(o, "auto-pause"); } }
      return o;
    });
    return { picks: picks, at: Number(x.at), meta: { eventId: g.value, homeTeam: g.home, awayTeam: g.away, eventDate: g.eventDate, savedAt: Number(x.at) } };
  }
   
  function noLines(g, why) { g.status = "noline"; g.lineStatus = "missing"; g.lineErr = why; g.err = why; g.at = Date.now(); g.projections = []; g.best = null; g.alts = []; }
  async function predictOne(g) {
    var tag = engineRule.tag();
    for (var turn = 0; turn < 3; turn++) {
      await predictOneNow(g);
      if (tag === engineRule.tag() || [ "play", "noplay", "projection" ].indexOf(g.status) < 0) return;
      tag = engineRule.tag(); apWaitAgain(g);
    }
    return "again"; /* the mode was changed three times under this game: it waits for its next turn */
  }
  async function predictOneNow(g) {
    var startedMeanwhile = function () { if (!hasStarted(g)) return false; g.status = "gone"; g.err = "Already started"; g.at = Date.now(); return true; };
    var off = keyToOffset(g.dayKey);
    if (!isFinite(off) || off < 0) { g.status = "gone"; g.err = "Match day already passed"; g.at = Date.now(); return; }
    if (hasStarted(g)) { g.status = "gone"; g.err = "Already started"; g.at = Date.now(); return; }
    /* Design: the table fills from saved predictions first, NO PLAY included, then from Tracked Picks; only a match with
       neither is predicted, and a match without a line is skipped before anything is fetched */
    var _saved = null; try { _saved = savedResultFor(g); } catch (_eSv) { _saved = null; }
    if (_saved) { g.src = "saved"; apFinishGame(g, _saved.picks, _saved.meta); return; }
    var _tracked = null; try { _tracked = apTrackedPicksFor(g); } catch (_eTr) { _tracked = null; }
    if (_tracked) { g.src = "tracked"; apFinishGame(g, _tracked.picks, _tracked.meta); return; }
    g.src = "";
    if (typeof _ihSpListCache !== "undefined" && _ihSpListCache && _ihSpListCache.complete && !linesOfGame(g)) { noLines(g, "No market lines for this match yet"); return; }
    if (!hasFixture(g.league, g.value)) {
      await ensureFixtures(g.league, off, false);
      if (!hasFixture(g.league, g.value)) { if (!ctx.want) return; await ensureFixtures(g.league, off, true); }
      if (!hasFixture(g.league, g.value)) { g.status = "gone"; g.err = "Not in the league match list after 2 reloads"; g.at = Date.now(); return; }  
    }
    var fs = $("fixtureSelect");
    fs.value = g.value;
    if (fs.value !== g.value) { g.status = "gone"; g.err = "Match could not be selected in the fixture list"; g.at = Date.now(); return; }
     
    var busy = await waitFor(function () { return !root.__engineRunInProgress; }, 20000, 50);
    if (!busy) { setErr(g, "Engine busy"); return; }
    root.__ihFixtureFetchP = null; root.__lastRunFinalPicks = null; root.__lastRunFixtureMeta = null;
    fs.dispatchEvent(new Event("change", { bubbles: true }));
    var started = await waitFor(function () { return !!root.__ihFixtureFetchP; }, 3000, 25);
    var fp = started ? root.__ihFixtureFetchP : null;
    if (!fp) { setErr(g, "Fetch did not start"); return; }
    var fr = await withTimeout(fp, 45000);
    if (fr === "__timeout__") { setErr(g, "Fetch timed out"); return; }
    if (!ctx.want) return;
    

    var aOk = $("aFTScored") && String($("aFTScored").value || "").trim(), bOk = $("bFTScored") && String($("bFTScored").value || "").trim();
     
    if (!aOk || !bOk) {
      var st = $("fetchStatus"); g.status = "nodata"; g.err = (st && st.textContent ? st.textContent.trim() : "No recent stats found").slice(0, 160); g.at = Date.now(); return;
    }
    if (!sameSelection(g)) { setErr(g, "Interrupted: the main screen was changed during the run. Tap Predict to retry."); return; }
    


    if (!Object.keys(AP_FIELD).some(function (k) { var el = $(AP_FIELD[k]); return el && String(el.value || "").trim() !== ""; })) { noLines(g, "No market lines for this match yet"); return; }
    g.lineStatus = "loaded";
    g.lineErr = "";
    if (startedMeanwhile()) return;
    root.__ihAutoParlayRun = true;
    var rr; try { rr = await withTimeout(runEngine(), 20000); } finally { root.__ihAutoParlayRun = false; }
    if (rr === "__timeout__") { setErr(g, "Run timed out"); return; }
    if (!sameSelection(g)) { setErr(g, "Interrupted: the main screen was changed during the run. Tap Predict to retry."); return; }
    var picks = root.__lastRunFinalPicks, meta = root.__lastRunFixtureMeta || {};
    var normTeam = function (v) { return String(v || "").toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); };
    var metaHome = String(meta.homeTeam || meta.homeTeamName || "").trim(), metaAway = String(meta.awayTeam || meta.awayTeamName || "").trim();
    var comparableEventIds = !!(meta.eventId && g.value);
    if ((comparableEventIds && String(meta.eventId) !== String(g.value)) ||
        (!comparableEventIds && g.home && g.away && metaHome && metaAway && (normTeam(g.home) !== normTeam(metaHome) || normTeam(g.away) !== normTeam(metaAway)))) {
      setErr(g, "Fixture identity mismatch: selected " + g.home + " vs " + g.away + ", engine returned " + (metaHome || "?") + " vs " + (metaAway || "?") + ". Leg was not saved.");
      return;
    }
     
    if (!Array.isArray(picks) || !picks.length) {
      var rt = $("results"), txt = rt && rt.textContent ? rt.textContent.replace(/\s+/g, " ").trim().slice(0, 160) : "";
      g.status = "nodata"; g.err = txt || "Engine returned no result"; g.at = Date.now(); g.projections = []; return;
    }
    if (startedMeanwhile()) return;
    apFinishGame(g, picks, meta);
  }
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
      return { market: marketName(p), marketKey: String(p.marketKey || ""), line: isFinite(ln) ? ln : null, projection: isFinite(proj) ? proj : null, pick: rawPick || "NO PLAY", grade: ihNormalizeGradeLabel(p.confidenceDisplay || p.confidence || ""), win: fin(p.winProbability) ? Number(p.winProbability) : null, lock: !!p.isLock, reason: String(p.noPlayReason || p.whyPick || p.note || "") };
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

   
  var _wakeTurn = 0, _wakeP = null;
  function acquireWake() {
    if (!navigator.wakeLock || ctx.wake) return Promise.resolve();
    if (_wakeP) return _wakeP;
    var turn = _wakeTurn, own = _wakeP = navigator.wakeLock.request("screen").then(function (w) {
      if (_wakeP === own) _wakeP = null;
      if (turn !== _wakeTurn) { w.release(); return; }
      ctx.wake = w;
      w.addEventListener && w.addEventListener("release", function () { if (ctx.wake === w) ctx.wake = null; });
    }, function () { if (_wakeP === own) _wakeP = null; });
    return own;
  }
   
  function releaseWake() { _wakeTurn++; _wakeP = null; try { if (ctx.wake) ctx.wake.release(); } catch (e) {} ctx.wake = null; }

   
  function sigOfLines(lines) { var o = {}; Object.keys(lines || {}).forEach(function (k) { o[k] = Number(lines[k].line); }); return Object.keys(o).length ? o : null; }
