/* PART of index.html. Inside , piece 3 of 4. */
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
