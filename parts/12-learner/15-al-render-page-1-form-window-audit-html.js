/* PART of index.html. Inside ihALRenderPage, piece 1 of 2. */
  window.ihRemoteLearner = {
    on: ihRLOn,
    pull: function (opts) { return ihRLPull(true, opts); },
    flush: ihRLFlush,
    drain: ihRLDrain,
    status: function () { return { on: ihRLOn(), queued: ihRL.q.size, uploaded: ihRL.uploaded, downloaded: ihRL.downloaded, st: ihRL.st }; },
    test: { save: function (b) { g_ihAL.batches.push(b); return ihALSaveBatch(b); }, del: function (ids) { return ihALDeleteBatches(ids); } }
  };
  
  function ihALBuildCodeSnippet() {
    const multiplier = Object.assign({}, IH_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}, g_ihAL.thresholdMultipliers || {});
    const models = Object.assign({}, IH_AL_HARDCODED_DEFAULTS.projectionModels || {}, g_ihAL.models || {});
    return "let IH_AL_HARDCODED_DEFAULTS = {\n  thresholdMultipliers: " + JSON.stringify(multiplier, null, 2).replace(/^/gm, "  ") + ",\n  projectionModels: " + JSON.stringify(models, null, 2).replace(/^/gm, "  ") + "\n};\n";
  }
  
  
  function ihALRenderStatusPill() {
    if (g_ihAL.mode === "GUARD") return '<span class="ihal-pill live">AUTONOMOUS GUARD</span>';
    if (g_ihAL.mode === "LEARN") return '<span class="ihal-pill learn">LEARN ONLY</span>';
    return '<span class="ihal-pill off">APPLICATION OFF</span>';
  }
  function ihALRenderPage() {
    const stats = ihALBuildInsights();
    const allMarkets = {};
    Object.keys(stats.marketCounts).sort().forEach((k) => { allMarkets[k] = stats.marketCounts[k]; });
    const latest = g_ihAL.batches.slice().sort((a, b) => Number(b.capturedAtMs || 0) - Number(a.capturedAtMs || 0));
const recentRows = [];
latest.forEach(b => {
if (recentRows.length < IH_AL_MAX_VISIBLE_ROWS) (Array.isArray(b.markets) ? b.markets : []).forEach(m => {
if (m) recentRows.push({
batch: b,
market: m
});
});
});
    recentRows.sort((a, b) => Number(b.batch.capturedAtMs || 0) - Number(a.batch.capturedAtMs || 0));
    const visibleRows = recentRows.slice(0, IH_AL_MAX_VISIBLE_ROWS);
    const recentHtml = visibleRows.map(({ batch: b, market: m }) => {
      const result = String(m.result || "PENDING").toUpperCase();
const resultClass = result === "WIN" ? "win" : result === "LOSS" ? "loss" : result === "PUSH" ? "push" : result === "PENDING" ? "pending" : "observed";
      return '<tr><td><b>' + ihALEscape(b.teamAName || b.homeTeam || "Team A") + ' <i>vs</i> ' + ihALEscape(b.teamBName || b.awayTeam || "Team B") + '</b><small>' + ihALEscape(b.league || "unknown") + ' · ' + ihALEscape(b.eventDate && Number.isFinite(new Date(b.eventDate).getTime()) ? new Date(b.eventDate).toLocaleString() : "event time unverified") + '</small></td><td>' + ihALEscape(m.marketKey) + '<small>line ' + ihALEscape(m.line == null ? "NaN" : String(m.marketKey) === "handicap" ? displayLine(m.line) : m.line) + '</small></td><td><strong>' + ihALEscape(m.pick || "NO PLAY") + '</strong><small>edge ' + ihALEscape(ihStrictFinite(m.edge) ? Number(m.edge).toFixed(2) : "NaN") + " · proj " + ihALEscape(ihStrictFinite(m.projection) ? Number(m.projection).toFixed(2) : "NaN") + '</small></td><td><span class="ihal-result ' + resultClass + '">' + ihALEscape(result) + '</span><small>' + ihALEscape(m.reason || m.settlementNote || "Captured") + '</small></td><td>' + (m.actualValue == null ? '<span class="muted">NaN</span>' : ihALEscape(m.actualValue)) + '</td><td><span class="muted">Automatic only</span></td></tr>';
    }).join("") || '<tr><td colspan="6" class="ihal-empty">No prediction runs captured yet. Run a game once; all markets from that run will be archived here.</td></tr>';
    const formWindowRows = visibleRows.filter(({ market }) => market && market.features && market.features.formWindowDiagnostics).slice(0, 30);
    const formWindowCell = (w) => w ? ((Number(w.used) || 0) + " games · " + (ihStrictFinite(w.support) ? Number(w.support) + " support" : "NaN") + " · avg " + (ihStrictFinite(w.average) ? Number(w.average).toFixed(1) : "NaN")) : "NaN";
    const formWindowAuditHtml = '<section class="ihal-card"><div class="ihal-card-head"><div><div class="ihal-card-title">Last 5 / Previous 5 / Last 10 form audit</div><div class="ihal-card-sub">Market-specific valid samples captured at prediction time. This is observational only: the former short-form pass/fail requirement is removed; Last 5 and Last 10 remain active predictive inputs.</div></div></div><div class="ihal-tablewrap"><table><thead><tr><th>Game / market</th><th>Team A · L5 / P5 / L10</th><th>Team B · L5 / P5 / L10</th><th>Trend Δ avg A/B</th></tr></thead><tbody>' + (formWindowRows.map(({ batch, market }) => { const f=market.features.formWindowDiagnostics, a=f.A||{}, b=f.B||{}; return '<tr><td>' + ihALEscape(batch.teamAName || 'Team A') + ' vs ' + ihALEscape(batch.teamBName || 'Team B') + '<small>' + ihALEscape(batch.league || 'unknown') + ' · ' + ihALEscape(market.marketKey) + ' · ' + ihALEscape(f.direction || '') + ' ' + ihALEscape(f.line == null ? '' : f.line) + '</small></td><td>' + ihALEscape(formWindowCell(a.last5)) + '<small>Prev5: ' + ihALEscape(formWindowCell(a.previous5)) + ' · L10: ' + ihALEscape(formWindowCell(a.last10)) + '</small></td><td>' + ihALEscape(formWindowCell(b.last5)) + '<small>Prev5: ' + ihALEscape(formWindowCell(b.previous5)) + ' · L10: ' + ihALEscape(formWindowCell(b.last10)) + '</small></td><td>' + (a.last5 && a.previous5 && a.last5.average != null && a.previous5.average != null ? Number(a.last5.average-a.previous5.average).toFixed(1) : 'NaN') + ' / ' + (b.last5 && b.previous5 && b.last5.average != null && b.previous5.average != null ? Number(b.last5.average-b.previous5.average).toFixed(1) : 'NaN') + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="ihal-empty">No captured form-window diagnostics yet. They will appear on future prediction runs; existing historical rows are not retroactively fabricated.</td></tr>') + '</tbody></table></div></section>';
    const marketStatsRows = Object.keys(allMarkets).map((k) => {
      const r = allMarkets[k]; const acc = r.wins + r.losses ? (r.wins / (r.wins + r.losses) * 100).toFixed(1) + "%" : "NaN";
      return '<tr><td>' + ihALEscape(k) + '</td><td>' + r.logged + '</td><td>' + r.settled + '</td><td>' + r.noPlay + '</td><td>' + acc + '</td></tr>';
    }).join("") || '<tr><td colspan="5" class="ihal-empty">Waiting for data.</td></tr>';
    const changeRows = g_ihAL.changes.slice().reverse().slice(0, 20).map((c) => {
      const e = c.evidence || {};
      return '<div class="ihal-change"><div><span class="ihal-change-type">' + ihALEscape(c.type || "CHANGE") + '</span><b>' + ihALEscape(c.scope || "global") + '</b></div><p>' + ihALEscape(c.oldValue == null ? "NaN" : JSON.stringify(c.oldValue)) + ' <span>→</span> ' + ihALEscape(c.newValue == null ? "NaN" : JSON.stringify(c.newValue)) + '</p><small>' + ihALEscape(new Date(c.at || Date.now()).toLocaleString()) + ' · ' + ihALEscape(c.reason || "Validated holdout promotion") + '</small>' + (e.holdoutN || e.distinctEvents ? '<small>evidence: ' + ihALEscape(e.distinctEvents || e.holdoutN) + ' holdout/events · delta ' + ihALEscape(e.holdoutDelta == null ? (e.meanMaeImprovement == null ? "NaN" : Number(e.meanMaeImprovement).toFixed(3) + " MAE") : Number(e.holdoutDelta).toFixed(3)) + ' · lower CI ' + ihALEscape(e.ciLow == null ? "NaN" : Number(e.ciLow).toFixed(3)) + '</small>' : '') + '</div>';
    }).join("") || '<div class="ihal-empty">No automatic changes have passed validation yet. This is correct while the evidence is thin.</div>';
    const modelRows = Object.keys(g_ihAL.models).sort().map((mk) => {
      const m = g_ihAL.models[mk]; if (!m) return "";
      const v = m.validation || {};
      return '<tr><td>' + ihALEscape(mk) + '</td><td>' + (m.enabled ? '<span class="ihal-result win">ACTIVE</span>' : '<span class="ihal-result pending">OFF</span>') + '</td><td>' + (Number(m.n) || 0) + '</td><td>' + (v.holdoutN || "NaN") + '</td><td>' + (v.baselineMae == null ? "NaN" : Number(v.baselineMae).toFixed(2)) + '</td><td>' + (v.correctedMae == null ? "NaN" : Number(v.correctedMae).toFixed(2)) + '</td><td>' + (v.meanMaeImprovement == null ? "NaN" : Number(v.meanMaeImprovement).toFixed(2)) + '</td></tr>';
    }).join("") || '<tr><td colspan="7" class="ihal-empty">Projection corrections remain inactive until chronological holdout tests prove they reduce forecast error.</td></tr>';
    const advTests = (g_ihAL.lastTrainingSummary && g_ihAL.lastTrainingSummary.projectionTests) || {};
    const advRows = ["ft", "p1", "team_a", "team_b"].map((mk) => {
      const m = (g_ihAL.advModels || {})[mk] || {}, t = advTests["advanced:" + mk] || {};
      const state = m.enabled && m.formula === IHFormula.ID ? '<span class="ihal-result win">LIVE w=' + Number(m.w) + '</span>' : (m.cooldownUntil > Date.now() ? '<span class="ihal-result loss">ROLLED BACK</span>' : '<span class="ihal-result pending">TESTING</span>');
      return '<tr><td>' + ihALEscape(mk) + '</td><td>' + state + '</td><td>' + (t.n != null ? Number(t.n) : "NaN") + '</td><td>' + ihALEscape(String(t.reason || t.status || "Waiting for the first training run.")) + '</td></tr>';
    }).join("");
    const thresholdRows = (g_ihAL.lastTrainingSummary.thresholdAnalyses || []).map((t) => {
      const status = t.status === "PROVEN" ? "win" : t.status === "HOLDOUT_FAILED" ? "loss" : "pending";
      return '<tr><td>' + ihALEscape(t.bucket) + '</td><td><span class="ihal-result ' + status + '">' + ihALEscape(t.status) + '</span></td><td>' + (t.eventCount || 0) + '</td><td>' + (t.currentMultiplier == null ? ihALActiveMultiplier(t.bucket).toFixed(2) : Number(t.currentMultiplier).toFixed(2)) + '</td><td>' + (t.candidateMultiplier == null ? "NaN" : Number(t.candidateMultiplier).toFixed(2)) + '</td><td>' + (t.testDelta == null ? "NaN" : Number(t.testDelta).toFixed(3)) + '</td><td>' + ihALEscape(t.reason || "") + '</td></tr>';
    }).join("") || '<tr><td colspan="7" class="ihal-empty">Threshold experiments begin once the market family has enough distinct, verified, pre-game settlements.</td></tr>';
    const tunables = ihALConfigInventory();
    const configRows = tunables.map((p) => '<tr><td><b>' + ihALEscape(p.key) + '</b><small>' + ihALEscape(p.description) + '</small></td><td><code>' + ihALEscape(JSON.stringify(p.value)) + '</code></td><td><code>' + ihALEscape(JSON.stringify(p.runtime)) + '</code></td><td>' + ihALEscape(p.scope) + '</td><td>' + ihALEscape(p.min == null ? "NaN" : p.min) + ' / ' + ihALEscape(p.max == null ? "NaN" : p.max) + '</td></tr>').join("");
    const recentPct = stats.wins + stats.losses ? (stats.wins / (stats.wins + stats.losses) * 100).toFixed(1) + "%" : "NaN";
    const modeNotice = g_ihAL.mode === "GUARD" ? "Records continuously · validated projection corrections can change a projection or side · play-minimum changes are learned per league + market (120 games each) and auto-apply only when proven on later games · forward canaries can roll them back." : g_ihAL.mode === "LEARN" ? "Records and evaluates everything, but does not alter live projections or promote thresholds." : "The ledger keeps recording and settling, but live learning effects and training are paused.";
    ihALRefreshSizeEstimate();
    const bytes = g_ihAL.storageBytesEstimate > 1024 * 1024 ? (g_ihAL.storageBytesEstimate / 1024 / 1024).toFixed(1) + " MB" : (g_ihAL.storageBytesEstimate / 1024).toFixed(0) + " KB";
