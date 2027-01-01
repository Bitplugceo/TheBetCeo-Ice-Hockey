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
    return { base: bands.C, min: window.IHBatch4 ? window.IHBatch4.playMin(mult) : Math.max(0.5, Math.min(0.58, 0.5 + 0.05 * (mult - 1))), mult: mult }; /* 55% judging only, no hard floor */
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
    const edgeGoals = overSide ? proj - line : line - proj;
    const edgeOk = !window.IHEdgePct || window.IHEdgePct.ok(key, edgeGoals, line);
    const grade = lineBad || !edgeOk ? "" : gradeWithMin(eff, CFG.GRADE_TOTAL, thr.min);
    const side = overSide ? "Over" : "Under";
    const play = !!grade;
    const text = play ? side + " " + line : "NO PLAY";
    return Object.assign({
      name: name, marketKey: key, line: line, displayLineUsed: line, proj: proj, projection: proj,
      edge: edgeGoals, edgePct: window.IHEdgePct ? window.IHEdgePct.pct(key, edgeGoals, line) : NaN, edgePctNeed: window.IHEdgePct ? window.IHEdgePct.need(key) : NaN, side: side, winProbability: cal ? cal.p : win, winProbabilityRaw: win, calibrationApplied: !!cal, lossProbability: loss, pushProbability: push,
      confidence: grade, confidenceGrade: grade, confidenceDisplay: grade || "NaN", pick: text, displayPick: text, predictionText: text,
      noPlayReason: play ? "" : lineBad ? "Line " + line + " is more than " + far + " goals away from the projection: the line is taken for a data error." : !edgeOk ? "Edge " + (window.IHEdgePct ? window.IHEdgePct.words(key, edgeGoals, line) : "") + " is below the percentage threshold (" + side + " " + line + ")." : "Model probability " + pct(eff) + " is below the " + pct(thr.min) + " minimum (" + side + " " + line + ").",
      baseThreshold: thr.base, effectiveThreshold: thr.min, thresholdKind: "probability", thresholdMultiplierUsed: thr.mult,
      whyPick: side + " " + line + ": model " + pct(win) + (push > 0.0005 ? " (push " + pct(push) + ")" : "") + ", expected " + f1(proj) + " goals, edge " + (window.IHEdgePct ? window.IHEdgePct.words(key, edgeGoals, line) : "") + ".",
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
    const edgeGoals = (chooseA ? 1 : -1) * ((model.lamH - model.lamA) + line);
    const edgeOk = !window.IHEdgePct || window.IHEdgePct.ok("handicap", edgeGoals, line);
    const grade = lineBad || !edgeOk ? "" : gradeWithMin(eff, CFG.GRADE_WINNER, hthr.min), shownLine = chooseA ? line : -line, name = chooseA ? teamA : teamB;
    const text = name + " " + hcpText(shownLine);
    return { name:"Handicap", marketKey:"handicap", line, displayLineUsed:line, proj:model.lamH-model.lamA, projection:model.lamH-model.lamA,
      edge:(eff-0.5)*100, edgePct:(eff-0.5)*100, edgePctUnit:"percentage_points", side:chooseA?"TEAM_A":"TEAM_B",
      /* Edge shown in goals and as a percentage of the line (1 Jan 2027). */
      edgeGoals:edgeGoals, edgePctOfLine: window.IHEdgePct ? window.IHEdgePct.pct("handicap", edgeGoals, line) : NaN, edgePctNeed: window.IHEdgePct ? window.IHEdgePct.need("handicap") : NaN,
      originalPredictionText:chooseA?"TEAM A":"TEAM B", winProbability:hcal?hcal.p:win, winProbabilityRaw:win, calibrationApplied:!!hcal, lossProbability:chooseA?bCover:aCover, pushProbability:push,
      confidence:grade, confidenceGrade:grade, confidenceDisplay:grade||"NaN", pick:grade?text:"NO PLAY", displayPick:grade?text:"NO PLAY", predictionText:grade?text:"NO PLAY",
      noPlayReason:grade?"":lineBad?"Handicap " + (line > 0 ? "+" : "") + line + " is more than 8 goals away from the predicted margin: the line is taken for a data error.":!edgeOk?"Edge " + (window.IHEdgePct ? window.IHEdgePct.words("handicap", edgeGoals, line) : "") + " is below the percentage threshold.":"Handicap cover probability is below the model threshold.",
      baseThreshold:hthr.base, effectiveThreshold:hthr.min, thresholdKind:"probability", thresholdMultiplierUsed:hthr.mult, whyPick:text+" cover probability "+pct(eff)+(push>0.0005?"; push "+pct(push):"")+", edge "+(window.IHEdgePct?window.IHEdgePct.words("handicap",edgeGoals,line):"")+". Overtime/shootout included.",
      isLock:false, fullModel:true, modelId:MODEL_ID };
  }

