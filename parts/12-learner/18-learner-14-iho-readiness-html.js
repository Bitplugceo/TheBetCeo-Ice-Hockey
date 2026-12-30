/* PART of index.html. Inside installIHAutonomousLearner, piece 14 of 16. */
   
  function ihoFunnel() {
    const f = { settled: 0, pregame: 0, usable: 0 }, why = {}, latest = new Map();
    g_ihAL.batches.forEach((b) => (b.markets || []).forEach((m) => {
      const r = String(m.result || "").toUpperCase();
      if (r !== "WIN" && r !== "LOSS" && r !== "PUSH") return;
      f.settled++;
      if (!ihALRecordPregameEligible(b, m)) { const w = ihoWhy(b, m); why[w] = (why[w] || 0) + 1; return; }
      f.pregame++;
      if (!window.ihOwnFormula(m)) { why["made by an older formula"] = (why["made by an older formula"] || 0) + 1; return; }
      if (!ihALGateAllowedForThreshold(m)) { why["not PLAY/threshold-block with edge"] = (why["not PLAY/threshold-block with edge"] || 0) + 1; return; }
      f.usable++;
      const k = b.eventKey + "|" + m.marketKey, p = latest.get(k);
      if (!p || b.capturedAtMs > p.ts) latest.set(k, { ts: b.capturedAtMs, ek: b.eventKey, fam: ihALBucket(m.marketKey) });
    }));
    const fam = {}; latest.forEach((v) => { (fam[v.fam] = fam[v.fam] || new Set()).add(v.ek); });
    const famN = {}; Object.keys(fam).forEach((k) => { famN[k] = fam[k].size; });
    return { f, why, uniq: latest.size, fam: famN };
  }
  function ihoHash(s) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16); }
  function ihoLedgerRead() { try { return JSON.parse(localStorage.getItem("ihOverseerLedger") || "[]"); } catch (_e) { return []; } }
  function ihoLedgerOk(led) {
for (let i = 0; i < led.length; i++) {
if (!led[i] || i && led[i].prev !== led[i - 1].hash || led[i].hash !== ihoHash(led[i].prev + JSON.stringify(led[i].ev) + led[i].id)) return false; } return true; }
   
  function ihoLedgerCycle() {
    if (g_ihAL.mode === "OFF") return;
    const rows = ihoRows(), bt = ihoBacktest(rows), cells = ihoCells(rows), fd = ihoFdr(cells), led = ihoLedgerRead();
    const ev = { rows: rows.length, cells: cells.length, fdrPass: fd.pass, fdrTested: fd.tested, base: bt.base, shadow: bt.shadow, down: bt.down, up: bt.up, authority: "SHADOW_ONLY" };
    if (led.length && JSON.stringify(led[led.length - 1].ev) === JSON.stringify(ev)) return;
    const prev = led.length ? led[led.length - 1].hash : "GENESIS", ent = { id: "IHO-" + Date.now().toString(36), at: ihALNowIso(), type: "CYCLE", ev, prev };
    ent.hash = ihoHash(prev + JSON.stringify(ev) + ent.id);
    led.push(ent);
    try { localStorage.setItem("ihOverseerLedger", JSON.stringify(led.slice(-300))); } catch (_e) {}
  }
  function ihoReadinessHtml() {
    try {
      const rows = ihoRows(), now = Date.now() + 1, F = ihoFunnel(), bt = ihoBacktest(rows), E = ihALEscape, pc = (a, b) => (b ? (a / b * 100).toFixed(1) + "%" : "NaN");
      const estimateNow = ihoSnapshotEstimator(rows, now);
      const cells = ihoCells(rows).map((c) => Object.assign(c, { e: estimateNow({ fam: c.fam, grp: c.grp, league: c.league, mk: c.mk, t: now }) })).sort((a, b) => b.n - a.n);
      const fd = ihoFdr(cells), nl = ihoNull(rows, 30), led = ihoLedgerRead();
      const state = (c) => c.e.ne >= IHO.UP_MIN_N && c.e.pGood >= IHO.UP_P && c.e.clearsLow ? "PROMOTE-ELIGIBLE (shadow)" : c.e.ne >= IHO.DOWN_MIN_N && c.e.pBad >= IHO.DOWN_P ? "DOWNGRADE-ELIGIBLE (shadow)" : c.n >= IHO.MIN_CELL ? "SHADOW" : "OBSERVE";
      const cellRows = cells.slice(0, IHO.MAX_ROWS).map((c) => '<tr><td><b>' + E(c.league) + '</b><small>' + E(c.mk) + ' · ' + E(c.grp) + '</small></td><td>' + c.n + '</td><td>' + pc(c.w, c.n) + '</td><td>' + (c.e.pGood * 100).toFixed(0) + '%</td><td>' + state(c) + '</td><td>' + Math.max(0, Math.ceil(IHO.DOWN_MIN_N - c.e.ne)) + '</td><td>' + Math.max(0, Math.ceil(IHO.UP_MIN_N - c.e.ne)) + '</td></tr>').join("") || '<tr><td colspan="7" class="ihal-empty">No eligible graded games yet.</td></tr>';
      const famRows = ["ft", "p1", "team_a", "team_b", "handicap"].map((k) => '<tr><td>' + ({ p1: "period 1", team_a: "team total A", team_b: "team total B" }[k] || k) + '</td><td>' + (F.fam[k] || 0) + '</td><td>' + Math.max(0, IH_AL_MIN_THRESHOLD_EVENTS - (F.fam[k] || 0)) + '</td></tr>').join("");
      const whyRows = Object.keys(F.why).sort((a, b) => F.why[b] - F.why[a]).map((k) => '<tr><td>' + E(k) + '</td><td>' + F.why[k] + '</td></tr>').join("");
      return ihoPowersHtml() + '<section class="ihal-card"><div class="ihal-card-head"><div><div class="ihal-card-title">Overseer evidence tracker</div><div class="ihal-card-sub">Learns from PLAY and threshold-blocked NO PLAY picks. Replays what the Overseer would have done and grades it against the baseline. A live power appears in the card above only after every evidence bar passes.</div></div></div><div class="ihal-tablewrap"><table><thead><tr><th>Walk-forward replay</th><th>Picks</th><th>Hit</th></tr></thead><tbody>'
        + '<tr><td>Baseline engine PLAYs</td><td>' + bt.base.n + '</td><td>' + pc(bt.base.w, bt.base.n) + '</td></tr>'
        + '<tr><td>With Overseer (shadow)</td><td>' + bt.shadow.n + '</td><td>' + pc(bt.shadow.w, bt.shadow.n) + '</td></tr>'
        + '<tr><td>Would downgrade</td><td>' + bt.down.n + '</td><td>' + pc(bt.down.w, bt.down.n) + '</td></tr>'
        + '<tr><td>Would promote</td><td>' + bt.up.n + '</td><td>' + pc(bt.up.w, bt.up.n) + '</td></tr></tbody></table></div>'
        + '<div class="ihal-notice"><b>Luck guard:</b> ' + fd.pass + ' of ' + fd.tested + ' league-markets (' + IHO.MIN_CELL + '+ games) beat the minimum win rate after false-discovery control; shuffled outcomes pass about ' + nl.toFixed(2) + '. Real passes must clearly exceed that before any power is switched on.<br><b>Ledger:</b> ' + led.length + ' cycles, chain ' + (ihoLedgerOk(led) ? "intact" : "BROKEN") + '.</div>'
        + '<div class="ihal-tablewrap"><table><thead><tr><th>Threshold family</th><th>Distinct games</th><th>Needed to 90</th></tr></thead><tbody>' + famRows + '</tbody></table></div>'
        + '<div class="ihal-tablewrap"><table><thead><tr><th>Why settled rows are not usable (' + F.f.settled + ' settled → ' + F.f.pregame + ' pre-game → ' + F.f.usable + ' usable → ' + F.uniq + ' unique)</th><th>Rows</th></tr></thead><tbody>' + whyRows + '</tbody></table></div>'
        + '<div class="ihal-tablewrap"><table><thead><tr><th>League · market</th><th>Games</th><th>Win%</th><th>P(beats minimum)</th><th>State</th><th>To 20</th><th>To 40</th></tr></thead><tbody>' + cellRows + '</tbody></table></div></section>';
    } catch (e) { return '<div class="ihal-notice ihal-error">Overseer view failed safely: ' + ihALEscape(String(e && e.message || e)) + '</div>'; }
  }
  window.ihOverseerReport = function () { const rows = ihoRows(); return { rows: rows.length, funnel: ihoFunnel(), backtest: ihoBacktest(rows), fdr: ihoFdr(ihoCells(rows)), ledger: ihoLedgerRead() }; };
   
   
  const IHO2 = { BAND: 0.6, PROMOTE_FWD: 25, DOWN_FWD: 15, KILL_UNITS: -3, LUCK_X: 2, COOLDOWN_DAYS: 14 };
  function ihoNorm(l) { return String(l || "").toLowerCase().trim(); }
  function ihoBase0(league, mk, m) { const v = ihALNum(m.baseThreshold); return v > 0 ? v : NaN; }
  function ihoBandOf(b, m, mk, band) { const e = Math.abs(ihALNum(m.edge)), b0 = ihoBase0(b.league, mk, m); return Number.isFinite(e) && Number.isFinite(b0) && e >= (band ? IHO2.BAND : 1) * b0; }
  function ihoPowersRead() { try { const p = JSON.parse(localStorage.getItem("ihOverseerPowers") || "null"); if (p && p.cells && p.cal) return p; } catch (_e) {} return { cells: {}, cal: {}, killed: false }; }
  function ihoPowersSave(p) { try { localStorage.setItem("ihOverseerPowers", JSON.stringify(p)); } catch (_e) {} }
   
  function ihoLedgerAdd(type, ev) {
    const led = ihoLedgerRead(), prev = led.length ? led[led.length - 1].hash : "GENESIS", ent = { id: "IHO-" + Date.now().toString(36) + "-" + led.length, at: ihALNowIso(), type, ev, prev };
    ent.hash = ihoHash(prev + JSON.stringify(ev) + ent.id); led.push(ent);
    try { localStorage.setItem("ihOverseerLedger", JSON.stringify(led.slice(-300))); } catch (_e) {}
  }
   
   
  function ihoPowersHtml() {
    try {
      const P = ihoPowersRead(), E = ihALEscape, a = Object.keys(P.cells).map((k) => { const c = P.cells[k]; return '<tr><td>' + E(k) + '</td><td>' + c.kind + '</td><td>' + c.state + '</td><td>' + (c.fwdN || 0) + '</td><td>' + E(c.why || "") + '</td></tr>'; }), b = Object.keys(P.cal).map((k) => { const c = P.cal[k]; return '<tr><td>' + E(k) + '</td><td>CALIBRATE k=' + Number(c.k).toFixed(2) + '</td><td>' + c.state + '</td><td></td><td></td></tr>'; });
      return '<section class="ihal-card"><div class="ihal-card-head"><div><div class="ihal-card-title">Overseer live powers</div><div class="ihal-card-sub">Mode ' + E(g_ihAL.mode) + (P.killed ? ' · KILLED by the accountability rule (run ihOverseerReset() to re-arm)' : '') + '. Powers act only in GUARD mode, only through the threshold gate, only after every evidence bar passes. Hard gates are never touched.</div></div></div><div class="ihal-tablewrap"><table><thead><tr><th>League · market</th><th>Power</th><th>State</th><th>Fwd games</th><th>Why</th></tr></thead><tbody>' + (a.concat(b).join("") || '<tr><td colspan="5" class="ihal-empty">No power has met its evidence bar. Nothing is overriding the engine.</td></tr>') + '</tbody></table></div></section>';
    } catch (e) { return ""; }
  }
  window.ihOverseerReset = function () { ihoPowersSave({ cells: {}, cal: {}, killed: false }); ihoLedgerAdd("RESET", { by: "manual" }); ihALNotify(); };
  window.ihOverseerKill = function () { const P = ihoPowersRead(); P.killed = true; ihoPowersSave(P); ihoLedgerAdd("KILL", { by: "manual" }); ihALNotify(); };
   
  window.ihALGetState = function () { return g_ihAL; };
  window.ihALGetDiagnostics = function () { return { summary: ihALBuildInsights(), dbStatus: g_ihAL.dbStatus, warning: g_ihAL.fallbackWarning, mode: g_ihAL.mode, lastTrainingSummary: g_ihAL.lastTrainingSummary }; };
  window.ihALSettleFromCompetition = ihALSettleFromCompetition;
  window.ihALActiveMultiplier = function (marketKey) { try { if (localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1") return 1; const b = ihALBucket(marketKey); return b ? ihALActiveMultiplier(b) : 1; } catch (_e) { return 1; } };
  window.ihALProjectionCorrection = function (marketKey, league, teamAName, teamBName) {
    try {
      if (localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1") return 0;
      const mk = String(marketKey || "").toLowerCase(), model = g_ihAL.models && g_ihAL.models[mk];
      if (!model || model.enabled !== true || model.formula !== IHFormula.ID) return 0;
      const c = ihALEstimateCorrection(model, { marketKey: mk, league: String(league || "unknown"), teamAName: String(teamAName || ""), teamBName: String(teamBName || ""), roleA: "home" });
      return Number.isFinite(c) ? Math.max(-1, Math.min(1, c)) : 0;
    } catch (_e) { return 0; }
  };
  window.ihALLiveSummary = function () {
    try {
      const off = localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1" || g_ihAL.mode === "OFF";
      const proj = Object.keys(g_ihAL.models || {}).filter((k) => g_ihAL.models[k] && g_ihAL.models[k].enabled === true);
      let thr = []; try { const gs = typeof window.ihGodScopeSummary === "function" ? window.ihGodScopeSummary() : null; thr = gs ? gs.live.map((x) => x.scope) : []; } catch (_g) { thr = []; }
      const adv = {}; Object.keys(g_ihAL.advModels || {}).forEach((k) => { const m = g_ihAL.advModels[k]; if (m && m.enabled === true && m.formula === IHFormula.ID) adv[k] = Number(m.w); });
      const tests = (g_ihAL.lastTrainingSummary && g_ihAL.lastTrainingSummary.projectionTests) || {};
      const advN = Math.max(0, ...["ft", "p1", "team_a", "team_b"].map((k) => Number(tests["advanced:" + k] && tests["advanced:" + k].n) || 0));
      return { off, mode: g_ihAL.mode, projections: proj, thresholds: thr, adv, advGames: advN, lastTrainingAt: g_ihAL.lastTrainingAt || null, status: (g_ihAL.lastTrainingSummary && g_ihAL.lastTrainingSummary.status) || null };
    } catch (_e) { return null; }
  };
  window.ihALAdvWeight = function (marketKey) {
    try {
      if (localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1" || g_ihAL.mode === "OFF") return 0;
      const m = g_ihAL.advModels && g_ihAL.advModels[String(marketKey || "").toLowerCase()];
      const w = m && m.enabled === true && m.formula === IHFormula.ID ? Number(m.w) : 0; /* a weight belongs to the formula it was proven with */
      return Number.isFinite(w) && w > 0 && w <= 1 ? w : 0;
    } catch (_e) { return 0; }
  };
  window.ihALCapturePredictionBatch = ihALCapturePredictionBatch;
  window.ihALInit = ihALInit;
   
  
  window.__ihALBridge = { purgeUnsettled: ihALPurgeUnsettled, deleteBatches: ihALDeleteBatches, saveBatch: ihALSaveBatch, saveMeta: ihALSaveMeta, invalidate: ihALInvalidateCaches, scoreResult: ihALScoreResult, norm: ihALNormalizeName, buildSample: ihALBuildSampleFromPick, inferSide: ihALInferSide, forceTrain: ihALForceTrain, init: ihALInit };
  if (typeof window.addEventListener === "function") window.addEventListener("pagehide", ihALFlushFallbackBatchWrites);

   
  

  const IHR_KEY = "IH_BRAIN_V2";
  const ihBr = (function () { try { return JSON.parse(localStorage.getItem(IHR_KEY) || "null"); } catch (_e) { return null; } })() ||
    { eras: [], seg: [], cold: [], form: [], diag: [], cfg: [], eraStats: [], run: { running: false }, sig: "", log: [] };
  let ihBrBusy = false, ihBrLastRev = -1, ihBrLastFpAt = 0;
  function ihBrSave() { try { localStorage.setItem(IHR_KEY, JSON.stringify(ihBr)); } catch (_e) {} }
  function ihBrLog(t) { ihBr.log.unshift(new Date().toLocaleString() + " · " + t); ihBr.log.length = Math.min(ihBr.log.length, 25); }
  function ihBrWilson(w, n, z) { if (!n) return [0, 1]; const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - s) / d, (c + s) / d]; }
  function ihBrEngineFp() {
    const inv = ihALConfigInventory(), tun = {};
    inv.forEach((t) => { tun[t.key] = JSON.stringify(t.runtime); });
    const gen = (document.querySelector('meta[name="generator"]') || {}).content || "";
    return { fp: ihALHash(gen + JSON.stringify(tun)), gen, tun };
  }
   
  function ihBrCheckEra() {
    const cur = ihBrEngineFp(), last = ihBr.eras[ihBr.eras.length - 1];
    if (last && last.fp === cur.fp) return false;
    /* the first look that also knows the settings is no change of the engine */
    const had = Object.keys((last && last.tun) || {}).length, now = Object.keys(cur.tun).length;
    if (last && last.gen === cur.gen && !had !== !now) { if (now) { last.fp = cur.fp; last.tun = cur.tun; } return false; }
    const diffs = [];
    if (last) { Object.keys(Object.assign({}, last.tun, cur.tun)).forEach((k) => { if ((last.tun || {})[k] !== cur.tun[k]) diffs.push(k + ": " + (last.tun || {})[k] + " → " + cur.tun[k]); }); if (last.gen !== cur.gen) diffs.push("engine build: " + last.gen + " → " + cur.gen); }
    ihBr.eras.push({ fp: cur.fp, gen: cur.gen, tun: cur.tun, at: Date.now(), diffs: diffs.slice(0, 40) });
    ihBr.eras = ihBr.eras.slice(-12);
    ihBrLog(last ? "ENGINE CHANGED (" + diffs.length + " differences). Old results kept as separate era; new era scored on its own." : "First engine fingerprint recorded.");
    return true;
  }

  function ihBrRows(includeShadow) {  
    return ihALLatestByEventMarket(ihALAllMarketRows(), (b, m) => m && m.side && /^(WIN|LOSS)$/i.test(String(m.result || "")) && (includeShadow || String(m.decision || "PLAY").toUpperCase() !== "NO PLAY") && (b.eventDateMs || b.capturedAtMs) != null);
  }
  function ihBrSegKeys(b, m) {
    const mk = m.marketKey, side = String(m.side).toUpperCase(), a = ihALNormalizeName(b.teamAName), c = ihALNormalizeName(b.teamBName), lg = ihALNormalizeName(b.league), pair = ihALPairKey({ teamAName: b.teamAName, teamBName: b.teamBName });
    const ratio = m.baseThreshold ? Math.abs(Number(m.edge) || 0) / m.baseThreshold : null;
    const bin = ratio == null ? "edge?" : ratio < 1.25 ? "edge<1.25x" : ratio < 1.75 ? "edge1.25-1.75x" : ratio < 2.5 ? "edge1.75-2.5x" : "edge2.5x+";
    const k = [];
    const teams = IH_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c];
    teams.filter(Boolean).forEach((t) => k.push(["Team", t, mk, side]));
    k.push(["League", lg, mk, side], ["Edge size", mk, side, bin], ["Confidence", mk, side, ihNormalizeGradeLabel(m.confidence || "UNRATED")]);
    if (pair) k.push(["Matchup", pair, mk, side]);
    return k.map((x) => x[0] + "|" + x.slice(1).join("|"));
  }
