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
    const own = rate ? F.rated(rate) : null, m = own || F.fromLast(inp, base, { neutral: neutral });
    m.formula = F.ID + "/" + (own ? rate.id : "last5");
    /* Batch 3: interval sigma. Rated: rating posterior variance (vt/vd,
       no longer discarded). Fallback: placeholder sigma from effective
       games. Old ratings files without vt/vd get the placeholder. */
    try {
      const B3 = window.IHBatch3;
      if (own && Number(rate.vt) > 0 && Number(rate.vd) > 0) {
        m.sigT = Math.sqrt(Number(rate.vt)); m.sigD = Math.sqrt(Number(rate.vd));
        m.nEff = Number(rate.n) || null; m.intervalSource = "rating-posterior";
      } else if (B3) {
        const nA = B3.effectiveN(inp.aFTScored, inp.aFTScoredHome);
        const nB = B3.effectiveN(inp.bFTScored, inp.bFTScoredAway);
        const fb = B3.fallbackSigma(nA, nB);
        m.sigT = fb.sigT; m.sigD = fb.sigD;
        m.nEff = Math.round(Math.min(nA, nB) * 10) / 10;
        m.intervalSource = own ? "placeholder-old-ratings" : "fallback-effective-n";
      }
    } catch (_sig) {}
    return m;
  }
