/* PART of index.html. Inside , piece 3 of 4. */
  function ihApplyUnifiedSimulationToPick(p, sim) {
    if (!p || !sim || sim.ok !== true) return p;
    var mk = String(p.marketKey || "").toLowerCase();
    var _requiredSimMarkets = { ft: 1, team_a: 1, team_b: 1, p1: 1, q1: 1, winner: 1, handicap: 1, hq: 1, lq: 1 };
    var sampleKey = mk;
    if (mk === "q1") sampleKey = "p1";
    if (mk === "winner") sampleKey = "winner_margin";
    if (mk === "handicap") sampleKey = "handicap_margin";
    var arr = sim.samples && Array.isArray(sim.samples[sampleKey]) ? sim.samples[sampleKey] : (sim.samples && Array.isArray(sim.samples[mk]) ? sim.samples[mk] : null);
    if (!arr) {
      if (p.pick !== "NO PLAY" && _requiredSimMarkets[mk] && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified simulation distribution unavailable for this market; no old probability fallback was used.");
      if (_requiredSimMarkets[mk]) { p.winProbability = null; p.pushProbability = null; p.lossProbability = null; }
      return p;
    }
    var profile = null, selected = NaN, opposite = NaN, push = 0;
    if (mk === "handicap") {
      if (!ihStrictFinite(p.line)) { if (p.pick !== "NO PLAY" && typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified simulation could not produce a valid handicap distribution."); p.winProbability = null; p.pushProbability = null; p.lossProbability = null; return p; }
      var fm = Array.isArray(sim.samples.winner_margin) ? sim.samples.winner_margin : [], hl = Number(p.line), ca = 0, cb = 0, cp = 0;
      fm.forEach(function (m) { var v = m + hl; if (v > 1e-9) ca++; else if (v < -1e-9) cb++; else cp++; });
      var fn = fm.length || 1, isA = String(p.side || "").toUpperCase() === "TEAM_A";
      profile = { n: fm.length, mean: null, sd: null, over: ca / fn, under: cb / fn, push: cp / fn };
      selected = isA ? ca / fn : cb / fn; opposite = isA ? cb / fn : ca / fn;
    } else if (mk === "winner") {
      profile = ihUnifiedSimMarginSummary(sim.samples.winner_margin || [], 0);
      var ws = String(p.pick || "").toUpperCase(), wsd = String(p.side || "").toUpperCase();
      var pickIsB = wsd === "TEAM_B" || (wsd !== "TEAM_A" && (ws.indexOf("TEAM B") >= 0 || ws.indexOf("AWAY") >= 0));
      selected = pickIsB ? profile.under : profile.over; opposite = pickIsB ? profile.over : profile.under;
    } else {
      profile = ihUnifiedSimSummary(arr, Number(p.line));
      var txt = String(p.pick || "").toUpperCase();
      if (txt.indexOf("OVER") === 0) { selected = profile.over; opposite = profile.under; }
      else if (txt.indexOf("UNDER") === 0) { selected = profile.under; opposite = profile.over; }
      else return p;
    }
    if (!profile) return p;
    push = Number.isFinite(profile.push) ? profile.push : 0;
    var cond = selected != null && Number.isFinite(Number(selected)) ? Number(selected) / Math.max(1e-12, 1 - push) : NaN;
    p.fullMarketSimulation = { version: sim.version, marketKey: mk, simulations: sim.simulations, validSimulations: Number(sim.validSimulations) || 0,
      mean: ihStrictFinite(profile.mean) ? Number(profile.mean) : null, sd: ihStrictFinite(profile.sd) ? Number(profile.sd) : null,
      pOver: ihStrictFinite(profile.over) ? Number(profile.over) : null, pUnder: ihStrictFinite(profile.under) ? Number(profile.under) : null, pPush: push,
      selectedWin: ihStrictFinite(selected) ? Number(selected) : null, selectedConditionalWin: ihStrictFinite(cond) ? Number(cond) : null,
      source: "unified 6,000-outcome full-game ice hockey simulation", uncertaintySource: sim.meta.uncertaintySource,
      settlementStatus: (mk === "winner" || mk === "handicap") ? "OT_INCLUSIVE" : "REGULATION_ONLY" };
    if (Number.isFinite(cond)) {
      p.simWinProbability = cond;
      p.simulationSettlementStatus = p.fullMarketSimulation.settlementStatus;
    }
    return p;
  }

  window.applyIHMarketGate = function (picks, rawMarketInputs, league, parsed) {
    if (!Array.isArray(picks)) return picks;
    picks.forEach((p) => {
      try {
        if (p && p.honestStopped === true && p.pick === "NO PLAY") { ihLast5Shown(p); return; }
        if (!p || !p.marketKey || p.pick === "NO PLAY" || p.pick === "\u2014") return;
        const originalCandidatePick = p.pick;
        if (typeof ihLast5ApplyGate === "function" && ihLast5ApplyGate(p, rawMarketInputs)) {
          if (p.pick === "NO PLAY" || p.noPlay === true) {
            p.blockedPick = p.blockedPick || originalCandidatePick;
            p.marketIntegrityExpected = true;
            p.marketIntegrity = { status:"BLOCK", side:(String(originalCandidatePick||"").toUpperCase().startsWith("UNDER")?"UNDER":String(originalCandidatePick||"").toUpperCase().startsWith("OVER")?"OVER":"QUALIFICATION"),
              signals:[{id:"QUALIFICATION",level:"BLOCK",note:String(p.noPlayReason||p.whyPick||"Mandatory qualification gate blocked this candidate.")}], baitAligned:false };
          }
          return;
        }
 /* also a pick that was checked before */
        p.marketIntegrityExpected = true;
        const txt = String(p.pick || "").toUpperCase();
        p.marketIntegrity = { status: "CLEAR", side: txt.startsWith("UNDER") ? "UNDER" : txt.startsWith("OVER") ? "OVER" : (txt === "HOME" || txt === "AWAY" ? txt : ""), signals: [], baitAligned: false };
      } catch (_gatePickErr) { ihGateFailed(p, "last five games and head-to-head"); }
    });
    return picks;
  };
