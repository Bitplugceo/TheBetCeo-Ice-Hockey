/* PART of index.html. Inside , piece 3 of 4. */
  function ihLockOldChoose(g) {
    let best = -1, bs = -Infinity;
    g.forEach(function (r, i) { const sc = LockRankV1.gradeRank(r.grade) * 100 + (Number.isFinite(r.wp) ? r.wp : 0); if (sc > bs) { bs = sc; best = i; } });
    return best;
  }
  function ihLockRankChoose(elig, oldIdx, league) {
    if (!window.LockRankV1) return { idx: oldIdx, oldIdx: oldIdx, newIdx: oldIdx, rule: "current", why: "" };
    const hist = ihLockHistory();
    const cands = elig.map(function (p) { return { p: ihLockDecisive(p), grade: p.confidence, market: p.marketKey, league: league }; });
    return window.LockRankV1.choose(cands, oldIdx, hist.rows, { sig: hist.sig, gradeFirst: true, oldChoose: ihLockOldChoose, gameMs: 3 * 3600e3 });
  }

  const esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function renderResults(picks, fixture, model) {
    const t = byId("results");
    if (!t) return;
    let html = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
    const GR = { A: 3, B: 2, C: 1 }; let lock = null;
    picks.forEach(function (p) {
      p.isLock = false;
      if (!p.confidence || p.trackable === false || p.marketKey === "winner_total") return;
      const wp = Number(p.winProbability), sc = (GR[String(p.confidence).toUpperCase()] || 0) * 100 + (Number.isFinite(wp) ? wp : 0);
      if (!lock || sc > lock.sc) lock = { p: p, sc: sc };
    });
    const elig = picks.filter(function (p) { return p.confidence && p.trackable !== false && p.marketKey !== "winner_total"; });
    const lgNow = String(byId("leagueSelect") && byId("leagueSelect").value || "");
    const lr = ihLockRankChoose(elig, lock ? elig.indexOf(lock.p) : -1, lgNow);
    elig.forEach(function (p, i) { p.lockOld = i === lr.oldIdx; p.lockNew = i === lr.newIdx; p.lockRule = lr.rule; p.lockWhy = ""; });
    if (lr.idx >= 0) { elig[lr.idx].isLock = true; elig[lr.idx].lockWhy = window.LockRankV1 ? window.LockRankV1.describe(lr) : ""; }
    picks.forEach(function (p) {
      const play = !!p.confidence;
      const mk = p.marketKey, sided = mk === "winner" || mk === "handicap", both = mk === "winner_total", A = fixture && fixture.home || "Team A", B = fixture && fixture.away || "Team B";
      const proj = Number(both ? p.projGoals : p.proj), edgeV = sided || both ? p.edgeGoals : p.edge, sideA = p.side === "TEAM_A" || /^home/i.test(String(p.side || ""));
      const projTxt = !Number.isFinite(proj) ? "NaN" : sided ? (play ? TableView.side(sideA) : Number(edgeV) ? TableView.side(Number(edgeV) > 0, true) : "NaN") : TableView.num(proj);
      const cls = !play ? "pred-noplay" : sided || both ? (sideA ? "pred-home" : "pred-away") : (p.side === "Over" ? "pred-over" : "pred-under");
      html += "<tr><td>" + esc(p.name) + "</td><td>" + projTxt + "</td><td>" + TableView.edge(edgeV) + "</td><td class=\"" + (play ? getConfidenceClass(p.confidence) : "conf-none") + "\">" + TableView.shown(p.confidence) + "</td>" +
        "<td class=\"" + cls + "\" style=\"white-space:nowrap;font-size:11px;" + (play ? "" : "opacity:0.85;") + "\" title=\"" + esc((p.isLock ? (p.lockWhy || "🔒 Lock pick: strongest qualifying pick of this match.") + " " : "") + (play ? p.whyPick : p.noPlayReason)) + "\"><div style=\"display:inline-block\"><span class=\"ih-why-toggle\">" + esc(play ? (mk === "handicap" ? TableView.hcpPick(sideA ? "home" : "away", A, B, p.line) : p.pick) : "NO PLAY ⓘ") + (p.isLock ? " <span class=\"lock\">🔒</span>" : "") + "</span>" +
        "<details class=\"why-pick-details\"><summary style=\"display:none\"></summary><div class=\"why-pick-body\"><ul class=\"why-pick-list\">" +
        shortWhy(p, play, fixture).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div></details></div></td></tr>";
    });
    t.innerHTML = html;
    t.style.display = "table";
    t.querySelectorAll(".ih-why-toggle").forEach(function (sp) { TableView.toggle(sp, sp.parentNode.querySelector("details")); });
  }
  /* Design: "Why this pick" shows only the grade, the H2H check, projection vs edge, and Required. */
  function shortWhy(p, play, fixture) {
    const more = [], st = p.meetingsForm || p.lastFive, h = st && st.h2h, mk = String(p.marketKey || ""), sided = mk === "winner" || mk === "handicap", margin = sided || mk === "winner_total";
    const pr = mk === "winner_total" ? p.projGoals : p.proj, ln0 = p.line != null && p.line !== "" ? Number(p.line) : NaN, ed = margin ? p.edgeGoals : p.edge;
    const A = fixture && fixture.home || "Team A", B = fixture && fixture.away || "Team B", sideB = p.side === "TEAM_B" || !p.side && Number(ed) < 0;
    const need = Math.max(Number(p.effectiveThreshold) > 0 ? Number(p.effectiveThreshold) : (margin ? CFG.GRADE_WINNER : CFG.GRADE_TOTAL).C, Number(p.honestFrom) || 0) /* with the honest chance live, the higher of the two is what a pick needs */, wp = Number(p.winProbability), push = Number(p.pushProbability) || 0, chance = wp > 0 ? wp / Math.max(1e-9, 1 - push) : null;
    if (window.IH_SHADOW !== true) { const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {}, ids = [fm.eventId, byId("fixtureSelect") && byId("fixtureSelect").value].filter(Boolean); let ln = ""; try { ln = ids.length ? window.ihOnePick.boxLine(p, ids) : ""; } catch (_ln) {} if (ln) more.push(ln); }
    return TableView.why({ lockWhy: p.isLock ? p.lockWhy : "", grade: play ? String(p.confidence) : "", noPlay: p.noPlayReason || p.whyPick, chance: chance,
      h2h: h && Number(h.used) > 0 && h.requiredHits != null ? { hits: h.hits, used: h.used, need: h.requiredHits, result: h.status === "FAIL" ? "failed" : h.status === "PASS" ? "passed" : "too few, the form decides alone" } : "NONE", form: st && st.form,
      projection: sided ? TableView.margin(pr, A, B) : TableView.num(pr), line: !Number.isFinite(ln0) || mk === "winner" ? "" : mk === "handicap" ? TableView.hcpPick(sideB ? "away" : "home", A, B, ln0) : String(ln0),
      edge: TableView.edge(ed), unit: " goals", required: "win chance " + pct(need) + (chance ? " (this pick " + pct(chance) + ")" : ""), more: more });
  }

  var IH_UNIFIED_SIM_CONFIG = Object.freeze({ version: "unified_full_market_sim_v4_regulation_periods_ot_inclusive_ft_hockey", simulations: 6000, minValid: 5000, probabilityTolerance: 1e-9, directionConfidenceZ: 1.96 });
  function ihUnifiedSeedOf(text) {
    var h = 0x811c9dc5, s = String(text || "");
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  function ihUnifiedRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ihUnifiedGamma(rng, shape, scale) {
    if (!(shape > 0) || !(scale > 0)) return NaN;
    if (shape < 1) { var u = Math.max(rng(), 1e-12); return ihUnifiedGamma(rng, 1 + shape, scale) * Math.pow(u, 1 / shape); }
    var d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      var x, v;
      do { x = ihUnifiedNormal(rng); v = 1 + c * x; } while (v <= 0);
      v = v * v * v; var u2 = rng();
      if (u2 < 1 - 0.0331 * x * x * x * x) return d * v * scale;
      if (Math.log(u2) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * scale;
    }
  }
  function ihUnifiedNormal(rng) {
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function ihUnifiedPoisson(rng, lambda) {
    if (!(lambda > 0)) return 0;
    if (lambda > 30) {
      var x = ihUnifiedNormal(rng) * Math.sqrt(lambda) + lambda;
      return Math.max(0, Math.round(x));
    }
    var L = Math.exp(-lambda), k = 0, p = 1;
    do { k++; p *= rng(); } while (p > L);
    return k - 1;
  }
  function ihUnifiedSimSummary(values, line) {
    var arr = (Array.isArray(values) ? values : []).filter(function (v) { return Number.isFinite(Number(v)); }).map(Number);
    var n = arr.length;
    if (!n) return null;
    var lineN = Number(line);
    var over = 0, under = 0, push = 0, sum = 0;
    arr.forEach(function (v) { if (Number.isFinite(lineN)) { if (v > lineN) over++; else if (v < lineN) under++; else push++; } sum += v; });
    var mean = sum / n;
    var varSum = 0; arr.forEach(function (v) { varSum += (v - mean) * (v - mean); });
    var sd = Math.sqrt(varSum / n);
    return { n: n, mean: mean, sd: sd, over: Number.isFinite(lineN) ? over / n : null, under: Number.isFinite(lineN) ? under / n : null, push: Number.isFinite(lineN) ? push / n : (arr.indexOf(lineN) >= 0 ? 0 : 0), decisiveN: Number.isFinite(lineN) ? (over + under) : n,
      overSE: Number.isFinite(lineN) ? Math.sqrt((over / n) * (1 - over / n) / n) : null, underSE: Number.isFinite(lineN) ? Math.sqrt((under / n) * (1 - under / n) / n) : null, pushSE: Number.isFinite(lineN) ? Math.sqrt((push / n) * (1 - push / n) / n) : null };
  }
  function ihUnifiedSimMarginSummary(values, line) {
    return ihUnifiedSimSummary(values, line);
  }
  function ihBuildUnifiedFullMarketSimulation(opts) {
    opts = opts || {};
    var aMean = Number(opts.teamAFT), bMean = Number(opts.teamBFT);
    var fail = function (reason) { return { ok: false, reason: reason, version: IH_UNIFIED_SIM_CONFIG.version, simulations: 0, markets: {}, samples: null, meta: {} }; };
    if (!(Number.isFinite(aMean) && aMean > 0 && Number.isFinite(bMean) && bMean > 0)) return fail("Both full-game team projections are required.");
    var league = String(opts.league || ""), n = IH_UNIFIED_SIM_CONFIG.simulations;
    var periods = 3;
    var size = Number(opts.size);
    var overdispersed = Number.isFinite(size) && size > 0;
    var share = Array.isArray(opts.share) && opts.share.length === 3 && opts.share.every(function (s) { return Number.isFinite(Number(s)) && Number(s) > 0; })
      ? opts.share.map(Number) : [1 / 3, 1 / 3, 1 / 3];
    var shareSum = share.reduce(function (a, b) { return a + b; }, 0);
    if (!(shareSum > 0)) share = [1 / 3, 1 / 3, 1 / 3]; else share = share.map(function (s) { return s / shareSum; });
    var seedText = [league, opts.seedKey || "", String(opts.teamAName || "A"), String(opts.teamBName || "B"), aMean.toFixed(3), bMean.toFixed(3), String(opts.asOf || ""), IH_UNIFIED_SIM_CONFIG.version].join("|");
    var rng = ihUnifiedRng(ihUnifiedSeedOf(seedText));
    var samples = { ft: [], team_a: [], team_b: [], p1: [], p2: [], p3: [], q1: [], q2: [], q3: [], q4: [], hq: [], lq: [], p1_team_a: [], p1_team_b: [], q1_team_a: [], q1_team_b: [], margin: [], winner_margin: [], handicap_margin: [] };
    var valid = 0;
    var otLambda = 0.55;
    /* Design: With a model at hand the scores are drawn from its own table (level games and close games as often as they really happen), and the goals fall
       into the periods by their share. */
    var cells = opts.model && opts.model.reg && typeof IHFormula !== "undefined" ? IHFormula.cells(opts.model) : null, tie = opts.model ? Number(opts.model.tieHomeWinProbability) : NaN;
    var periodOf = function () { var u = rng(); return u < share[0] ? 0 : u < share[0] + share[1] ? 1 : 2; };
    var drawn = function () { var u = rng(), lo = 0, hi = cells.length - 1; while (lo < hi) { var mid = (lo + hi) >> 1; if (cells[mid][2] < u) lo = mid + 1; else hi = mid; } return cells[lo]; };
    for (var sim = 0; sim < n; sim++) {
      var script = 0.85 + 0.3 * rng();
      var lamA = aMean * script, lamB = bMean * script;
      if (overdispersed) {
        lamA = ihUnifiedGamma(rng, size, lamA / size);
        lamB = ihUnifiedGamma(rng, size, lamB / size);
      }
      var pa = [0, 0, 0], pb = [0, 0, 0], okSim = true;
      if (cells) { var cell = drawn(), g0; for (g0 = 0; g0 < cell[0]; g0++) pa[periodOf()]++; for (g0 = 0; g0 < cell[1]; g0++) pb[periodOf()]++; }
      else for (var per = 0; per < periods; per++) {
        pa[per] = ihUnifiedPoisson(rng, lamA * share[per]);
        pb[per] = ihUnifiedPoisson(rng, lamB * share[per]);
      }
      var aReg = pa[0] + pa[1] + pa[2], bReg = pb[0] + pb[1] + pb[2];
      if (!(aReg >= 0 && bReg >= 0)) { okSim = false; }
      if (!okSim) continue;
      valid++;
      var totals = [pa[0] + pb[0], pa[1] + pb[1], pa[2] + pb[2]];
      var otA = 0, otB = 0, wentOt = aReg === bReg, decidedShootout = false;
      var soA = 0, soB = 0;
      if (wentOt && tie > 0 && tie < 1) { if (rng() < tie) otA = 1; else otB = 1; }
      else if (wentOt) {
        var shA = lamA / Math.max(1e-9, lamA + lamB);
        if (rng() < 1 - Math.exp(-2 * otLambda)) { if (rng() < shA) otA = 1; else otB = 1; }
        else { decidedShootout = true; if (rng() < 0.5) soA = 1; else soB = 1; }
      }
      samples.team_a.push(aReg); samples.team_b.push(bReg);
      samples.ft.push(aReg + bReg);
      samples.p1.push(totals[0]); samples.p2.push(totals[1]); samples.p3.push(totals[2]);
      samples.q1.push(totals[0]); samples.q2.push(totals[1]); samples.q3.push(totals[2]); samples.q4.push(otA + otB);
      samples.p1_team_a.push(pa[0]); samples.p1_team_b.push(pb[0]);
      samples.q1_team_a.push(pa[0]); samples.q1_team_b.push(pb[0]);
      samples.hq.push(Math.max(totals[0], totals[1], totals[2]));
      samples.lq.push(Math.min(totals[0], totals[1], totals[2]));
      var aFinal = aReg + otA + soA, bFinal = bReg + otB + soB;
      samples.margin.push(aReg - bReg);
      samples.winner_margin.push(aFinal - bFinal);
      samples.handicap_margin.push(aReg - bReg);
    }
    if (valid < IH_UNIFIED_SIM_CONFIG.minValid) return fail("Too few valid simulations (" + valid + "); refusing to build market distributions.");
    Object.keys(samples).forEach(function (k) { if (!samples[k].length) delete samples[k]; });
    return { ok: true, version: IH_UNIFIED_SIM_CONFIG.version, simulations: n, validSimulations: valid, samples: samples, markets: {}, meta: { league: league, periods: periods, overtimeModel: { formatKnown: true, otInclusiveWinner: true, regulationHandicap: true, shootoutsDecided: true }, share: share, overdispersed: overdispersed, size: overdispersed ? size : null, uncertaintySource: "per-game scoring-environment script factor" + (overdispersed ? " + negative-binomial overdispersion" : "") } };
  }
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
