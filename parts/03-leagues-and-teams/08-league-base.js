/* PART of index.html. Inside , piece 1 of 4. */
(function () {
  "use strict";
  const MODEL_ID = "ih-poisson-v1";
  /* Design: The formula stands in shared/ih-formula.js (copied above): the backtest plays every past season with the same text. This script reads the page,
     asks the formula and shows the answer. */
  const F = IHFormula, pmf = F.pmf, overUnder = F.overUnder;
  const CFG = {
    MIN_GAMES: F.MIN_GAMES,
    MAX_GOALS: F.MAX_GOALS,
    /* Design: a grade is the model's win chance at the played line, the same cuts in every engine; below 55% is NO PLAY */
    GRADE_TOTAL: { A: 0.65, B: 0.58, C: 0.55 },
    GRADE_WINNER: { A: 0.65, B: 0.58, C: 0.55 },
  };
  const byId = function (id) { return document.getElementById(id); };

  function series(id) {
    const v = parseGames(id);
    if (v && v.err) return { err: id + ": " + v.err };
    return Array.isArray(v) ? v : null;
  }
  const baseCache = new Map();
  const leagueStatsFromRows = F.league;
  /* LOCKED INPUT leagueBase: owner order, do not change. */
  async function leagueBase(meta) {
    if (!meta || !meta.id || typeof window.srHockeySeasonEvents !== "function") return null;
    if (baseCache.has(meta.id)) return baseCache.get(meta.id);
    let base = null;
    try {
      const evs = await window.srHockeySeasonEvents(meta);
      const rows = [];
      evs.forEach(function (ev) {
        if (ev.status.type !== "finished") return;
        const h = hockeyPeriodGoals(ev.homeScore), a = hockeyPeriodGoals(ev.awayScore);
        const wentOT = ev.status.description && /overtime|penalt/i.test(ev.status.description);
        const hr = Number.isFinite(h.regulation) ? h.regulation : (wentOT ? NaN : hockeyFinalGoals(ev.homeScore));
        const ar = Number.isFinite(a.regulation) ? a.regulation : (wentOT ? NaN : hockeyFinalGoals(ev.awayScore));
        if (!Number.isInteger(hr) || !Number.isInteger(ar)) return;
        rows.push({ h: ev.homeTeam.id, a: ev.awayTeam.id, hg: hr, ag: ar, p: h.periodsComplete && a.periodsComplete ? [0, 1, 2].map(function (i) { return h.p[i] + a.p[i]; }) : null });
      });
      base = leagueStatsFromRows(rows);
    } catch (_e) { return null; }
    baseCache.set(meta.id, base);
    return base;
  }
  /* END LOCKED INPUT */

  /* Design: The ratings of the day say how many goals to expect (rate, from window.ihRatings); without them the last games do. Both go through the real
     spread of hockey scores. Every pick carries the version of both: formula / ratings. */
  function buildModel(inp, base, rate) {
    let neutral = false; try { neutral = typeof ihIsNeutralFixture === "function" && !!ihIsNeutralFixture(); } catch (_n) {}
    /* Batch 4: ratings and last-5 blend by evidence (no 4-day cliff, age
       widens variance); one coherent grid for every market. Unknown/thin
       rated teams bridge at league average with a placeholder offset. */
    let fb = null; try { fb = F.fromLast(inp, base, { neutral: neutral }); } catch (_fb) { fb = null; }
    const B3 = window.IHBatch3, B4 = window.IHBatch4;
    let nA = 5, nB = 5;
    try { if (B3) { nA = B3.effectiveN(inp.aFTScored, inp.aFTScoredHome); nB = B3.effectiveN(inp.bFTScored, inp.bFTScoredAway); } } catch (_e) {}
    let m, sig = null;
    if (rate && B4) {
      const rated = F.rated(rate);
      const meta = { n: Number(rate.n) || 0, ageDays: Number(rate.ageDays) || 0, vt: rate.vt, vd: rate.vd, fallbackNEff: Math.min(nA, nB) };
      const bl = (meta.n >= F.MIN_GAMES) ? B4.blend(rated, fb, meta)
        : B4.blend(rated, fb, Object.assign({}, meta, { n: meta.n }));
      m = B4.grid(bl.t, bl.d, bl.share, {});
      m.sigT = bl.sigT; m.sigD = bl.sigD; m.nEff = bl.nEff; m.wRated = bl.wRated;
      m.intervalSource = "blend-evidence"; sig = bl;
      if (meta.n < F.MIN_GAMES) { const br = B4.bridge({ leagueT: bl.t, levelSteps: 1 }); m.bridgeWhy = br.why; m.sigD = Math.max(m.sigD, br.sigD * (1 - bl.wRated)); }
    } else if (B4) {
      m = fb ? B4.grid(fb.lamH + fb.lamA, fb.lamH - fb.lamA, fb.share, {}) : B4.grid(5.6, 0, [0.31, 0.35, 0.34], {});
      if (B3) { const s = B3.fallbackSigma(nA, nB); m.sigT = s.sigT; m.sigD = s.sigD; }
      m.nEff = Math.round(Math.min(nA, nB) * 10) / 10; m.wRated = 0;
      m.intervalSource = "fallback-effective-n";
    } else {
      m = rate ? F.rated(rate) : fb;
      if (!m) m = F.scores(5.6, 0, [0.31, 0.35, 0.34]);
    }
    m.formula = F.ID + "/" + (rate ? rate.id : "last5");
    return m;
  }
