/* PART of index.html. Inside installIHOmega, piece 5 of 12. */
  function teamSide(id, ut, cn, asOf, mu, k, half, competitionId) {
    const F = loadFacts(), l = F.byTeam.get(id) || [], ts = F.teamTs.get(id) || [], arr = [];
    if(!competitionId)return {off:0,def:0,n:0,neff:0};
    for (let j = upper(ts, asOf + 1) - 1; j >= 0 && arr.length < 30; j--) { const g = F.games[l[j]]; if (g.ut !== ut || String(g.competitionId||"")!==String(competitionId)) continue; const c = g.c[cn]; if (!c) continue; const saved = g.teamScores && g.teamScores[id] && g.teamScores[id][cn]; if (Array.isArray(saved) && saved.length === 2 && saved.every((v) => Number.isFinite(Number(v)))) { arr.push({ sc: Number(saved[0]), al: Number(saved[1]) }); continue; } if (g.homeKnown === false) continue; const home = g.h === id; arr.push({ sc: home ? c[0] : c[1], al: home ? c[1] : c[0] }); }
    let ws = 0, w2 = 0, off = 0, def = 0; arr.forEach((r, i) => { const w = Math.pow(0.5, i / half); ws += w; w2 += w * w; off += w * (r.sc - mu); def += w * (r.al - mu); });
    if (!ws) return { off: 0, def: 0, n: 0, neff: 0 };
    const neff = ws * ws / w2, sh = neff / (neff + k); return { off: sh * off / ws, def: sh * def / ws, n: arr.length, neff };
  }
  

  function memPredict(ctx, k, half) {
    const F = loadFacts(); const mk = String(ctx.mk || "").toLowerCase(), cn = MCOMP[mk]; if (!cn || !F.games.length) return null;
    const competitionId=ctx.competitionId==null?"":String(ctx.competitionId);if(!competitionId)return null;
    const idA = ctx.idA != null ? ctx.idA : resolveTeam(ctx.teamA,competitionId), idB = ctx.idB != null ? ctx.idB : resolveTeam(ctx.teamB,competitionId); if (!idA || !idB || idA === idB) return null;
    const asOf = ctx.t - 1; const ut = ctx.ut != null ? ctx.ut : fixtureUt(idA, idB, asOf, competitionId); if (!ut) return null;
    const lb0 = leagueBase(ut, cn, asOf, competitionId); if (!lb0) return null;
    const A = teamSide(idA, ut, cn, asOf, lb0.mu, k, half, competitionId), B = teamSide(idB, ut, cn, asOf, lb0.mu, k, half, competitionId); if (A.n < 3 || B.n < 3) return null;
    const role = ctx.roleA === "home" ? 1 : ctx.roleA === "away" ? -1 : 0, ha = lb0.ha * 0.8;
    const expA = lb0.mu + A.off + B.def + role * ha, expB = lb0.mu + B.off + A.def - role * ha;
    let pairShift = 0, nPair = 0;
    { const l = F.byTeam.get(idA) || [], ts = F.teamTs.get(idA) || [], meet = [];
      for (let i = upper(ts, asOf + 1) - 1; i >= 0 && meet.length < 6; i--) { const g = F.games[l[i]]; if (g.ut !== ut || String(g.competitionId||"")!==String(competitionId)) continue; if ((g.h === idA && g.a === idB) || (g.h === idB && g.a === idA)) { const c = g.c[cn]; if (c) meet.push(c[0] + c[1]); } }
      nPair = meet.length;
      if (nPair >= 2) { const expTot = 2 * lb0.mu + A.off + B.def + B.off + A.def; let ws = 0, rs = 0; meet.forEach((v, i) => { const w = Math.pow(0.5, i / 3); ws += w; rs += w * (v - expTot); }); pairShift = (rs / ws) * (ws / (ws + (ctx.kPair || 6))); } }
    const isTeam = /team_/.test(mk); let m, sd;
    if (mk === "winner" || mk === "handicap") { m = expA - expB; sd = Math.max(4, lb0.sdTot * 0.80); }
    else if (isTeam) { const a = /team_a$/.test(mk); m = (a ? expA : expB) + pairShift / 2; sd = Math.max(2, lb0.sdTot * 0.72); }
    else { m = expA + expB + pairShift; sd = Math.max(3, lb0.sdTot * 0.93); }
    return { mean: m, sd, nA: A.n, nB: B.n, nPair, ev: Math.min(A.neff, B.neff), ut, mu: lb0.mu, idA, idB };
  }

   
  function playRows() {
    const raw = ownRowsRaw().filter(({ b, m }) => String(m.decision || "PLAY").toUpperCase() !== "NO PLAY" && /^(WIN|LOSS)$/i.test(String(m.result || "")) && m.side && fin(b.eventDateMs) && fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified !== false && !b.homeAwayReversedWarning && !!histCompetition(b).id && m.settledAt && Number.isFinite(Date.parse(m.settledAt)));
    return latestPerEventMarket(raw).map(({ b, m }) => ({ t: b.eventDateMs, capturedAt: b.capturedAtMs, settledAt: Date.parse(m.settledAt), teamA: b.teamAName, teamB: b.teamBName, league: b.league, competitionId: histCompetition(b).id ? String(histCompetition(b).id) : "", mk: String(m.marketKey).toLowerCase(), side: String(m.side).toUpperCase(), win: /^WIN$/i.test(m.result) ? 1 : 0, eventKey: b.eventKey })).sort((x, y) => x.settledAt - y.settledAt);
  }
  function segKeys(r, side) {
    const a = norm(r.teamA), c = norm(r.teamB), lg = norm(r.league), mk = r.mk, comp=String(r.competitionId||""), k = [];
    if(!comp)return k;
    if (/team_a$/.test(mk)) k.push("T|" + a + "|" + comp + "|" + mk + "|" + side, "TS|" + a + "|" + comp + "|" + side);
    else if (/team_b$/.test(mk)) k.push("T|" + c + "|" + comp + "|" + mk + "|" + side, "TS|" + c + "|" + comp + "|" + side);
    else { if (a) k.push("T|" + a + "|" + comp + "|" + mk + "|" + side, "TS|" + a + "|" + comp + "|" + side); if (c) k.push("T|" + c + "|" + comp + "|" + mk + "|" + side, "TS|" + c + "|" + comp + "|" + side); }
    k.push("L|" + lg + "|" + comp + "|" + mk + "|" + side);
    if (a && c) k.push("P|" + comp + "|" + [a, c].sort().join("::") + "|" + mk + "|" + side);
    return k;
  }
  class Walk {
    constructor() { this.segs = new Map(); this.n = 0; this.w = 0; }
    add(r) {
      this.n++; this.w += r.win;
      segKeys(r, r.side).forEach((k) => { const s = this.segs.get(k) || [0, 0]; s[0]++; s[1] += r.win; this.segs.set(k, s); });

    }
    p0() { return this.n >= 20 ? clamp(this.w / this.n, 0.45, 0.6) : 0.5; }
    post(key) { const s = this.segs.get(key); if (!s) return null; const p0 = this.p0(), s0 = 10, a = p0 * s0 + s[1], b = (1 - p0) * s0 + (s[0] - s[1]); return { n: s[0], w: s[1], post: betaCdf(MIN_WIN, a, b) }; }
    best(r, side) { let best = null; segKeys(r, side).forEach((k) => { const p = this.post(k); if (p && p.n >= 4 && (!best || p.post > best.post)) best = Object.assign({ key: k }, p); }); return best; }
     
    streak() { return null; }
  }

   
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

   
  const SID = (function(){
    const out = {};
    const add = (mk, p, h2) => { out[mk] = { aS: "a"+p+"Scored", aA: "a"+p+"Allowed", bS: "b"+p+"Scored", bA: "b"+p+"Allowed", aH: h2 ? "a"+h2 : null, bH: h2 ? "b"+h2 : null }; };
    add("ft", "FT", "FTH2H");
    [1,2,3,4].forEach((q)=>add("q"+q, "Q"+q, "Q"+q+"H2H"));
    add("team_a", "FT", null); add("team_b", "FT", null);
    add("q1_team_a", "Q1", null); add("q1_team_b", "Q1", null);
    add("winner", "FT", "FTH2H"); add("handicap", "FT", "FTH2H");
    return out;
  })();
