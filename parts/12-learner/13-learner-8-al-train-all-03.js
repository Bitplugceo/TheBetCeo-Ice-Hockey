/* PART of index.html. Inside installIHAutonomousLearner, piece 8 of 16. */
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
   
