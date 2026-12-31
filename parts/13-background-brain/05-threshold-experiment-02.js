/* PART of index.html. Inside , piece 3 of 4. */

  function calibrationLab(rows) {
    var plays = rows.filter(function (r) { return r.settled && r.decision !== "NO PLAY" && r.winProbability !== null && r.winProbability >= 0 && r.winProbability <= 1 && rowWin(r) !== null; });
    var res = { n: plays.length, brier: null, logLoss: null, ece: null, bins: [], grades: [] };
    if (!plays.length) return res;
    var b = 0, ll = 0;
    var bins = [];
    for (var i = 0; i < 10; i++) bins.push({ lo: i / 10, hi: (i + 1) / 10, n: 0, sumP: 0, wins: 0 });
    plays.forEach(function (r) {
      var dec = 1 - (r.pushProbability || 0), q = dec > 0 ? Math.min(1, r.winProbability / dec) : r.winProbability, p = clamp(q, 1e-6, 1 - 1e-6), y = rowWin(r);
      b += (p - y) * (p - y);
      ll += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      var k = Math.min(9, Math.floor(q * 10));
      bins[k].n++; bins[k].sumP += q; bins[k].wins += y;
    });
    var ece = 0;
    res.bins = bins.filter(function (x) { return x.n; }).map(function (x) {
      var avgP = x.sumP / x.n, rate = x.wins / x.n, ci = wilson(x.wins, x.n);
      ece += (x.n / plays.length) * Math.abs(avgP - rate);
      return { range: [x.lo, x.hi], n: x.n, predicted: round(avgP, 4), observed: round(rate, 4), ci: [round(ci[0], 4), round(ci[1], 4)] };
    });
    res.brier = round(b / plays.length, 5);
    res.logLoss = round(ll / plays.length, 5);
    res.ece = round(ece, 4);
    var byGrade = {};
    plays.forEach(function (r) { /* the same picks as in the numbers above */
      var g = byGrade[r.confidence] || (byGrade[r.confidence] = { w: 0, n: 0 });
      g.n++; g.w += rowWin(r);
    });
    res.grades = Object.keys(byGrade).sort().map(function (k) {
      var g = byGrade[k], ci = wilson(g.w, g.n);
      return { grade: k, n: g.n, hitRate: round(g.w / g.n, 4), ci: [round(ci[0], 4), round(ci[1], 4)] };
    });
    return res;
  }


  function categorizeReason(reason) {
    var s = String(reason || "");
    for (var i = 0; i < NO_PLAY_CATEGORIES.length; i++) if (NO_PLAY_CATEGORIES[i].re.test(s)) return NO_PLAY_CATEGORIES[i];
    return { id: "OTHER", learnable: false };
  }

  function noPlayLab(rows) {
    var cats = {};
    rows.forEach(function (r) {
      if (r.decision !== "NO PLAY" || !r.settled) return;
      var c = categorizeReason(r.reason);
      var s = cats[c.id] || (cats[c.id] = { category: c.id, learnable: c.learnable, n: 0, gradable: 0, wins: 0, losses: 0, pushes: 0 });
      s.n++;
      var o = sideOutcome(r);
      if (!o) return;
      s.gradable++;
      if (o === "WIN") s.wins++; else if (o === "LOSS") s.losses++; else s.pushes++;
    });
    return Object.keys(cats).sort().map(function (k) {
      var s = cats[k], n = s.wins + s.losses, ci = wilson(s.wins, n);
      var verdict = n < 30 ? "COLLECTING" : ci[1] < MIN_WIN_RATE ? "BLOCK_IS_PROTECTIVE" : ci[0] > MIN_WIN_RATE ? (s.learnable ? "BLOCK_MAY_BE_COSTING_WINS" : "HARD_GATE_KEPT_REGARDLESS") : "INCONCLUSIVE";
      return { category: s.category, learnable: s.learnable, blocked: s.n, gradable: s.gradable, counterfactualWins: s.wins, counterfactualLosses: s.losses, pushes: s.pushes, counterfactualHitRate: n ? round(s.wins / n, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
    });
  }



  function residualProfile(rows) {
    var res = rows.filter(function (r) { return r.observed && r.projection !== null && r.actual !== null && TOTAL_MARKETS.indexOf(r.market) >= 0; });
    var perEv = perEvent(res, function (r) { return r.actual - r.projection; });
    var bs = clusteredBootstrap(perEv, { seed: "bias|" + perEv.length });
    var all = res.map(function (r) { return r.actual - r.projection; });
    return { n: res.length, events: perEv.length, bias: round(bs.mean, 3), biasCI: [round(bs.lo, 3), round(bs.hi, 3)], residualSd: round(sd(all), 3), mae: round(mean(all.map(Math.abs)), 3) };
  }


  function teamMarketMemory(rows) {
    var league = {}, team = {};
    rows.forEach(function (r) {
      if (!r.settled || r.decision === "NO PLAY" || rowWin(r) === null) return;
      var lk = r.league + "|" + r.market;
      var l = league[lk] || (league[lk] = { w: 0, n: 0 });
      l.w += rowWin(r); l.n++;
      var teams = r.market === "team_a" || /_team_a$/.test(r.market) ? [r.teamA] : r.market === "team_b" || /_team_b$/.test(r.market) ? [r.teamB] : [r.teamA, r.teamB];
      teams.forEach(function (t) {
        if (!t) return;
        var k = r.league + "|" + t + "|" + r.market + "|" + (r.side || "?");
        var s = team[k] || (team[k] = { league: r.league, team: t, market: r.market, side: r.side || null, w: 0, n: 0, lk: lk });
        s.w += rowWin(r); s.n++;
      });
    });
    return Object.keys(team).sort().map(function (k) {
      var s = team[k], parent = league[s.lk], pr = parent && parent.n ? parent.w / parent.n : 0.5;
      var raw = s.w / s.n, shr = shrink(raw, s.n, pr, 20), ci = wilson(s.w, s.n);
      var p = binomLowerTail(s.w, s.n, Math.max(0.01, Math.min(0.99, pr)));
      return { league: s.league, team: s.team, market: s.market, side: s.side, n: s.n, wins: s.w, rawRate: round(raw, 4), shrunkRate: round(shr, 4), leagueRate: round(pr, 4), ci: [round(ci[0], 4), round(ci[1], 4)], pWorseThanLeague: round(p, 5) };
    }).filter(function (x) { return x.n >= 3; });
  }



