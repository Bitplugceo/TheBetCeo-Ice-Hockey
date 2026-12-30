/* PART of index.html. Inside installIHAutonomousLearner, piece 8 of 16. */
  function ihALBuildInsights() {
    if (ihALInsightsCache) return ihALInsightsCache;
    const out = { batches: g_ihAL.batches.length, markets: 0, settled: 0, pending: 0, unsettleable: 0, plays: 0, noPlays: 0, wins: 0, losses: 0, pushes: 0, observed: 0, uniqueEvents: new Set(), leagueCounts: Object.create(null), marketCounts: Object.create(null), noIdCount: 0, pregameEligible: 0, trainingRows: 0, changes: g_ihAL.changes.length, activeCorrectionMarkets: 0, activeThresholdBuckets: 0 };
    g_ihAL.batches.forEach((b) => {
      out.uniqueEvents.add(b.eventKey);
      if (!b.eventIdVerified) out.noIdCount++;
      (b.markets || []).forEach((m) => {
        out.markets++;
        if (m.decision === "PLAY") out.plays++; else out.noPlays++;
        if (m.result) out.settled++;
        else if (m.settlementNote) out.unsettleable++;
        else out.pending++;
        if (m.result === "WIN") out.wins++;
        if (m.result === "LOSS") out.losses++;
        if (m.result === "PUSH") out.pushes++;
        if (m.result === "OBSERVED") out.observed++;
        
        out.leagueCounts[b.league] = (out.leagueCounts[b.league] || 0) + 1;
        out.marketCounts[m.marketKey] = out.marketCounts[m.marketKey] || { logged: 0, settled: 0, wins: 0, losses: 0, noPlay: 0 };
        out.marketCounts[m.marketKey].logged++;
        if (m.result) out.marketCounts[m.marketKey].settled++;
        if (m.result === "WIN") out.marketCounts[m.marketKey].wins++;
        if (m.result === "LOSS") out.marketCounts[m.marketKey].losses++;
        if (m.decision !== "PLAY") out.marketCounts[m.marketKey].noPlay++;
      });
    });
    out.uniqueEvents = out.uniqueEvents.size;
out.trainingRows = out.pregameEligible = ihALAllTrainingRows().length;
    out.activeCorrectionMarkets = Object.keys(g_ihAL.models).filter((k) => g_ihAL.models[k] && g_ihAL.models[k].enabled).length;
    out.activeThresholdBuckets = Object.keys(g_ihAL.thresholdMultipliers).filter((k) => Math.abs((Number(g_ihAL.thresholdMultipliers[k]) || 1) - 1) > 0.001).length;
    ihALInsightsCache = out;
    return out;
  }
  

  

  function ihALBatchCompetitionId(batch) {
    const b = batch || {}, f = b.fixtureMeta || b.fixture || b.matchMeta || b.eventMeta || {}, c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
    const v = b.competitionId || b.competitionID || b.competition_id || f.competitionId || f.competitionID || f.competition_id || f.tournamentId || f.uniqueTournamentId || c.id || c.uid || c.competitionId;
    return v == null || String(v).trim() === "" ? "" : String(v).trim();
  }
  window.ihALScheduleTraining = function () { return ihALScheduleTraining(); };
  function ihALScheduleTraining(force) {
    if (force === true) ihALTrainingNextForce = true; /* a pass asked for by hand is not lost when it is planned again */
    if (ihALLastTrainingTimer) clearTimeout(ihALLastTrainingTimer);
    ihALLastTrainingTimer = setTimeout(function () { const f = ihALTrainingNextForce; ihALTrainingNextForce = false; ihALTrainAll(f).catch(function (e) { g_ihAL.lastNotice = "Learning pass warning: " + String(e && e.message || e); ihALSaveMeta(); }); }, 20000);
  }
  async function ihALTrainAll(force) {
    if (g_ihAL.mode === "OFF") return null;
    if (ihALTrainingBusy) { ihALTrainingRerunRequested = true; ihALTrainingRerunForce = ihALTrainingRerunForce || !!force; return null; }
    await ihALInit();
    if (ihALTrainingBusy) { ihALTrainingRerunRequested = true; ihALTrainingRerunForce = ihALTrainingRerunForce || !!force; return null; }
    const settledRows = ihALAllMarketRows().filter((r) => ihALRecordPregameEligible(r.batch, r.market) && r.market.actualValue != null && !!r.market.settledAt && /^(WIN|LOSS|PUSH)$/i.test(String(r.market.result || "")));
const uniqueKeys = new Set(settledRows.map(r => [ ihALBatchCompetitionId(r.batch), r.batch.seasonId || "", r.batch.eventKey, String(r.market.marketKey || "").toLowerCase() ].join("|")));
    if (g_ihAL.lastTrainingSettledKeys > uniqueKeys.size) g_ihAL.lastTrainingSettledKeys = uniqueKeys.size;
    if (!force && uniqueKeys.size < g_ihAL.lastTrainingSettledKeys + IH_AL_MIN_NEW_SETTLED) return null;
    if (uniqueKeys.size < 60) {
      g_ihAL.lastTrainingSummary = { status: "GATHERING", eligibleRows: uniqueKeys.size, nextTrainingAt: Math.max(60, g_ihAL.lastTrainingSettledKeys + IH_AL_MIN_NEW_SETTLED), note: "Recording all predictions; automatic promotion waits for enough verified pre-game settlements." };
      g_ihAL.lastNotice = "Learning: gathering verified pre-game settlements (" + uniqueKeys.size + "). No configuration changed.";
      g_ihAL.lastTrainingBatchCount = g_ihAL.batches.length;
      g_ihAL.lastTrainingSettledKeys = uniqueKeys.size;
      g_ihAL.lastTrainingAt = ihALNowIso();
      ihALSaveMeta(); ihALNotify();
      return g_ihAL.lastTrainingSummary;
    }
    if (!window.ihHeavy.acquire("al-train")) { if (force) setTimeout(function () { ihALTrainAll(true).catch(function () {}); }, 8000); else ihALScheduleTraining(); return null; }
    ihALTrainingBusy = true;
    try {
      const tests = {};
      const marketKeys = Array.from(new Set(settledRows.map((r) => String(r.market.marketKey || "").toLowerCase()))).filter((mk) => IH_AL_MARKETS.has(mk));
      for (let i = 0; i < marketKeys.length; i++) {
        if (i > 0) await ihALYieldToBrowser();
        const mk = marketKeys[i];
        const result = ihALFitBiasWithValidation(mk);
        tests["projection:" + mk] = Object.assign({}, result, { model: undefined });
        if (result.status === "PROVEN" && result.model) {
          const previous = g_ihAL.models[mk];
          g_ihAL.models[mk] = result.model;
{
g_ihAL.changes.forEach(c => { if (c && c.type === "PROJECTION_CORRECTION_VALIDATED" && c.scope === mk && c.oldModel) { delete c.oldModel; c.rollbackAvailable = false; } });
g_ihAL.changes.push({
oldModel: previous ? JSON.parse(JSON.stringify(previous)) : null, id: "PROJ-" + Date.now().toString(36) + "-" + mk, at: ihALNowIso(), type: "PROJECTION_CORRECTION_VALIDATED", scope: mk, oldValue: previous ? { enabled: !!previous.enabled, globalBias: previous.globalBias } : { enabled: false }, newValue: { enabled: true, globalBias: result.model.globalBias, n: result.model.n }, evidence: { holdoutN: result.holdoutN, baselineMae: result.baselineMae, correctedMae: result.correctedMae, meanMaeImprovement: result.meanMaeImprovement, ciLow: result.ciLow, ciHigh: result.ciHigh
},
rollbackAvailable: !!previous,
codeHint: "hard-code this market model via IH_AL_HARDCODED_DEFAULTS.projectionModels." });
          }
        }
      }
      try { ihALAdvTrainAll(tests); } catch (_advErr) { tests.advancedError = String(_advErr && _advErr.message || _advErr).slice(0, 160); }
      let thresholdAnalyses = [];
      const thresholdBuckets = ["ft", "p1", "team_a", "team_b", "handicap"];
      for (let i = 0; i < thresholdBuckets.length; i++) {
        await ihALYieldToBrowser();
        thresholdAnalyses.push(ihALAnalyzeThresholdBucket(thresholdBuckets[i]));
      }
      tests.thresholdBuckets = thresholdAnalyses.map((x) => Object.assign({}, x));
      if (g_ihAL.mode === "GUARD") {
        const provenProjection = Object.keys(g_ihAL.models).filter((k) => g_ihAL.models[k] && g_ihAL.models[k].enabled).length;
        g_ihAL.lastNotice = "Guard pass complete. Threshold minimums are learned per league + market (120 games each) by the supervisor; the all-leagues market view is a report only. Active validated projection corrections: " + provenProjection + ".";
      } else {
        g_ihAL.lastNotice = "LEARN mode: test reports updated; no runtime changes applied.";
      }
      g_ihAL.lastTrainingSummary = { status: "COMPLETE", at: ihALNowIso(), eligibleUniqueMarketEvents: uniqueKeys.size, projectionTests: tests, thresholdAnalyses };
      g_ihAL.lastTrainingAt = ihALNowIso();
      g_ihAL.lastTrainingBatchCount = g_ihAL.batches.length;
      g_ihAL.lastTrainingSettledKeys = uniqueKeys.size;
      g_ihAL.changes = g_ihAL.changes.slice(-IH_AL_MAX_CHANGE_LOG);
      ihALCheckCanaries();
      ihALInvalidateCaches(false);
      try { ihoLedgerCycle(); } catch (_eO) {}
      ihALSaveMeta();
      ihALNotify();
      return g_ihAL.lastTrainingSummary;
    } finally {
      ihALTrainingBusy = false; window.ihHeavy.release("al-train");
      if (ihALTrainingRerunRequested && g_ihAL.mode !== "OFF") {
        const again = ihALTrainingRerunForce; ihALTrainingRerunRequested = ihALTrainingRerunForce = false;
        ihALScheduleTraining(again);
      }
    }
  }
  function ihALCheckCanaries() {
    if (!Array.isArray(g_ihAL.canaries)) g_ihAL.canaries = [];
    g_ihAL.canaries.forEach((canary) => { try {
      if (!canary || typeof canary !== "object" || canary.status !== "WATCHING" || canary.type !== "threshold") return;
      if (!Array.isArray(canary.checkedEventKeys)) canary.checkedEventKeys = [];
      const appliedMs = ihALDateMs(canary.appliedAt);
      if (!(appliedMs > 0)) return;
const evs = ihALGetThresholdEvents(canary.bucket).map(event => ({ ...event, records: event.records.filter(r => r.batch.capturedAtMs >= appliedMs) })).filter(event => {
        if (!event.records.length) return false;
        const hasFresh = event.records.some((r) => r.batch.capturedAtMs >= appliedMs);
        if (hasFresh && !canary.checkedEventKeys.includes(event.key)) canary.checkedEventKeys.push(event.key);
        return hasFresh && canary.checkedEventKeys.includes(event.key);
      });
      if (evs.length < 35) return;
      const base = ihALEvaluateMultiplier(evs, canary.oldValue), active = ihALEvaluateMultiplier(evs, canary.newValue);
      const diffs = active.eventScores.map((x, i) => x.score - base.eventScores[i].score);
      const ci = ihALBootCi(diffs, 500);
      if (evs.length >= 35 && active.selectedEvents >= 15 && base.selectedEvents >= 15 && ci.high < -0.025) {
        g_ihAL.thresholdMultipliers[canary.bucket] = canary.oldValue;
        canary.status = "AUTO_ROLLED_BACK";
        canary.resolvedAt = ihALNowIso();
        canary.forwardDelta = ci.mean; canary.ciLow = ci.low; canary.ciHigh = ci.high;
        g_ihAL.changes.push({
id: "ROLLBACK-" + Date.now().toString(36) + "-" + canary.bucket + "-" + canary.id, at: ihALNowIso(), type: "AUTO_ROLLBACK", scope: canary.bucket, oldValue: canary.newValue, newValue: canary.oldValue, evidence: { forwardEvents: evs.length, delta: ci.mean, ciLow: ci.low, ciHigh: ci.high }, reason: "Post-promotion canary showed statistically persuasive deterioration; previous multiplier restored." });
        g_ihAL.lastNotice = "CANARY AUTO-ROLLBACK: restored previous " + canary.bucket + " threshold multiplier after forward underperformance.";
      } else if (evs.length >= 60) {
        canary.status = "CANARY_CLOSED";
        canary.resolvedAt = ihALNowIso(); canary.forwardDelta = ci.mean; canary.ciLow = ci.low; canary.ciHigh = ci.high;
        g_ihAL.changes.push({ id: "CANARY-" + Date.now().toString(36) + "-" + canary.bucket + "-" + canary.id,
at: ihALNowIso(),
type: "CANARY_CLOSED", scope: canary.bucket, oldValue: canary.oldValue, newValue: canary.newValue, evidence: { forwardEvents: evs.length, delta: ci.mean, ciLow: ci.low, ciHigh: ci.high }, reason: "Forward canary reached its review window; no decisive auto-rollback condition was met." });
      }
    } catch (_canaryErr) {} });
  }
  function ihALExportBuildPart(p, PART, day, parts) {
    const reg = {}, rows = [];
    g_ihAL.batches.slice(p * PART, (p + 1) * PART).forEach((b) => {
      const cs = b && b.configSnapshot;
      if (cs && Array.isArray(cs.tunables) && cs.tunables.length) {
        const j = JSON.stringify(cs.tunables), h = ihALHash(j) + "-" + j.length;
        reg[h] = cs.tunables;
        rows.push(JSON.stringify(Object.assign({}, b, { configSnapshot: Object.assign({}, cs, { tunables: undefined, tunablesHash: h }) })));
      } else rows.push(JSON.stringify(b));
    });
    const head = { format: "IH_AUTONOMOUS_LEARNER_BACKUP", schemaVersion: IH_AL_SCHEMA_VERSION, exportedAt: ihALNowIso(), part: p + 1, parts: parts, note: "Part " + (p + 1) + " of " + parts + ". Each part imports on its own.", tunableRegistry: reg };
    if (p === 0) head.learner = { mode: g_ihAL.mode, thresholdMultipliers: g_ihAL.thresholdMultipliers, models: g_ihAL.models, advModels: g_ihAL.advModels || {}, changes: g_ihAL.changes, canaries: g_ihAL.canaries, lastTrainingAt: g_ihAL.lastTrainingAt, lastTrainingSettledKeys: g_ihAL.lastTrainingSettledKeys, lastTrainingSummary: g_ihAL.lastTrainingSummary };
    const hs = JSON.stringify(head);
    return new File([hs.slice(0, -1) + ',"batches":[' + rows.join(",") + "]}"], "ih-learner-" + day + "-part" + (p + 1) + "of" + parts + ".json", { type: "application/json" });
  }
  function ihALExport() {
    const PART = 300, n = g_ihAL.batches.length, parts = Math.max(1, Math.ceil(n / PART)), day = new Date().toISOString().slice(0, 10);
    const old = document.getElementById("ihALExportBox"); if (old) old.remove();
    const box = document.createElement("div"); box.id = "ihALExportBox";
    box.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.85);overflow:auto;padding:20px;color:#fff;font:15px -apple-system,sans-serif";
    let html = "<div style='max-width:520px;margin:auto'><h3>Export full brain</h3><p>" + n + " runs, split into " + parts + " small files so the phone does not run out of memory. Tap each part and save it to Files.</p>";
    for (let p = 0; p < parts; p++) html += "<button data-p='" + p + "' style='display:block;width:100%;margin:6px 0;padding:12px;font-size:15px'>Part " + (p + 1) + " of " + parts + "</button>";
    box.innerHTML = html + "<button data-close='1' style='display:block;width:100%;margin:14px 0;padding:12px;font-size:15px'>Close</button></div>";
    box.addEventListener("click", async (ev) => {
      const t = ev.target; if (!t || t.tagName !== "BUTTON") return;
      if (t.dataset.close) { box.remove(); return; }
      const p = Number(t.dataset.p), label = "Part " + (p + 1) + " of " + parts;
      t.textContent = "Building " + label + "…"; t.disabled = true;
      try {
        await ihALYieldToBrowser();
        const f = ihALExportBuildPart(p, PART, day, parts); let shared = false;
        try { if (navigator.canShare && navigator.canShare({ files: [f] }) && navigator.share) { await navigator.share({ files: [f] }); shared = true; } } catch (e) { if (e && e.name === "AbortError") { t.disabled = false; t.textContent = label; return; } }
        if (!shared) { const url = URL.createObjectURL(f), a = document.createElement("a"); a.href = url; a.download = f.name; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 15000); }
        t.textContent = "✓ " + label + " done (tap to redo)";
      } catch (e) { t.textContent = "Failed: " + String(e && e.message || e); }
      t.disabled = false;
    });
    document.body.appendChild(box);
  }
   
  const ihALTunH = new WeakMap();
  function ihALTunHash(arr) { let h = ihALTunH.get(arr); if (!h) { const j = JSON.stringify(arr); h = ihALHash(j) + "-" + j.length; ihALTunH.set(arr, h); } return h; }
  function ihALInternTunables(b, intern, reg) {
    const cs = b && b.configSnapshot; if (!cs) return;
    if (!Array.isArray(cs.tunables) && cs.tunablesHash && reg && reg[cs.tunablesHash]) cs.tunables = reg[cs.tunablesHash];
    if (!Array.isArray(cs.tunables) || !cs.tunables.length) return;
    const h = ihALTunHash(cs.tunables); cs.tunablesHash = h;
    const prev = intern.get(h); if (prev) cs.tunables = prev; else intern.set(h, cs.tunables);
  }
  async function ihALInternAll() { const intern = new Map(), L = g_ihAL.batches; for (let i = 0; i < L.length; i++) { ihALInternTunables(L[i], intern, null); if (i % 40 === 39) await ihALYieldToBrowser(); } }
  async function ihALStreamBatches(file, onHead, onBatch, CH) {
    const dec = new TextDecoder("utf-8"), size = file.size; CH = CH || 4 * 1048576;
    let pos = 0, pre = "", phase = 0, depth = 0, inStr = false, esc = false, partial = "", done = false, tail = "";
while (pos < size && !done) {
      const buf = await file.slice(pos, Math.min(size, pos + CH)).arrayBuffer(); pos += buf.byteLength;
      let t = dec.decode(buf, { stream: pos < size });
      if (phase === 0) {
        pre += t; const m = /"batches"\s*:\s*\[/.exec(pre);
        if (!m) { if (pre.length > 80e6) throw new Error("Backup header not found."); continue; }
        let head = {}; try { head = JSON.parse(pre.slice(0, m.index).replace(/,\s*$/, "") + "}"); } catch (_e) {}
        onHead(head); t = pre.slice(m.index + m[0].length); pre = ""; phase = 1;
      }
      let s = partial ? 0 : -1;
      for (let i = 0; i < t.length; i++) {
        const c = t.charCodeAt(i);
        if (inStr) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) inStr = false; continue; }
        if (c === 34 && depth > 0) { inStr = true; continue; }
        if (depth === 0 && c !== 123 && c !== 93 && c !== 44 && c > 32) throw new Error("The learner backup holds something that is not a prediction.");
        if (c === 123 || c === 91) { if (depth === 0 && c === 123) s = i; depth++; continue; }
        if (c === 125 || c === 93) {
          if (depth === 0) { if (c === 93) {
done = true;
tail = t.slice(i + 1);
break;
}
continue; }
          depth--;
          if (depth === 0 && c === 125) { const obj = partial + t.slice(s < 0 ? 0 : s, i + 1); partial = ""; s = -1; await onBatch(obj); }
        }
      }
      if (!done && s >= 0) partial += t.slice(s);
    }
if (done) {
while (pos < size) {
const buf = await file.slice(pos, Math.min(size, pos + CH)).arrayBuffer();
pos += buf.byteLength;
tail += dec.decode(buf, { stream: pos < size });
}
if (!/^\s*\}\s*$/.test(tail)) throw new Error("Learner backup is truncated or incomplete.");
}
if (!done || depth !== 0 || inStr || partial !== "") throw new Error("Learner backup is truncated or incomplete.");
  }