const wholeSeries = str => String(str || "").split(/[\s,;]+/).filter(Boolean).every(v => /^\d+$/.test(v) && Number(v) <= 60) ? parseSeries(str) : [];
const parseSeries = (str) => String(str || "").split(/[\s,;]+/).filter(Boolean).map(Number).filter((v) => Number.isFinite(v) && v >= 0).slice(0, 10);
  function captureSeries() { const o = {}; Object.keys(SID).forEach((mk) => { const s = {}; Object.keys(SID[mk]).forEach((k) => { const id = SID[mk][k]; const el = id ? document.getElementById(id) : null; s[k] = wholeSeries(el ? el.value : ""); }); o[mk] = s; }); return o; }
  const brainLines = () => { try { return window.engineBrain.rows(); } catch (_e) { return []; } };
  const pastRows = () => { try { return window.ihRatings.rows(); } catch (_e) { return []; } };

    const sigm = (x) => 1 / (1 + Math.exp(-x)), logit = (p) => Math.log(p / (1 - p));
  function eceOf(list) { const bins = {}; list.forEach((x) => { const k = Math.min(4, Math.floor((x.p - 0.5) * 10)); (bins[k] = bins[k] || []).push(x); }); let e = 0; Object.values(bins).forEach((l) => { e += l.length / list.length * Math.abs(mean(l.map((x) => x.p)) - mean(l.map((x) => x.w))); }); return e; }
  function logLoss(list, f) { let s = 0; list.forEach((x) => { const q = clamp(f(x.p), 0.02, 0.98); s -= x.w ? Math.log(q) : Math.log(1 - q); }); return s / Math.max(1, list.length); }
   
  function fitPlattLite(list) {
    let best = { a: 1, b: 0, loss: Infinity };
    for (let a = 0.2; a <= 1.0001; a += 0.02) for (let b = -0.8; b <= 0.2001; b += 0.02) {
      const f = (p) => Math.min(p, sigm(a * logit(clamp(p, 0.02, 0.98)) + b)); const l = logLoss(list, f) + 0.02 * ((a - 1) * (a - 1) + b * b);
      if (l < best.loss) best = { a: +a.toFixed(2), b: +b.toFixed(2), loss: l };
    }
    return best;
  }
  const calApply = (fit, p) => Math.min(p, sigm(fit.a * logit(clamp(p, 0.02, 0.98)) + fit.b));
