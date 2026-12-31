/* PART of index.html. Inside installIHOmega, piece 5 of 12. */
  const KS = [4, 8, 16], HALVES = [5, 10, 20], WMS = [0, 0.2, 0.35, 0.5], EVKS = [4, 10], TRAPS = [0, 0.88, 0.94, 0.98];
  function thetaGrid() {
    const out = [];
    WMS.forEach((wm) => { const cis = wm === 0 ? [4] : KS.flatMap((_, ki) => HALVES.map((__, hi) => ki * 3 + hi)); const evks = wm === 0 ? [EVKS[0]] : EVKS; cis.forEach((ci) => evks.forEach((evK) => TRAPS.forEach((trapP) => out.push({ ci, wm, evK, trapP, coldN: 0 })))); });
    return out;
  }
  function evalTheta(rows, info, mem, th, from, to, collect) {
    let plays = 0, wins = 0, losses = 0, units = 0, baseUnits = 0, basePlays = 0, baseWins = 0, baseLosses = 0, diffN = 0; const diffs = collect ? [] : null;
    const M = th.wm > 0 ? mem[th.ci] : null;
    for (let i = from; i < to; i++) {
      const r = rows[i]; const bu = r.played ? scoreFor(r.baseRes) : 0; if (r.played) { basePlays++; if (r.baseRes === "WIN") baseWins++; else if (r.baseRes === "LOSS") baseLosses++; }
      let proj = r.p0; if (M && M.ev[i] === M.ev[i]) { const w = th.wm * M.ev[i] / (M.ev[i] + th.evK); proj = r.p0 + w * (M.mean[i] - r.p0); }
      const edge = proj - r.line, side = edge >= 0 ? "OVER" : "UNDER"; let play = Math.abs(edge) >= r.thr;
      const inf = info[i];
      if (play && th.trapP > 0) { const tp = side === "OVER" ? inf.tpO : inf.tpU; if (tp && tp.n >= 4 && tp.post >= th.trapP) play = false; }
       
      let u = 0; if (play) { const res = gradeSide(side, r.line, r.actual); u = scoreFor(res); plays++; if (res === "WIN") wins++; else if (res === "LOSS") losses++; }
      units += u; baseUnits += bu; if (Math.abs(u - bu) > 1e-9) diffN++; if (collect) diffs.push(u - bu);
    }
    return { plays, wins, losses, units, baseUnits, basePlays, baseWins, baseLosses, diff: units - baseUnits, diffN, diffs };
  }
  async function budgetYield(state) { if (performance.now() - state.t0 > 16) { await sleep0(); state.t0 = performance.now(); } }
  async function runLab(rows, report) {
    const N = rows.length, PR = playRows(); const info = new Array(N); const W = new Walk(); let j = 0;
    for (let i = 0; i < N; i++) {
      if ((i & 127) === 127) await sleep0();
      while (j < PR.length && PR[j].settledAt < rows[i].cap) { W.add(PR[j]); j++; }
      const r = rows[i], pr = { teamA: r.teamA, teamB: r.teamB, league: r.league, competitionId:r.competitionId, mk: r.mk };
      info[i] = { tpO: W.best(pr, "OVER"), tpU: W.best(pr, "UNDER"), stA: W.streak(r.teamA), stB: W.streak(r.teamB) };
    }
     
    const cfgs = []; KS.forEach((k) => HALVES.forEach((h) => cfgs.push([k, h])));
    const F = loadFacts();
const sig = cyrb53(JSON.stringify(rows.map(r => [ r.t, r.cap, r.teamA, r.teamB, r.league, r.competitionId, r.mk, r.line, r.p0, r.thr, r.actual, r.played, r.baseRes ])) + "|" + F.key + "|v1");
    let mem = null, ci0 = 0, i0 = 0;
    const ck = await kvGet("memtab"); if (ck && ck.sig === sig && Array.isArray(ck.mem) && ck.mem.length === cfgs.length && ck.mem.every(m => m && [ m.mean, m.sd, m.ev ].every(a => a instanceof Float64Array && a.length === N)) && [ [ ck.ci, cfgs.length ], [ ck.i, N ] ].every(([ v, top ]) => Number.isInteger(v) && v >= 0 && v <= top)) { mem = ck.mem; ci0 = ck.ci; i0 = ck.i; log("Resuming backtest from checkpoint (config " + (ci0 + 1) + "/" + cfgs.length + ", row " + i0 + ")."); }
    if (!mem) mem = cfgs.map(() => ({ mean: new Float64Array(N).fill(NaN), sd: new Float64Array(N).fill(NaN), ev: new Float64Array(N).fill(NaN) }));
    const ctxs = rows.map((r) => { const idA = r.competitionId?resolveTeam(r.teamA,r.competitionId):null, idB = r.competitionId?resolveTeam(r.teamB,r.competitionId):null; return { mk: r.mk, teamA: r.teamA, teamB: r.teamB, roleA: r.roleA, t: Math.min(r.t, r.cap - 3.5 * MS_H), competitionId:r.competitionId, idA, idB, ut: idA && idB ? fixtureUt(idA, idB, Math.min(r.t, r.cap - 3.5 * MS_H) - 1, r.competitionId) : null }; });
    const st = { t0: performance.now() }; let lastCk = nowMs();
    for (let ci = ci0; ci < cfgs.length; ci++) {
      for (let i = ci === ci0 ? i0 : 0; i < N; i++) {
        const c = ctxs[i]; if (c.idA && c.idB && c.ut) { const m = memPredict(c, cfgs[ci][0], cfgs[ci][1]); if (m) { mem[ci].mean[i] = m.mean; mem[ci].sd[i] = m.sd; mem[ci].ev[i] = m.ev; } }
        if ((i & 63) === 0) {
          await budgetYield(st); S.job.phase = "memory"; S.job.i = ci * N + i; S.job.total = cfgs.length * N; if (report) report();
          if (nowMs() - lastCk > 60000) { lastCk = nowMs(); await kvSet("memtab", { sig, ci, i: i + 1, mem }); }
          if (window.__ihOmegaTestStop && ci * N + i >= window.__ihOmegaTestStop) { await kvSet("memtab", { sig, ci, i: i + 1, mem }); const e = new Error("test-stop"); e.testStop = true; throw e; }
        }
      }
      i0 = 0; await kvSet("memtab", { sig, ci: ci + 1, i: 0, mem });
    }
    const covered = (() => { let c = 0; for (let i = 0; i < N; i++) if (Number.isFinite(mem[4].ev[i])) c++; return c; })();
    S.job.phase = "lab";
    const grid = thetaGrid(), cut = Math.floor(N * 0.6);
    const base = { ci: 4, wm: 0, evK: 4, trapP: 0, coldN: 0 };
    const trainBase = evalTheta(rows, info, mem, base, 0, cut), holdBase = evalTheta(rows, info, mem, base, cut, N);
    let best = null;
    if (N >= 60) {
      for (let g = 0; g < grid.length; g++) {
        const th = grid[g]; if (th.wm === 0 && th.trapP === 0 && th.coldN === 0) continue;
        const e = evalTheta(rows, info, mem, th, 0, cut);
        if (e.plays >= 12 && e.diffN >= 6 && (!best || e.diff > best.e.diff + 1e-9 || (Math.abs(e.diff - best.e.diff) < 1e-9 && (th.wm > 0) + (th.trapP > 0) + (th.coldN > 0) < (best.th.wm > 0) + (best.th.trapP > 0) + (best.th.coldN > 0)))) best = { th, e };
        if ((g & 31) === 0) await budgetYield(st);
      }
    }
    const res = { at: nowMs(), rows: N, cut, memCoverage: N ? covered / N : 0, factGames: F.games.length, factTeams: F.byTeam.size, factSources: F.sourceCounts || {}, factDiagnostics: F.diagnostics || {}, baseline: { train: slim(trainBase), hold: slim(holdBase) }, best: null, status: "GATHERING", note: "" };
    if (N < 60) { res.note = "Need at least 60 settled, pre-game rows with line + projection + threshold; have " + N + "."; }
    else if (!best || best.e.diff <= 0) { res.status = "OFF"; res.note = "No policy beat the plain engine on the training period — the engine is left alone."; }
    else {
      const th = best.th, hold = evalTheta(rows, info, mem, th, cut, N, true);
      /* the markets of one game win and lose together: they count as one game */
      const perGame = new Map;
      hold.diffs.forEach((d, i) => {
        const x = rows[cut + i], k = String(x.competitionId) + "|" + String(x.b && x.b.eventKey || "row" + i);
        perGame.set(k, (perGame.get(k) || 0) + d);
      });
      S.lab.looks = S.lab.looks && typeof S.lab.looks === "object" ? S.lab.looks : {};
const ci = bootCI(Array.from(perGame.values()), 800, ihOmegaLookAlpha(S.lab.looks, "policy"));
      const ab = { blendOnly: slim(evalTheta(rows, info, mem, Object.assign({}, th, { trapP: 0, coldN: 0 }), cut, N)), vetoOnly: slim(evalTheta(rows, info, mem, Object.assign({}, th, { wm: 0, ci: 4, evK: 4 }), cut, N)) };
      const enough = (N - cut) >= 30 && hold.diffN >= 8;
      res.best = { th, train: slim(best.e), hold: slim(hold), ci, ablation: ab, k: KS[Math.floor(th.ci / 3)], half: HALVES[th.ci % 3] };
      if (enough && ci.low > 0) { res.status = "ARMED"; res.note = "Beat the plain engine on unseen later games (score per game +" + ci.mean.toFixed(3) + ", 95% range " + ci.low.toFixed(3) + " to " + ci.high.toFixed(3) + ")."; }
      else if (ci.mean > 0) { res.status = "PROMISING"; res.note = "Ahead on later games but not yet statistically proven (95% range " + ci.low.toFixed(3) + " to " + ci.high.toFixed(3) + "); not used, tested again with new results."; }
      else { res.status = "OFF"; res.note = "Looked good on the training period but did not hold up on unseen later games — rejected (overfit guard)."; }
    }
    return res;
  }
  const slim = (e) => ({ plays: e.plays, wins: e.wins, losses: e.losses, units: +e.units.toFixed(2), baseUnits: +e.baseUnits.toFixed(2), basePlays: e.basePlays, baseWins: e.baseWins, baseLosses: e.baseLosses, diff: +e.diff.toFixed(2), diffN: e.diffN });
  function applyLabResult(res) {
    S.lab.last = res; S.lab.lastRunAt = nowMs(); S.lab.history.unshift({ at: res.at, status: res.status, rows: res.rows }); S.lab.history = S.lab.history.slice(0, 20);
    const prevStatus = S.cfg.status;
    if (res.best && res.status === "ARMED") { const th = res.best.th; S.cfg = Object.assign(S.cfg, { status: res.status, wm: th.wm, evK: th.evK, k: res.best.k, half: res.best.half, trapP: th.trapP, coldN: 0, provenAt: res.at, holdout: res.best.hold, train: res.best.train, ci: res.best.ci, ablation: res.best.ablation, note: res.note }); }
    else { S.cfg = Object.assign(S.cfg, { status: res.status === "GATHERING" ? "OFF" : res.status, wm: 0, trapP: 0, coldN: 0, note: res.note, holdout: null, ci: null }); }
    if (prevStatus !== S.cfg.status) log("Policy lab: " + prevStatus + " → " + S.cfg.status + ". " + res.note);
    save();
  }

   
