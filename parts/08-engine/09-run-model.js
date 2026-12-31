/* PART of index.html. Inside , piece 2 of 4. */
  function ihLearnerPlayMin(key, bands) {
    let mult = 1;
    try {
      if (typeof window !== "undefined" && typeof window.ihGodScopedMultiplier === "function") {
        const lg = typeof document !== "undefined" && document.getElementById("leagueSelect") ? document.getElementById("leagueSelect").value : "";
        const g = Number(window.ihGodScopedMultiplier(lg, key, window.__ihResolvedCompetitionId || (typeof ihModelCompetitionId === "function" ? ihModelCompetitionId(typeof g_fetchMeta === "object" && g_fetchMeta || {}) : "")));
        if (Number.isFinite(g) && g > 0) mult = Math.max(0.7, Math.min(1.35, g));
      }
    } catch (_g) {}
    return { base: bands.C, min: Math.min(bands.B, 0.5 + (bands.C - 0.5) * mult), mult: mult };
  }
  function ihOmegaCalibrated(win, push) {
    try {
      const o = typeof window !== "undefined" ? window.ihOmega : null;
      const c = o && typeof o.calibrate === "function" ? o.calibrate(win, push) : null;
      if (!c || !Number.isFinite(Number(c.p))) return null;
      return { p: Number(c.p), cond: Number(c.p) / Math.max(1e-9, 1 - (Number(push) || 0)) };
    } catch (_c) { return null; }
  }
  function gradeWithMin(p, bands, min) { return p >= bands.A ? "A" : p >= bands.B ? "B" : p >= min ? "C" : ""; }
  const f1 = function (x) { return (Math.round(x * 100) / 100).toFixed(2); };
  const pct = function (x) { return x == null || !isFinite(x) ? "NaN" : (x * 100).toFixed(1) + "%"; };
  /* Design: a handicap reads like the bookmaker writes it, from the side that is picked: "Mock Wolves +2.5". The projected margin names the team that is ahead. */
  const hcpText = function (x) { const v = Math.round(Number(x) * 100) / 100 || 0; return (v > 0 ? "+" : "") + v; };

  function totalPick(key, name, dist, line, proj, model, extra) {
    const r = overUnder(dist, line);
    const overSide = r.over >= r.under;
    const win = overSide ? r.over : r.under, loss = overSide ? r.under : r.over, push = r.push;
    const cal = ihOmegaCalibrated(win, push);
    const eff = cal ? cal.cond : win / Math.max(1e-9, 1 - push);
    const thr = ihLearnerPlayMin(key, CFG.GRADE_TOTAL);
    /* LOCKED NOTE #10: chosen by the owner, see LOCKED-NOTES.md. */
    const far = key === "ft" ? 6 : key === "p1" ? 4 : 5, lineBad = Math.abs(line - proj) > far; /* no real line stands that far from what we expect: a data error, not a sure play */
    const grade = lineBad ? "" : gradeWithMin(eff, CFG.GRADE_TOTAL, thr.min);
    const side = overSide ? "Over" : "Under";
    const play = !!grade;
    const text = play ? side + " " + line : "NO PLAY";
    return Object.assign({
      name: name, marketKey: key, line: line, displayLineUsed: line, proj: proj, projection: proj,
      edge: overSide ? proj - line : line - proj, side: side, winProbability: cal ? cal.p : win, winProbabilityRaw: win, calibrationApplied: !!cal, lossProbability: loss, pushProbability: push,
      confidence: grade, confidenceGrade: grade, confidenceDisplay: grade || "NaN", pick: text, displayPick: text, predictionText: text,
      noPlayReason: play ? "" : lineBad ? "Line " + line + " is more than " + far + " goals away from the projection: the line is taken for a data error." : "Model probability " + pct(eff) + " is below the " + pct(thr.min) + " minimum (" + side + " " + line + ").",
      baseThreshold: thr.base, effectiveThreshold: thr.min, thresholdKind: "probability", thresholdMultiplierUsed: thr.mult,
      whyPick: side + " " + line + ": model " + pct(win) + (push > 0.0005 ? " (push " + pct(push) + ")" : "") + ", expected " + f1(proj) + " goals.",
      isLock: false, fullModel: true, modelId: MODEL_ID,
    }, extra || {});
  }

  function missingLinePick(key, name, projection, reason) {
    const proj = Number.isFinite(Number(projection)) ? Number(projection) : NaN;
    return { name, marketKey: key, line: null, proj, projection: proj, edge: NaN, side: "", winProbability: NaN,
      lossProbability: NaN, pushProbability: NaN, confidence: "", confidenceGrade: "", confidenceDisplay: "NaN",
      pick: "LINE UNAVAILABLE", displayPick: "LINE UNAVAILABLE", predictionText: "LINE UNAVAILABLE",
      noPlayReason: reason || "No verified line was returned by the line feed for this game.",
      whyPick: "The market calculation is available, but the bookmaker line is not. No line is invented.", trackable: false, isLock: false, fullModel: true, modelId: MODEL_ID };
  }

  function handicapPick(model, line, teamA, teamB) {
    if (!Number.isFinite(line)) return missingLinePick("handicap", "Handicap", model.lamH - model.lamA,
      "Handicap line unavailable from the line feed.");
    const cover = F.handicap(model, line), aCover = cover.a, bCover = cover.b, push = cover.push;
    const chooseA = aCover >= bCover, win = chooseA ? aCover : bCover, hcal = ihOmegaCalibrated(win, push), eff = hcal ? hcal.cond : win / Math.max(1e-9,1-push);
    const hthr = ihLearnerPlayMin("handicap", CFG.GRADE_WINNER);
    const lineBad = Math.abs((model.lamH - model.lamA) + line) > 8;
    const grade = lineBad ? "" : gradeWithMin(eff, CFG.GRADE_WINNER, hthr.min), shownLine = chooseA ? line : -line, name = chooseA ? teamA : teamB;
    const text = name + " " + hcpText(shownLine);
    return { name:"Handicap", marketKey:"handicap", line, displayLineUsed:line, proj:model.lamH-model.lamA, projection:model.lamH-model.lamA,
      edge:(eff-0.5)*100, edgePct:(eff-0.5)*100, edgePctUnit:"percentage_points", side:chooseA?"TEAM_A":"TEAM_B",
      /* Design: The edge is shown in goals, never as a percentage. */
      edgeGoals:(chooseA?1:-1)*((model.lamH-model.lamA)+line),
      originalPredictionText:chooseA?"TEAM A":"TEAM B", winProbability:hcal?hcal.p:win, winProbabilityRaw:win, calibrationApplied:!!hcal, lossProbability:chooseA?bCover:aCover, pushProbability:push,
      confidence:grade, confidenceGrade:grade, confidenceDisplay:grade||"NaN", pick:grade?text:"NO PLAY", displayPick:grade?text:"NO PLAY", predictionText:grade?text:"NO PLAY",
      noPlayReason:grade?"":lineBad?"Handicap " + (line > 0 ? "+" : "") + line + " is more than 8 goals away from the predicted margin: the line is taken for a data error.":"Handicap cover probability is below the model threshold.",
      baseThreshold:hthr.base, effectiveThreshold:hthr.min, thresholdKind:"probability", thresholdMultiplierUsed:hthr.mult, whyPick:text+" cover probability "+pct(eff)+(push>0.0005?"; push "+pct(push):"")+". Overtime/shootout included.",
      isLock:false, fullModel:true, modelId:MODEL_ID };
  }

  const IH_ADV_LS = "IH_ADV_CACHE_V1", IH_ADV_LS_MAX = 2500, IH_ADV_NONE_RETRY_MS = 12 * 3600 * 1000;
  let ihAdvMem = null;
  function ihAdvStore() {
    if (ihAdvMem) return ihAdvMem;
    try { ihAdvMem = JSON.parse(localStorage.getItem(IH_ADV_LS) || "{}") || {}; } catch (_e) { ihAdvMem = {}; }
    if (!ihAdvMem || typeof ihAdvMem !== "object" || Array.isArray(ihAdvMem)) ihAdvMem = {};
    return ihAdvMem;
  }
  function ihAdvSave() {
    try {
      const m = ihAdvStore(), ks = Object.keys(m);
      if (ks.length > IH_ADV_LS_MAX) ks.sort(function (a, b) { return (Number(m[a] && m[a].at) || 0) - (Number(m[b] && m[b].at) || 0); }).slice(0, ks.length - IH_ADV_LS_MAX).forEach(function (k) { delete m[k]; });
      localStorage.setItem(IH_ADV_LS, JSON.stringify(m));
    } catch (_e) {}
  }
  /* LOCKED INPUT ihAdvRowsFor: owner order, do not change. */
  function ihAdvRowsFor(side) {
    try { const d = AppState && AppState.context && AppState.context.data && AppState.context.data[side]; const r = d && d.overall && d.overall.gameRows5; return Array.isArray(r) ? r.slice(0, 5) : []; } catch (_e) { return []; }
  }
  /* END LOCKED INPUT */
  let ihAdvBusy = null;
  /* LOCKED INPUT ihAdvLoad: owner order, do not change. */
  function ihAdvLoad() {
    const key = ihAdvRowsFor("A").concat(ihAdvRowsFor("B")).map(function (r) { return r && r.eventId; }).join();
    if (ihAdvBusy && ihAdvBusy.key === key) return ihAdvBusy.p;
    const job = { key: key, p: ihAdvRead() }; ihAdvBusy = job;
    const end = function () { if (ihAdvBusy === job) ihAdvBusy = null; }; job.p.then(end, end);
    return job.p;
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT ihAdvRead: owner order, do not change. */
  async function ihAdvRead() {
    const rowsA = ihAdvRowsFor("A"), rowsB = ihAdvRowsFor("B");
    const ids = Array.from(new Set(rowsA.concat(rowsB).map(function (r) { return String(r && r.eventId || ""); }).filter(function (x) { return /^\d{1,12}$/.test(x); })));
    if (!ids.length) return { ok: false, why: "no finished games with Sportradar ids in the team history" };
    const m = ihAdvStore(), now = Date.now();
    const need = ids.filter(function (id) { const e = m[id]; return !e || (e.s == null && now - (Number(e.at) || 0) > IH_ADV_NONE_RETRY_MS); });
    let why = "";
    if (need.length) {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null, tm = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
      try {
        const r = await fetch(String(IH_WORKER_BASE_URL).replace(/\/+$/, "") + "/ih/adv?ids=" + need.slice(0, 20).join(","), { cache: "no-store", credentials: "omit", signal: ctrl ? ctrl.signal : undefined });
        const j = r.ok ? await r.json() : null;
        if (j && j.ok && j.stats && typeof j.stats === "object") {
          need.slice(0, 20).forEach(function (id) { if (Object.prototype.hasOwnProperty.call(j.stats, id)) m[id] = { at: now, s: j.stats[id] || null }; });
          ihAdvSave();
        } else why = "the worker's special-teams route answered HTTP " + r.status;
      } catch (e) { why = "the special-teams request failed (" + String(e && e.name === "AbortError" ? "timed out" : (e && e.message || e)).slice(0, 60) + ")"; }
      finally { if (tm) clearTimeout(tm); }
    }
    const stats = {};
    ids.forEach(function (id) { if (m[id] && m[id].s) stats[id] = m[id].s; });
    return { ok: true, rowsA: rowsA, rowsB: rowsB, stats: stats, why: why };
  }
  /* END LOCKED INPUT */
  function ihAdvTeamGames(rows, stats) {
    const out = [];
    (rows || []).slice(0, 5).forEach(function (r) {
      const s = r && stats[String(r.eventId)];
      if (!s || !s.h || !s.a) return;
      const me = r.isHome ? s.h : s.a, op = r.isHome ? s.a : s.h, gf = Number(r.myFT), ga = Number(r.oppFT);
      if (![gf, ga, me.ppg, me.pp, op.ppg, op.pp].every(function (v) { return Number.isFinite(Number(v)) && Number(v) >= 0; })) return;
      if (me.ppg > me.pp || op.ppg > op.pp || me.pp > 15 || op.pp > 15) return;
      out.push({ gf: gf, ga: ga, ppgF: Number(me.ppg), ppF: Number(me.pp), ppgA: Number(op.ppg), ppA: Number(op.pp) });
    });
    return out;
  }
  function ihAdvProjection(model, adv) {
    if (!adv || !adv.ok) return { ok: false, why: String(adv && adv.why || "special-teams stats not loaded") };
    const A = ihAdvTeamGames(adv.rowsA, adv.stats), B = ihAdvTeamGames(adv.rowsB, adv.stats);
    if (A.length < 5 || B.length < 5) return { ok: false, why: "special-teams numbers for " + A.length + " and " + B.length + " of the last games (needs 5 each)" + (adv.why ? "; " + adv.why : "") };
    const sum = function (a, f) { let t = 0; a.forEach(function (x) { t += f(x); }); return t; }, avg = function (a, f) { return sum(a, f) / a.length; };
    const all = A.concat(B), oppAll = sum(all, function (x) { return x.ppF + x.ppA; });
    const c0 = oppAll > 0 ? sum(all, function (x) { return x.ppgF + x.ppgA; }) / oppAll : 0.2, K = 15;
    function side(X, Y, lam) {
      const simple = 0.5 * (avg(X, function (x) { return x.gf; }) + avg(Y, function (y) { return y.ga; }));
      const es = 0.5 * (avg(X, function (x) { return Math.max(0, x.gf - x.ppgF); }) + avg(Y, function (y) { return Math.max(0, y.ga - y.ppgA); }));
      const opp = 0.5 * (avg(X, function (x) { return x.ppF; }) + avg(Y, function (y) { return y.ppA; }));
      const conv = (sum(X, function (x) { return x.ppgF; }) + sum(Y, function (y) { return y.ppgA; }) + 2 * K * c0) / (sum(X, function (x) { return x.ppF; }) + sum(Y, function (y) { return y.ppA; }) + 2 * K);
      if (!(simple > 0.2) || !(lam > 0)) return null;
      const ratio = Math.max(0.75, Math.min(1.33, (es + opp * conv) / simple));
      return { lam: lam * ratio, ratio: ratio, es: es, ppExpected: opp, conv: conv };
    }
    const a = side(A, B, model.lamH), b = side(B, A, model.lamA);
    if (!a || !b) return { ok: false, why: "too few goals in the last games to compare" };
    const r4 = function (x) { return Math.round(x * 10000) / 10000; };
    return { ok: true, ft: a.lam + b.lam, p1: (model.p1 ? model.p1 * (a.lam + b.lam) / (model.lamH + model.lamA) : (a.lam + b.lam) * model.share[0]), team_a: a.lam, team_b: b.lam,
      detail: { games: [A.length, B.length], poolConv: r4(c0), a: { ratio: r4(a.ratio), es: r4(a.es), pp: r4(a.ppExpected), conv: r4(a.conv) }, b: { ratio: r4(b.ratio), es: r4(b.es), pp: r4(b.ppExpected), conv: r4(b.conv) } } };
  }

  /* Design: While the honest chance is being tested, a pick keeps the model's chance. Once it is live, the pick shows the honest one, the grade follows it, and a
     pick that is hardly better than a coin toss is not played. main: the same market at the bookmaker's own line. */
  function honestPick(p, main, lg) {
    const H = window.ihRatings && window.ihRatings.honest ? window.ihRatings.honest() : null; if (!H || !p || !p.side || !(p.winProbability > 0) || !(main && main.winProbability > 0)) return p;
    const first = p.side === "Over" || p.side === "TEAM_A", free = function (x) { return x.winProbability / Math.max(1e-9, 1 - (x.pushProbability || 0)); }, of = function (x) { return (x.side === "Over" || x.side === "TEAM_A") ? free(x) : 1 - free(x); };
    const h1 = F.honest(H, H.formula, p.marketKey, lg, of(main), of(p)); if (h1 === null || !Number.isFinite(h1)) return p; const h = first ? h1 : 1 - h1, push = p.pushProbability || 0, bands = p.marketKey === "handicap" ? CFG.GRADE_WINNER : CFG.GRADE_TOTAL;
    p.honestFrom = F.HONEST_FROM; p.modelWinProbability = p.winProbability; p.winProbability = h * (1 - push); p.lossProbability = (1 - h) * (1 - push); if (ihStrictFinite(p.midWinProbability)) { const m1 = F.honest(H, H.formula, p.marketKey, lg, of(main), of(main)); p.midWinProbability = (first ? m1 : 1 - m1) * (1 - (main.pushProbability || 0)); }
    const grade = !p.confidence || h < F.HONEST_FROM ? "" : gradeWithMin(h, bands, 0); p.whyPick = String(p.whyPick || "") + " Honest chance " + pct(h) + ".";
    if (!grade && p.confidence) Object.assign(p, { pick: "NO PLAY", displayPick: "NO PLAY", predictionText: "NO PLAY", noPlayReason: "Honest chance " + pct(h) + " is below the " + pct(F.HONEST_FROM) + " a pick needs.", honestStopped: true });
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
    const aFt = advCorrFor("ft", totalMean), cFt = corrFor("ft"), cFtAll = cFt + aFt.c, fFt = totalMean > 0 ? Math.max(0.05, totalMean + cFtAll) / totalMean : 1;
    pushTotal("ft", "Total Goals", cFtAll ? F.moved(model, totalMean * (fFt - 1), 0).totalDist : model.totalDist, lines.ftLine, totalMean * fFt);
    markCorr(totalMean + aFt.c, cFt, "ft", totalMean, aFt);
    const p1Mean = model.p1 || totalMean * model.share[0], aP1 = advCorrFor("p1", p1Mean), cP1 = corrFor("p1"), p1Used = Math.max(0.05, p1Mean + aP1.c + cP1), f1p = p1Used / Math.max(1e-9, p1Mean);
    const p1Dist = F.firstPeriod(model, f1p);
    pushTotal("p1", "1st Period Goals", p1Dist, lines.p1Line, p1Used);
    markCorr(p1Mean + aP1.c, cP1, "p1", p1Mean, aP1);
    const aA = advCorrFor("team_a", model.lamH), cA = corrFor("team_a"), lamAUsed = Math.max(0.05, model.lamH + aA.c + cA);
    pushTotal("team_a", "Team A Total Goals", cA || aA.c ? F.moved(model, lamAUsed - model.lamH, lamAUsed - model.lamH).pH : model.pH, lines.aLine, lamAUsed);
    markCorr(model.lamH + aA.c, cA, "team_a", model.lamH, aA);
    const aB = advCorrFor("team_b", model.lamA), cB = corrFor("team_b"), lamBUsed = Math.max(0.05, model.lamA + aB.c + cB);
    pushTotal("team_b", "Team B Total Goals", cB || aB.c ? F.moved(model, lamBUsed - model.lamA, model.lamA - lamBUsed).pA : model.pA, lines.bLine, lamBUsed);
    markCorr(model.lamA + aB.c, cB, "team_b", model.lamA, aB);

    const handicapLine = lines.handicapLine != null && lines.handicapLine !== "" && Number.isFinite(Number(lines.handicapLine)) ? Number(lines.handicapLine) : NaN;
    const hp = handicapPick(model, handicapLine, A, B);
    picks.push(honestPick(ihWholeLinePick(hp, function (l) { return handicapPick(model, l, A, B); }), hp, lgName));
    picks.forEach(function (p) { p.formula = model.formula; });
    return {model:model,picks:picks};
  }



  function handicapLineOf(raw) {
    const t = (typeof normalizeDashes === "function" ? normalizeDashes(String(raw == null ? "" : raw)) : String(raw == null ? "" : raw)).replace(/\u2212/g, "-").replace(/\s+/g, "");
    return /^[+-]?\d{1,2}(?:\.\d+)?$/.test(t) && Math.abs(Number(t) * 2 - Math.round(Number(t) * 2)) < 1e-9 ? Number(t) : null;
  }
  function readInputs() {
    const errs = [];
    const get = function (id) { const v = series(id); if (v && v.err) { errs.push(v.err); return null; } return v; };
    const inp = {};
    ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed", "aFTScoredHome", "aFTAllowedHome", "bFTScoredAway", "bFTAllowedAway", "aFTH2H", "bFTH2H"].forEach(function (id) { inp[id] = get(id); });
    for (let p = 1; p <= 3; p++) ["aQ" + p + "Scored", "aQ" + p + "Allowed", "bQ" + p + "Scored", "bQ" + p + "Allowed"].forEach(function (id) { inp[id] = get(id); });
    const line = function (id) { const v = parseMarketLine((byId(id) && byId(id).value || "").trim()); return ihStrictFinite(v) && Math.abs(v * 2 - Math.round(v * 2)) < 1e-9 ? v : null; };
    inp.lines = {
      ftLine: line("ftMarket"), p1Line: line("p1Market"),
      aLine: line("teamAMarket"), bLine: line("teamBMarket"), handicapLine: handicapLineOf(byId("handicapMarket") && byId("handicapMarket").value)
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
