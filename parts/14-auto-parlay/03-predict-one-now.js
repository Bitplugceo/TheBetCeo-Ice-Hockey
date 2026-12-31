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
