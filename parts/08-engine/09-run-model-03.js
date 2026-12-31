/* PART of index.html. Inside , piece 2 of 4. */
  /* Design: While the honest chance is being tested, a pick keeps the model's chance. Once it is live, the pick shows the honest one, the grade follows it, and a
     pick that is hardly better than a coin toss is not played. main: the same market at the bookmaker's own line. */
  function honestPick(p, main, lg) {
    try { if (localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1") return p; const _st = typeof window.ihALGetState === "function" ? window.ihALGetState() : null; if (_st && String(_st.mode).toUpperCase() === "LEARN") return p; } catch (_k) {}
    const H = window.ihRatings && window.ihRatings.honest ? window.ihRatings.honest() : null; if (!H || !p || !p.side || !(p.winProbability > 0) || !(main && main.winProbability > 0)) return p;
    const first = p.side === "Over" || p.side === "TEAM_A", free = function (x) { return x.winProbability / Math.max(1e-9, 1 - (x.pushProbability || 0)); }, of = function (x) { return (x.side === "Over" || x.side === "TEAM_A") ? free(x) : 1 - free(x); };
    const h1 = F.honest(H, H.formula, p.marketKey, lg, of(main), of(p)); if (h1 === null || !Number.isFinite(h1)) return p; const h = first ? h1 : 1 - h1, push = p.pushProbability || 0, bands = p.marketKey === "handicap" ? CFG.GRADE_WINNER : CFG.GRADE_TOTAL;
    p.honestFrom = 0.5; p.modelWinProbability = p.winProbability; p.winProbability = h * (1 - push); p.lossProbability = (1 - h) * (1 - push); if (ihStrictFinite(p.midWinProbability)) { const m1 = F.honest(H, H.formula, p.marketKey, lg, of(main), of(main)); p.midWinProbability = (first ? m1 : 1 - m1) * (1 - (main.pushProbability || 0)); }
    const grade = !p.confidence || h < 0.5 ? "" : gradeWithMin(h, bands, 0); p.whyPick = String(p.whyPick || "") + " Honest chance " + pct(h) + ".";
    if (!grade && p.confidence) Object.assign(p, { pick: "NO PLAY", displayPick: "NO PLAY", predictionText: "NO PLAY", noPlayReason: "Honest chance " + pct(h) + " is below the 50.0% a pick needs.", honestStopped: true });
    p.confidence = p.confidenceGrade = grade; p.confidenceDisplay = grade || "NaN"; return p;
  }

  function runModel(inp, base, fixture, rate) {
    const model = buildModel(inp, base, rate), lines = inp.lines || {}, picks = [];
    const A = fixture.home, B = fixture.away, totalMean = model.lamH + model.lamA;
    const validLine = v => Number.isFinite(Number(v)) && Number(v) > 0;
    const lgName = String(byId("leagueSelect") && byId("leagueSelect").value || "");
    const pushTotal = (key, name, dist, line, projection) => { const main = validLine(line) ? totalPick(key, name, dist, Number(line), projection, model) : null; picks.push(main
      ? honestPick(ihWholeLinePick(main, function (l) { return totalPick(key, name, dist, l, projection, model); }), main, lgName)
      : missingLinePick(key, name, projection, name + " line has not been supplied by a verified line feed.")); };

    const lgKey = String(byId("leagueSelect") && byId("leagueSelect").value || "");
    const corrFor = (key) => { try { const c = typeof window.ihALProjectionCorrection === "function" ? Number(window.ihALProjectionCorrection(key, lgKey, A, B)) : 0; return Number.isFinite(c) ? c : 0; } catch (_c) { return 0; } };
    const adv = ihAdvProjection(model, inp.adv);
    const advCorrFor = (key, raw) => {
      if (!adv.ok) return { c: 0, w: 0 };
      let w = 0; try { w = typeof window.ihALAdvWeight === "function" ? Number(window.ihALAdvWeight(key)) : 0; } catch (_w) { w = 0; }
      if (!(w > 0)) return { c: 0, w: 0 };
      const c = Math.max(-0.6, Math.min(0.6, w * (Number(adv[key]) - raw)));
      return { c: Number.isFinite(c) ? c : 0, w: w };
    };
    const markCorr = (raw, c, key, rawModel, ac) => {
      const p = picks[picks.length - 1];
      if (!p) return;
      if (c || (ac && ac.c)) { p.ihALRawProjection = raw; p.ihALAppliedCorrection = c; }
      if (adv.ok) { p.ihAdvProjection = Math.round(Number(adv[key]) * 10000) / 10000; p.ihAdvBase = Math.round(rawModel * 10000) / 10000; p.ihAdvCorrection = ac ? ac.c : 0; p.ihAdvW = ac ? ac.w : 0; p.ihAdvDetail = adv.detail; }
      else p.ihAdvWhy = String(adv.why || "").slice(0, 160);
    };
    /* Batch 4: corrections once on (total, margin); every market,
       handicap included, reads the same coherent grid. */
    const corrMap = {}, advMap = {};
    [["ft", totalMean], ["p1", model.p1 || totalMean * model.share[0]], ["team_a", model.lamH], ["team_b", model.lamA]].forEach(function (kv) {
      const a = advCorrFor(kv[0], kv[1]); advMap[kv[0]] = a;
      corrMap[kv[0]] = corrFor(kv[0]) + a.c;
    });
    const corrected = window.IHBatch4 ? window.IHBatch4.applyCorrections(model, corrMap) : model;
    /* Batch 5 context live: capped goalie/xG/PP-PK/rest/absences/venue
       terms shift the coherent grid once; unknown widens the range.
       Context arrives on inp.context (adapters/keep-fields); PP/PK is
       derived continuously from the special-teams games already read. */
    let cm = corrected;
    try {
      if (window.IHBatch5) {
        const ctx = Object.assign({}, inp.context || {});
        if (!ctx.pp && inp.adv && inp.adv.ok) {
          const gA = ihAdvTeamGames(inp.adv.rowsA, inp.adv.stats), gB = ihAdvTeamGames(inp.adv.rowsB, inp.adv.stats);
          const ppOf = (rows) => { let gf = 0, f = 0, ga = 0, a = 0; rows.forEach((r) => { gf += r.ppgF; f += r.ppF; ga += r.ppgA; a += r.ppA; });
            return f > 0 && a > 0 ? { pp: gf / f, pk: 1 - ga / a, opp: f } : null; };
          const pa = ppOf(gA), pb = ppOf(gB);
          if (pa && pb) ctx.pp = { homePP: pa.pp, homePK: pa.pk, awayPP: pb.pp, awayPK: pb.pk, homeOpp: pa.opp, awayOpp: pb.opp };
        }
        if (!ctx.venue && inp.venue) ctx.venue = inp.venue;
        if (!ctx.absences && inp.absences) ctx.absences = inp.absences;
        cm = window.IHBatch5.apply(corrected, ctx, {}).model;
      }
    } catch (_ctxErr) { cm = corrected; }
    const cMean = cm.lamH + cm.lamA;
    pushTotal("ft", "Total Goals", cm.totalDist, lines.ftLine, cMean);
    markCorr(totalMean + advMap.ft.c, corrFor("ft"), "ft", totalMean, advMap.ft);
    const p1Used = cm.p1 || cMean * cm.share[0];
    pushTotal("p1", "1st Period Goals", F.firstPeriod(cm, 1), lines.p1Line, p1Used);
    markCorr((model.p1 || totalMean * model.share[0]) + advMap.p1.c, corrFor("p1"), "p1", model.p1 || totalMean * model.share[0], advMap.p1);
    pushTotal("team_a", "Team A Total Goals", cm.pH, lines.aLine, cm.lamH);
    markCorr(model.lamH + advMap.team_a.c, corrFor("team_a"), "team_a", model.lamH, advMap.team_a);
    pushTotal("team_b", "Team B Total Goals", cm.pA, lines.bLine, cm.lamB || cm.lamA);
    markCorr(model.lamA + advMap.team_b.c, corrFor("team_b"), "team_b", model.lamA, advMap.team_b);

    const handicapLine = lines.handicapLine != null && lines.handicapLine !== "" && Number.isFinite(Number(lines.handicapLine)) ? Number(lines.handicapLine) : NaN;
    const hp = handicapPick(cm, handicapLine, A, B);
    picks.push(honestPick(ihWholeLinePick(hp, function (l) { return handicapPick(cm, l, A, B); }), hp, lgName));
    picks.forEach(function (p) { p.formula = model.formula; });
    /* Batch 3: 80% interval on every pick, grade on qLo (live). Thin
       evidence (few effective games) widens. Model kept for the price
       pass so alternate listed lines recompute chance from the grid. */
    try {
      if (window.IHBatch3) window.IHBatch3.apply(picks, cm, { thin: !(Number(model.nEff) >= 10), widen: Number(cm.contextWiden) || 0 });
      if (cm.contextWhy) picks.forEach(function (p) { if (p) { p.contextWhy = cm.contextWhy; p.context = cm.context; } });
      window.__ihLastModel = cm;
    } catch (_iv) {}
    return {model:cm,picks:picks};
  }



  function handicapLineOf(raw) {
    const t = (typeof normalizeDashes === "function" ? normalizeDashes(String(raw == null ? "" : raw)) : String(raw == null ? "" : raw)).replace(/\u2212/g, "-").replace(/\s+/g, "");
    return /^[+-]?\d{1,2}(?:\.\d+)?$/.test(t) && Math.abs(Number(t) * 4 - Math.round(Number(t) * 4)) < 1e-9 ? Number(t) : null;
  }
  function readInputs() {
    const errs = [];
    const get = function (id) { const v = series(id); if (v && v.err) { errs.push(v.err); return null; } return v; };
    const inp = {};
    ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed", "aFTScoredHome", "aFTAllowedHome", "bFTScoredAway", "bFTAllowedAway", "aFTH2H", "bFTH2H"].forEach(function (id) { inp[id] = get(id); });
    for (let p = 1; p <= 3; p++) ["aQ" + p + "Scored", "aQ" + p + "Allowed", "bQ" + p + "Scored", "bQ" + p + "Allowed"].forEach(function (id) { inp[id] = get(id); });
    /* Batch 1: exact listed quarter lines allowed (push counted in the
       price gate); absolute bounds per market, impossible line = no line. */
    const line = function (id, mk) { const v = parseMarketLine((byId(id) && byId(id).value || "").trim()); const q = ihStrictFinite(v) && Math.abs(v * 4 - Math.round(v * 4)) < 1e-9 ? v : null; return q != null && window.IHBatch1 && !window.IHBatch1.lineSane(mk, q) ? null : q; };
    inp.lines = {
      ftLine: line("ftMarket", "ft"), p1Line: line("p1Market", "p1"),
      aLine: line("teamAMarket", "team_a"), bLine: line("teamBMarket", "team_b"), handicapLine: (function () { const h = handicapLineOf(byId("handicapMarket") && byId("handicapMarket").value); return h != null && window.IHBatch1 && !window.IHBatch1.lineSane("handicap", h) ? null : h; })()
    };
    return { inp: inp, errs: errs };
  }

  const ihLockDecisive = function (r) { const w = Number(r && r.winProbability), push = Number(r && r.pushProbability) || 0; return w > 0 && w < 1 && push >= 0 && push < 1 ? w / (1 - push) : NaN; };
  function ihLockHistory() {
    let pool = [];
    try { pool = typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : []; } catch (_e) { pool = []; }
    let h = 0;
    const rows = (pool || []).map(function (r) {
      if (!r || !r.marketKey || !window.ihOwnFormula(r)) return null; /* the chances of an older formula say nothing about this one */
      const t = Date.parse(r.eventDate || "") || Number(r.eventDate) || Date.parse(r.createdAt || "") || NaN;
      const match = String(r.league || "") + "|" + String(r.eventId || r.matchupKey || (String(r.homeTeam || "") + "|" + String(r.awayTeam || "") + "|" + String(r.eventDate || "")));
      const res = String(r.resultStatus || "pending").toLowerCase();
      const old = typeof r.lockOld === "boolean" ? r.lockOld : r.lockRule ? null : !!r.isLock;
      const key = match + "|" + r.marketKey + "|" + res + "|" + old + "|" + t + "|" + ihLockDecisive(r) + "|" + r.clv + "|" + (r.confidence || r.confidenceGrade || "");
      for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
      return { match: match, at: t, league: r.league, market: r.marketKey, p: ihLockDecisive(r), grade: r.confidence || r.confidenceGrade, result: res, clv: r.clv, oldLock: old, wp: Number(r.winProbability) };
    }).filter(Boolean);
    return { rows: rows, sig: rows.length + ":" + h };
  }
