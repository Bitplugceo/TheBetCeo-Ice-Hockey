/* PART of index.html. Inside installIHAutonomousLearner, piece 13 of 16. */

  
  async function ihALForceTrain(options) {
    const quiet = !!(options && options.quiet);
    try {
      const trainingSkipped = g_ihAL.mode === "OFF";
      const training = trainingSkipped ? null : await ihALTrainAll(true);
      g_ihAL.lastNotice = trainingSkipped
        ? "Learning was skipped because learner mode is OFF. No mode was changed."
        : "Manual validation pass finished.";
      ihALSaveMeta(); ihALNotify();
      return { ok: true, training: training || g_ihAL.lastTrainingSummary || null, trainingSkipped, learnerMode: g_ihAL.mode };
    } catch (e) {
      const message = String(e && e.message || e); g_ihAL.lastNotice = "Validation pass failed: " + message; ihALSaveMeta(); ihALNotify();
      if (!quiet) alert("Validation pass failed: " + message);
      return { ok: false, error: message };
    }
  }
  
  function ihRenderLearnerPage() { return ihALRenderPage(); }
  function ihRenderLearnerSection() {
    const s = ihALBuildInsights();
    return '<div class="ihal"><div class="ihal-card"><div class="ihal-card-head"><div><div class="ihal-card-title">Autonomous Learning Core</div><div class="ihal-card-sub">' + ihALEscape(g_ihAL.mode) + ' · ' + s.markets + ' markets archived · ' + s.settled + ' graded/observed · ' + s.changes + ' changes logged</div></div>' + ihALRenderStatusPill() + '</div><div class="ihal-card-body"><button class="primary" onclick="ihALOpenConfigPage()">Open learning dashboard</button> <button onclick="ihALExport()">Export brain</button></div></div></div>';
  }
  function ihALOpenConfigPage() {
    try { if (typeof setTrackerModalView === "function") setTrackerModalView("configs"); else if (typeof renderConfigsPanel === "function") renderConfigsPanel(); } catch (_e) {}
  }

  


   
  const ihALOriginalBuildResultRows = typeof window.buildResultRows === "function" ? window.buildResultRows : null;
  if (ihALOriginalBuildResultRows) {
    window.buildResultRows = function (args) {
      try { ihALCapturePredictionBatch(args); } catch (_e) {}
      return ihALOriginalBuildResultRows.apply(this, arguments);
    };
  }

   
  const ihALOriginalSettlePending = typeof window.settlePendingPicksFromCompetition === "function" ? window.settlePendingPicksFromCompetition : null;
  if (ihALOriginalSettlePending) {
    window.settlePendingPicksFromCompetition = function (eventId, competition, gameFinal) {
      try { ihALSettleFromCompetition(eventId, competition, !!gameFinal); } catch (_e) {}
      return ihALOriginalSettlePending.apply(this, arguments);
    };
  }

  function ihALSetMode(mode) {
    const next = String(mode || "").trim().toUpperCase();
    if (!["GUARD", "LEARN", "OFF"].includes(next)) return false;
    if (g_ihAL.mode === next) return true;
    const previous = g_ihAL.mode;
    g_ihAL.mode = next;
    g_ihAL.lastNotice = "Autonomous learner mode changed from " + previous + " to " + next + ".";
    try { ihALSaveMeta(); } catch (_e) {}
    try { ihALNotify(); } catch (_e) {}
    if (next !== "OFF") {
      try { ihALScheduleTraining(); } catch (_e) {}
    }
    return true;
  }

  window.ihRenderLearnerPage = ihRenderLearnerPage;
  window.ihRenderLearnerSection = ihRenderLearnerSection;
  window.ihLrCompute = function () {
    const s = ihALBuildInsights();
    return { disabled: false, version: "IHAL-1.0", state: { active: g_ihAL.mode === "GUARD", mode: g_ihAL.mode, disabled: false, nObs: s.settled, epochs: g_ihAL.lastTrainingAt ? 1 : 0, params: { thresholdMultipliers: g_ihAL.thresholdMultipliers }, proven: g_ihAL.models, history: g_ihAL.changes }, perPick: [] };
  };
  window.ihLrGetState = function () { return window.ihLrCompute().state; };
  window.ihALSetMode = ihALSetMode;
  window.ihALExport = ihALExport;
  window.ihALImportFile = ihALImportFile;
  window.ihALForceTrain = ihALForceTrain;
  
  window.ihALForceLegacyMigration = ihALForceLegacyMigration;
  window.ihALMigrateLegacyNow = ihALForceLegacyMigration;
  
  
  window.ihALOpenConfigPage = ihALOpenConfigPage;
   
  const IHO = { PRIOR_K: 12, HALF_LIFE_DAYS: 75, DOWN_MIN_N: 20, DOWN_P: 0.90, UP_MIN_N: 40, UP_P: 0.97, FDR_Q: 0.05, MIN_CELL: 8, MAX_ROWS: 40 };
  function ihoCdf(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
  function ihoGroup(l) { try {
return typeof IH_LEAGUE_GROUP === "object" && Object.prototype.hasOwnProperty.call(IH_LEAGUE_GROUP, l) && IH_LEAGUE_GROUP[l] || "G?"; } catch (_e) { return "G?"; } }
   
  function ihoRows() {
    const by = new Map();
    g_ihAL.batches.forEach((b) => (b.markets || []).forEach((m) => {
      const r = String(m.result || "").toUpperCase();
      if ((r !== "WIN" && r !== "LOSS") || !m.side) return;
      if (m.gateClass !== "PLAY" && m.gateClass !== "THRESHOLD_BLOCK") return;
      if (!ihALRecordPregameEligible(b, m) || !window.ihOwnFormula(m)) return;
      const mk = String(m.marketKey).toLowerCase(), k = b.eventKey + "|" + mk + "|" + m.side, p = by.get(k);
      if (!p || b.capturedAtMs > p.ts) by.set(k, { league: ihoNorm(b.league) || "unknown", mk, fam: ihALBucket(mk), grp: ihoGroup(b.league), win: r === "WIN", play: m.gateClass === "PLAY", band: ihoBandOf(b, m, mk, 1), wp: ihoBandOf(b, m, mk, 0), t: b.eventDateMs, ts: b.capturedAtMs });
    }));
    return Array.from(by.values()).sort((a, b) => a.t - b.t);
  }
   
  function ihoEstimate(prev, tg, mode) {
    const hl = IHO.HALF_LIFE_DAYS * 864e5, K = IHO.PRIOR_K, lv = { g: [0, 0], f: [0, 0], gr: [0, 0], l: [0, 0], c: [0, 0] };
    let cn = 0, cw = 0;
    prev.forEach((r) => {
      if (r.t >= tg.t || (mode === "band" && !r.band) || (mode === "play" && !r.play)) return;
      const w = Math.pow(0.5, Math.max(0, tg.t - r.t) / hl), x = r.win ? w : 0, add = (a) => { a[0] += x; a[1] += w; };
      add(lv.g);
      if (r.fam !== tg.fam) return; add(lv.f);
      if (r.grp !== tg.grp) return; add(lv.gr);
      if (r.league !== tg.league) return; add(lv.l);
      if (r.mk !== tg.mk) return; add(lv.c); cn++; if (r.win) cw++;
    });
    let p = lv.g[1] ? lv.g[0] / lv.g[1] : 0.5;
    ["f", "gr", "l", "c"].forEach((k) => { p = (lv[k][0] + K * p) / (lv[k][1] + K); });
    const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1)), be = window.IH_MIN_WIN_RATE;
    return { p, ne: lv.c[1], n: cn, w: cw, sd, pGood: 1 - ihoCdf((be - p) / sd), pBad: ihoCdf((be - p) / sd), clearsLow: p - 0.84 * sd > be };
  }
  

  function ihoSnapshotEstimator(rows, targetTime, mode) {
    const maps = { g: new Map(), f: new Map(), gr: new Map(), l: new Map(), c: new Map() };
    const key = (parts) => JSON.stringify(parts);
    const add = (map, k, r, w) => {
      let a = map.get(k);
      if (!a) { a = [0, 0, 0, 0]; map.set(k, a); }
      if (r.win) { a[0] += w; a[3]++; }
      a[1] += w; a[2]++;
    };
    const hl = IHO.HALF_LIFE_DAYS * 864e5;
    (Array.isArray(rows) ? rows : []).forEach((r) => {
      if (!(Number(r.t) < targetTime) || (mode === "band" && !r.band) || (mode === "play" && !r.play)) return;
      const w = Math.pow(0.5, Math.max(0, targetTime - Number(r.t)) / hl);
      add(maps.g, "*", r, w);
      add(maps.f, key([r.fam]), r, w);
      add(maps.gr, key([r.fam, r.grp]), r, w);
      add(maps.l, key([r.fam, r.grp, r.league]), r, w);
      add(maps.c, key([r.fam, r.grp, r.league, r.mk]), r, w);
    });
    const zero = [0, 0, 0, 0], be = window.IH_MIN_WIN_RATE, K = IHO.PRIOR_K;
    return function (tg) {
      const get = (map, k) => map.get(k) || zero;
      const lv = {
        g: get(maps.g, "*"),
        f: get(maps.f, key([tg.fam])),
        gr: get(maps.gr, key([tg.fam, tg.grp])),
        l: get(maps.l, key([tg.fam, tg.grp, tg.league])),
        c: get(maps.c, key([tg.fam, tg.grp, tg.league, tg.mk])),
      };
      let p = lv.g[1] ? lv.g[0] / lv.g[1] : 0.5;
      ["f", "gr", "l", "c"].forEach((k) => { p = (lv[k][0] + K * p) / (lv[k][1] + K); });
      const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1));
      return { p, ne: lv.c[1], n: lv.c[2], w: lv.c[3], sd,
        pGood: 1 - ihoCdf((be - p) / sd), pBad: ihoCdf((be - p) / sd),
        clearsLow: p - 0.84 * sd > be };
    };
  }
  function ihoVerdict(e, isPlay) {
    if (isPlay && e.ne >= IHO.DOWN_MIN_N && e.pBad >= IHO.DOWN_P) return "DOWNGRADE";
    if (!isPlay && e.ne >= IHO.UP_MIN_N && e.pGood >= IHO.UP_P && e.clearsLow) return "PROMOTE";
    return isPlay ? "KEEP" : "STAY_OUT";
  }
  




  function ihoBacktest(rows) {
    const o = { base: { n: 0, w: 0 }, shadow: { n: 0, w: 0 }, down: { n: 0, w: 0 }, up: { n: 0, w: 0 } };
    if (!Array.isArray(rows) || !rows.length) return o;
    const hl = IHO.HALF_LIFE_DAYS * 864e5, K = IHO.PRIOR_K, maps = {
      g: new Map(), f: new Map(), gr: new Map(), l: new Map(), c: new Map(),
    };
    const key = (parts) => JSON.stringify(parts);
    const sorted = rows.every((r, i) => Number.isFinite(Number(r.t)) && (i === 0 || Number(rows[i - 1].t) <= Number(r.t)));
    if (!sorted) {
       
      const prev = [];
      rows.forEach((r) => {
        const v = ihoVerdict(ihoEstimate(prev, r), r.play), hit = r.win ? 1 : 0;
        if (r.play) { o.base.n++; o.base.w += hit; }
        if (v === "DOWNGRADE") { o.down.n++; o.down.w += hit; } else if (r.play) { o.shadow.n++; o.shadow.w += hit; }
        if (v === "PROMOTE") { o.up.n++; o.up.w += hit; o.shadow.n++; o.shadow.w += hit; }
        prev.push(r);
      });
      return o;
    }
    const touch = (map, k, t) => {
      let a = map.get(k);
      if (!a) { a = { s: 0, z: 0, n: 0, wins: 0, t }; map.set(k, a); return a; }
      if (t > a.t) {
        const decay = Math.pow(0.5, (t - a.t) / hl);
        a.s *= decay; a.z *= decay; a.t = t;
      }
      return a;
    };
    const add = (map, k, r, t) => {
      const a = touch(map, k, t); a.z += 1; if (r.win) { a.s += 1; a.wins++; } a.n++;
    };
    const stat = (a) => [a.s, a.z, a.n, a.wins];
    let i = 0;
    while (i < rows.length) {
      const t = Number(rows[i].t); let j = i + 1;
      while (j < rows.length && Number(rows[j].t) === t) j++;
      for (let q = i; q < j; q++) {
        const r = rows[q], fam = r.fam, grp = r.grp, league = r.league, mk = r.mk;
        const lv = {
          g: stat(touch(maps.g, "*", t)),
          f: stat(touch(maps.f, key([fam]), t)),
          gr: stat(touch(maps.gr, key([fam, grp]), t)),
          l: stat(touch(maps.l, key([fam, grp, league]), t)),
          c: stat(touch(maps.c, key([fam, grp, league, mk]), t)),
        };
        let p = lv.g[1] ? lv.g[0] / lv.g[1] : 0.5;
        ["f", "gr", "l", "c"].forEach((k) => { p = (lv[k][0] + K * p) / (lv[k][1] + K); });
        const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1)), be = window.IH_MIN_WIN_RATE;
        const e = { p, ne: lv.c[1], n: lv.c[2], w: lv.c[3], sd,
          pGood: 1 - ihoCdf((be - p) / sd), pBad: ihoCdf((be - p) / sd),
          clearsLow: p - 0.84 * sd > be };
        const v = ihoVerdict(e, r.play), hit = r.win ? 1 : 0;
        if (r.play) { o.base.n++; o.base.w += hit; }
        if (v === "DOWNGRADE") { o.down.n++; o.down.w += hit; } else if (r.play) { o.shadow.n++; o.shadow.w += hit; }
        if (v === "PROMOTE") { o.up.n++; o.up.w += hit; o.shadow.n++; o.shadow.w += hit; }
      }
       
      for (let q = i; q < j; q++) {
        const r = rows[q], fam = r.fam, grp = r.grp, league = r.league, mk = r.mk;
        add(maps.g, "*", r, t);
        add(maps.f, key([fam]), r, t);
        add(maps.gr, key([fam, grp]), r, t);
        add(maps.l, key([fam, grp, league]), r, t);
        add(maps.c, key([fam, grp, league, mk]), r, t);
      }
      i = j;
    }
    return o;
  }
  function ihoCells(rows) {
    const m = new Map();
    rows.forEach((r) => {
const k = JSON.stringify([ r.league, r.mk ]), c = m.get(k) || {
league: r.league, mk: r.mk, fam: r.fam, grp: r.grp, n: 0, w: 0 }; c.n++; if (r.win) c.w++; m.set(k, c); });
    return Array.from(m.values());
  }
  function ihoBinomP(w, n, p) {
    const lf = [0]; for (let i = 1; i <= n; i++) lf[i] = lf[i - 1] + Math.log(i);
    let s = 0; for (let k = w; k <= n; k++) s += Math.exp(lf[n] - lf[k] - lf[n - k] + k * Math.log(p) + (n - k) * Math.log(1 - p));
    return Math.min(1, s);
  }
   
  function ihoFdr(cells) {
    const ps = cells.filter((c) => c.n >= IHO.MIN_CELL).map((c) => ihoBinomP(c.w, c.n, window.IH_MIN_WIN_RATE)).sort((a, b) => a - b);
    let pass = 0; ps.forEach((p, i) => { if (p <= IHO.FDR_Q * (i + 1) / ps.length) pass = i + 1; });
    return { tested: ps.length, pass };
  }
   
  function ihoNull(rows, reps) {
    let seed = 20261101; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const byF = {}; rows.forEach((r, i) => { (byF[r.fam] = byF[r.fam] || []).push(i); });
    let tot = 0;
    for (let i = 0; i < reps; i++) {
      const wins = rows.map((r) => r.win);
      Object.keys(byF).forEach((f) => {
        const ix = byF[f], v = ix.map((j) => wins[j]);
        for (let j = v.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)), t = v[j]; v[j] = v[k]; v[k] = t; }
        ix.forEach((j, q) => { wins[j] = v[q]; });
      });
      tot += ihoFdr(ihoCells(rows.map((r, j) => Object.assign({}, r, { win: wins[j] })))).pass;
    }
    return reps ? tot / reps : 0;
  }
  function ihoWhy(b, m) {
    if (b.eventDateMs == null || b.capturedAtMs == null) return "no kickoff time";
    if (b.capturedAtMs >= b.eventDateMs) return "captured after kickoff";
    if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified === false || b.homeAwayReversedWarning) return "identity/date unverified";
    if (typeof ihALBatchCompetitionId === "function" && !ihALBatchCompetitionId(b)) return "no competition number";
    if (!m.marketKey || !IH_AL_MARKETS.has(String(m.marketKey).toLowerCase())) return "market not learnable";
    if (b.roleA !== "home" && b.roleA !== "away") return "no home/away role";
    return "other reason";
  }
