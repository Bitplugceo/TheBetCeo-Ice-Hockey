/* PART of index.html. Inside , piece 4 of 4. */

  async function runEngine() {
    if (window.__engineRunInProgress) return { ok: false, reason: "run-in-progress" };
    const _runGen = Number(window.__ihMatchGen || 0), _runSeq = Number(window.__ihRunSeq || 0);
    const _abandoned = () => Number(window.__ihMatchGen || 0) !== _runGen || Number(window.__ihRunSeq || 0) !== _runSeq;
    const runBtn = byId("runBtn");
    window.__engineRunInProgress = true;
    if (runBtn) runBtn.disabled = true;
    const fail = function (msg, reason) {
      try { setStatusText("❌ " + msg, "err"); } catch (_e) {}
      return { ok: false, sport: "ice-hockey", reason: reason || "invalid-input", message: msg };
    };
    try {
      const league = String(byId("leagueSelect") && byId("leagueSelect").value || "");
      if (!window.isIceHockeyLeague(league)) return fail("Select an ice hockey league first.", "no-league");
      const home = String(byId("teamAName") && byId("teamAName").value || "").trim(), away = String(byId("teamBName") && byId("teamBName").value || "").trim();
      if (!home || !away) return fail("Enter both team names first.", "no-teams");
      const rd = readInputs();
      if (rd.errs.length) return fail("Fix the highlighted lists: " + rd.errs.join("; "), "bad-lists");
      const inp = rd.inp;
      const short = ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed"].filter(function (k) { return !inp[k] || inp[k].length < CFG.MIN_GAMES; });
      if (short.length) {
        try { resetResultsTable(); } catch (_e) {}
        return fail("Need at least " + CFG.MIN_GAMES + " games in each full-time list (missing or too short: " + short.join(", ") + "). Fetch team data first.", "insufficient-data");
      }
      const meta = window.getSelectedIceHockeyLeagueMeta();
      const soon = function (p, ms) { return Promise.race([p, new Promise(function (res) { setTimeout(function () { res(null); }, ms); })]); };
      const base = await soon(leagueBase(meta), window.IH_SHADOW === true ? 60000 : 5000);
      if (_abandoned()) return { ok: false, sport: "ice-hockey", reason: "abandoned" };
      const fixture = { home: home, away: away };
      const seen = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
      const rate = window.ihRatings ? await soon(Promise.all([window.ihRatings.ready(), window.engineAbsences ? window.engineAbsences.ready(3000) : null]).then(function () { return window.ihRatings.find({ eventId: seen.eventId, homeId: selectedTeamIds.A, awayId: selectedTeamIds.B, startMs: Date.parse(seen.eventDate || "") }); }), window.IH_SHADOW === true ? 20000 : 4000) : null;
      /* Design: Run waits for special-teams stats only while the learner has them live in a market; otherwise it uses what is already on the phone. */
      const advLive = typeof window.ihALAdvWeight === "function" && ["ft", "p1", "team_a", "team_b"].some(function (k) { return window.ihALAdvWeight(k) > 0; });
      try { inp.adv = await soon(ihAdvLoad(), window.IH_SHADOW === true ? 20000 : advLive ? 3000 : 0) || { ok: false, why: "special-teams stats did not answer in time" }; } catch (_advErr) { inp.adv = { ok: false, why: "special-teams stats: " + String(_advErr && _advErr.message || _advErr).slice(0, 80) }; }
      /* the learner's records say which league or market is on hold: a run waits for them, at most 8 seconds (the phone's storage gives up after 7) */
      try { if (typeof window.ihALGetState === "function" && (window.ihALGetState() || {}).dbStatus === "opening") await soon(window.ihALInit(), 8000); } catch (_learnerWaitError) {}
      if (_abandoned()) return { ok: false, sport: "ice-hockey", reason: "abandoned" };
      /* Batch 5 context inputs: venue/format from Batch 1 keep-fields
         stash, absences from the proven-absences file, rest from the
         last game dates already read. Anything absent stays unknown. */
      try {
        const ctx = {};
        const stash = window.__ihLineStash || {};
        Object.keys(stash).forEach(function (k) { const s = stash[k];
          if (s && String(s.eventId) === String(seen.eventId) && (s.venue || s.format)) ctx.venue = { venue: s.venue || null, format: s.format || null, periods: Number(s.format) || undefined }; });
        const miss = window.engineAbsences ? window.engineAbsences.find({ event: seen.eventId, a: selectedTeamIds.A, b: selectedTeamIds.B, start: Date.parse(seen.eventDate || "") }) : null;
        if (miss && Number.isFinite(Number(miss.d))) ctx.absences = { homeValue: Math.max(0, -Number(miss.d)), awayValue: Math.max(0, Number(miss.d)) };
        const lastDay = (side) => { try { const rows = AppState.context.data[side].overall.gameRows5 || [];
          const ts = rows.map((r) => Date.parse(r.date || r.eventDate || "")).filter(Number.isFinite);
          const start = Date.parse(seen.eventDate || ""); if (!ts.length || !Number.isFinite(start)) return null;
          return Math.max(0, Math.floor((start - Math.max.apply(null, ts)) / 86400000) - 1); } catch (_e) { return null; } };
        const rA = lastDay("A"), rB = lastDay("B");
        if (rA !== null && rB !== null) ctx.rest = { homeDays: rA, awayDays: rB };
        inp.context = ctx;
      } catch (_ctxInErr) {}
      /* Remaining: live goalie/xG/PP supply (cached, budgeted,
         refusal = unknown wider) raced so it never blocks the run;
         calibration producer publishes settled-evidence rows. */
      try { if (window.IHSupply) window.IHSupply.publish(); } catch (_pubErr) {}
      try {
        if (window.IHSupply && !window.__ihFastVerifySnap) {
          const _sup = await soon(window.IHSupply.supply(fixture), window.IH_SHADOW === true ? 20000 : 4000);
          if (_sup) inp.context = Object.assign({}, inp.context || {}, _sup);
        }
      } catch (_supErr) {}
      const out = runModel(inp, base, fixture, rate);
      /* Batch 1 league scope from league meta: outside named scope, junior,
         exhibition, simulated or unknown = NO PLAY, never guessed. */
      try {
        const _sc = window.IHBatch1 && meta ? window.IHBatch1.scope(meta.name, meta.category) : null;
        if (_sc && !_sc.playable) (out.picks || []).forEach(function (p) {
          if (p && p.pick !== "NO PLAY" && p.pick !== "LINE UNAVAILABLE") {
            p.blockedPick = p.blockedPick || p.pick; forcePickNoPlayWithNote(p, _sc.reason);
            p.noPlay = true; p.status = "NO PLAY"; p.scopeGroup = null;
          }
        }); else if (_sc) (out.picks || []).forEach(function (p) { if (p) p.scopeGroup = _sc.group; });
      } catch (_scopeErr) {}
      try { if (typeof window.applyIHMarketGate === "function") window.applyIHMarketGate(out.picks, inp, league, typeof inp !== "undefined" ? inp : null); } catch (_gateErr) { try { engineDebug && engineDebug("IH market gate failed", { error: _gateErr && _gateErr.message || String(_gateErr) }); } catch (_gdErr) {} }
      (out.picks || []).forEach(function (p) { try { if (typeof window.ihApplyAutoPauseGate === "function") window.ihApplyAutoPauseGate(p, league); } catch (_apErr) { ihGateFailed(p, "auto-pause"); } });
      /* SportyBet-first: only SportyBet-listed market+line may play;
         Bangbet/Superbet fill inside that universe only. */
      try { if (typeof ihSportyFirstRows === "function") ihSportyFirstRows(out.picks); } catch (_sfErr) {}
      try { ihPricePass(out.picks); } catch (_priceErr) { (out.picks || []).forEach(function (p) { if (p && p.pick !== "NO PLAY" && p.noPlay !== true) { p.paid = null; p.blockedPick = p.blockedPick || p.pick; forcePickNoPlayWithNote(p, PriceRule.NO_PRICE); p.noPlay = true; p.status = "NO PLAY"; } }); } /* prices that could not be read are no prices */
      try {
        const _unifiedSim = ihBuildUnifiedFullMarketSimulation({
          league: league, teamAFT: out.model.lamH, teamBFT: out.model.lamA, size: out.model.size, share: out.model.share, model: out.model,
          seedKey: String(home + "|" + away), teamAName: home, teamBName: away,
          asOf: (typeof getCurrentFixtureMeta === "function" ? (getCurrentFixtureMeta() || {}) : {}).eventDate || ""
        });
        window.__ihUnifiedMarketSimulation = _unifiedSim;
        if (_unifiedSim && _unifiedSim.ok === true) {
          out.picks.forEach(function (p) { try { ihApplyUnifiedSimulationToPick(p, _unifiedSim); } catch (_simApplyErr) {} });
        }
      } catch (_simErr) { window.__ihUnifiedMarketSimulation = { ok: false, reason: String(_simErr && _simErr.message || _simErr), simulations: 0, markets: {}, samples: null, meta: {} }; }
      try { ihMergeT6IntoIntegrity(out.picks); } catch (_t6GateErr) {}
      { const least = Math.min.apply(null, ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed"].map(function (k) { return (inp[k] || []).length; })), dq = DataQuality.count(least, !!(inp.aFTH2H && inp.bFTH2H && inp.aFTH2H.length && inp.bFTH2H.length)); out.picks.forEach(function (p) { if (p) p.dq = dq; }); }
      const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : {};
      window.__lastRunParsed = inp;
      window.__lastRunFinalPicks = out.picks;
      window.__lastRunFinalLines = inp.lines;
      window.__lastRunLeague = league;
      window.__lastRunFixtureMeta = fm;
      /* Design: Every prediction reaches the learner, NO PLAY included. */
      try { if (typeof window.ihALCapturePredictionBatch === "function" && !window.__ihFastVerifySnap && !ihOnlyShown()) window.ihALCapturePredictionBatch({ finalPicks: out.picks, finalLines: inp.lines, league: league, fixtureMeta: fm }); } catch (_capErr) {}
      /* Batch 3: prediction evidence (with qLo/qHi/nEff) to the Batch 2
         POST route. Fire-and-forget, 15s timeout, failure changes no pick. */
      try {
        if (window.IHBatch3 && fm.eventId && !window.__ihFastVerifySnap && !ihOnlyShown()) {
          const _base = typeof IH_WORKER_BASE_URL === "string" ? IH_WORKER_BASE_URL.replace(/\/+$/, "") : "";
          const _user = typeof getTrackerUserKey === "function" ? String(getTrackerUserKey() || "") : "";
          if (_base && /^[a-zA-Z0-9_-]{8,120}$/.test(_user)) {
            const _rec = window.IHBatch3.evidenceRecord({ eventId: fm.eventId, at: Date.now(), league: meta && meta.name, cat: meta && meta.category, home: home, away: away, hid: selectedTeamIds.A, aid: selectedTeamIds.B, start: Date.parse(fm.eventDate || "") || null, model: MODEL_ID, picks: out.picks, candidates: window.__ihLastModel ? [{ key: window.__ihLastModel.intervalSource || "model", c: window.__ihLastModel.t != null ? window.__ihLastModel.t : window.__ihLastModel.lamH + window.__ihLastModel.lamA, d: window.__ihLastModel.d != null ? window.__ihLastModel.d : window.__ihLastModel.lamH - window.__ihLastModel.lamA, sigR: window.__ihLastModel.sigD || null, nEff: window.__ihLastModel.nEff || null }] : [] });
            _rec.priceReceipt = (out.picks.find(function (p) { return p && p.priceReceipt; }) || {}).priceReceipt || null;
            if (window.IHSupply && window.IHSupply.queueEvidence) {
              window.IHSupply.queueEvidence(_rec);
              window.IHSupply.flushEvidence(_base, _user).catch(function () {});
            } else fetch(_base + "/evidence/v2/predictions", { method: "POST", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/json", "X-Engine-User": _user }, body: JSON.stringify({ records: [_rec] }) }).catch(function () {});
          }
        }
      } catch (_evErr) {}
      renderResults(out.picks, fixture, out.model);
      const plays = out.picks.filter(function (p) { return !!p.confidence && p.trackable !== false && p.marketKey !== "winner_total"; });
      let tracked = 0;
      if (plays.length && !window.__ihAutoParlayRun && !ihOnlyShown() && typeof addTrackedPicks === "function") {
        const now = new Date().toISOString();
        const listMin = Math.min.apply(null, ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed"].map(function (k) { return inp[k].length; }));
        const quality = typeof window.ihDataQuality === "function" ? window.ihDataQuality({ sampleTier: listMin >= 5 ? "full" : listMin >= 4 ? "thin" : "insufficient", hasH2H: !!(inp.aFTH2H && inp.bFTH2H && inp.aFTH2H.length && inp.bFTH2H.length) }) : null;
        const payload = plays.map(function (p) {
          return Object.assign({}, p, {
            dataQuality: quality,
            league: league, eventId: fm.eventId || "", eventDate: fm.eventDate || null, homeTeam: fm.homeTeam || home, awayTeam: fm.awayTeam || away,
            homeId: selectedTeamIds.A || null, awayId: selectedTeamIds.B || null, marketName: p.name, lineAtPick: p.line, settlementBasis: window.IHBatch1 ? window.IHBatch1.basis(p.marketKey) : undefined, scopeGroup: p.scopeGroup || undefined, paidAtPick: PriceRule.price(p.paid) || undefined, priceReceipt: p.priceReceipt || PriceReceipt.missing(p, "NO_PRICE_PASS_RECEIPT"), createdAt: now, inputSource: MODEL_ID, modelVersion: MODEL_ID,
          }, window.IH_SHADOW === true ? { auto: true } : {});
        });
        try { tracked = await addTrackedPicks(payload) === true ? payload.length : 0; } catch (_t) { try { engineDebug("Tracking hockey picks failed", { error: _t && _t.message }); } catch (_e) {} }
      }
      const unavailable = out.picks.filter(function (p) { return p && p.pick === "LINE UNAVAILABLE"; }).length;
      setStatusText("✅ " + plays.length + " actionable play" + (plays.length === 1 ? "" : "s") + " of " + out.picks.length + " output rows" + (tracked ? " — saved to tracker" : "") + (unavailable ? " · " + unavailable + " lines not offered by the bookmaker" : "") + ". Expected regulation goals " + f1(out.model.lamH) + " – " + f1(out.model.lamA) + ".", unavailable ? "note" : "ok");
      try { engineDebug("Ice hockey model run", { model: MODEL_ID, formula: out.model.formula, lamH: out.model.lamH, lamA: out.model.lamA, picks: out.picks.length, plays: plays.length, leagueBase: !!base }); } catch (_e) {}
      return { ok: true, sport: "ice-hockey", model: MODEL_ID, picks: out.picks };
    } catch (err) {
      return fail("Model run failed: " + (err && err.message || err), "error");
    } finally {
      if (!_abandoned()) {
        window.__engineRunInProgress = false;
        if (runBtn) runBtn.disabled = false;
      }
    }
  }
  window.runEngine = runEngine;
  function warm(inputsP) { try { leagueBase(window.getSelectedIceHockeyLeagueMeta()); } catch (_w) {} try { window.ihRatings.pull(); window.engineAbsences.pull(); } catch (_r) {} Promise.resolve(inputsP).then(function () { return ihAdvLoad(); }).catch(function () {}); }
  function carry() {
    const meta = window.getSelectedIceHockeyLeagueMeta(), st = ihAdvStore(), adv = {};
    ihAdvRowsFor("A").concat(ihAdvRowsFor("B")).forEach(function (r) { const k = String(r && r.eventId || ""); if (st[k]) adv[k] = st[k]; });
    return { league: meta && meta.id || "", base: meta && baseCache.get(meta.id) || null, adv: adv };
  }
