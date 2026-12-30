/* PART of index.html. Inside installIHAutonomousLearner, piece 15 of 16. */
  async function ihBrRun(force) {
    if (ihBrBusy || g_ihAL.mode === "OFF") return;
    if (!window.ihHeavy.acquire("brain")) { ihBr.sigFull = ""; ihBrLastFpAt = 0; return; }
    ihBrBusy = true; ihBr.run = { running: true, startedAt: Date.now(), done: 0, total: 0 }; ihBrSave();
    try {
      ihBrCheckEra();
      const rows = ihBrRows().sort((x, y) => (x.batch.eventDateMs || x.batch.capturedAtMs) - (y.batch.eventDateMs || y.batch.capturedAtMs));
      const N = rows.length, cut = Math.floor(N * 0.7), agg = new Map(), team = new Map(), eras = new Map(), diag = [];
      ihBr.run.total = N;
      for (let i = 0; i < N; i++) {
        const { batch: b, market: m } = rows[i], win = /^WIN$/i.test(m.result) ? 1 : 0, late = i >= cut;
        ihBrSegKeys(b, m).forEach((k) => { let s = agg.get(k); if (!s) agg.set(k, s = { n: 0, w: 0, en: 0, ew: 0, ln: 0, lw: 0 }); s.n++; s.w += win; if (late) { s.ln++; s.lw += win; } else { s.en++; s.ew += win; } });
        const ek = String(m.configFingerprint || m.modelVersion || "unlabelled").slice(0, 24); let es = eras.get(ek); if (!es) eras.set(ek, es = { n: 0, w: 0 }); es.n++; es.w += win;
        [ihALNormalizeName(b.teamAName), ihALNormalizeName(b.teamBName)].forEach((t) => { if (!t) return; if (!team.has(t)) team.set(t, []); const own = team.get(t); /* one pick per game: the picks of one game are won and lost together, so one of them says nothing about a "next" one */ if (!own.length || own[own.length - 1].g !== b.eventKey) own.push({ g: b.eventKey, w: win }); });
         
        const ln = ihALNum(m.line), av = ihALNum(m.actualValue), sd = String(m.side).toUpperCase();
        if (ln != null && av != null && (sd === "OVER" || sd === "UNDER") && av !== ln) { const exp = (sd === "OVER") === (av > ln) ? "WIN" : "LOSS"; if (exp !== String(m.result).toUpperCase()) diag.push("GRADING MISMATCH " + b.teamAName + " v " + b.teamBName + " " + m.marketKey + ": " + sd + " " + ln + " actual " + av + " stored " + m.result); }
        if (Number.isFinite(Number(m.edge)) && (sd === "OVER" || sd === "UNDER") && Number(m.edge) < 0 && !m.appliedCorrection) diag.push("EDGE/SIDE CONTRADICTION " + b.teamAName + " v " + b.teamBName + " " + m.marketKey + " edge " + m.edge + " side " + sd);
        if (i % 300 === 299) { ihBr.run.done = i + 1; await ihALYieldToBrowser(); }
      }
       
      const seg = [];
      agg.forEach((s, k) => {
        if (s.n < 10) return; const r = s.w / s.n, [lo, hi] = ihBrWilson(s.w, s.n, 2.576), er = s.en ? s.ew / s.en : null, lr = s.ln ? s.lw / s.ln : null;
        let status = "WATCH";
if (hi < .5 && er < .5 && lr < .5 && s.en >= 3 && s.ln >= 3 && s.n >= 12) status = "TRAP";
        else if (lo > window.IH_MIN_WIN_RATE && er > window.IH_MIN_WIN_RATE && lr > window.IH_MIN_WIN_RATE && s.en >= 4 && s.ln >= 4 && s.n >= 20) status = "POCKET";
        else if (Math.abs(r - 0.5) < 0.12) return;
        seg.push({ k, n: s.n, w: s.w, rate: r, lo, hi, er, lr, status });
      });
      seg.sort((a, b2) => (a.status === b2.status ? Math.abs(b2.rate - 0.5) * Math.sqrt(b2.n) - Math.abs(a.rate - 0.5) * Math.sqrt(a.n) : a.status < b2.status ? 1 : -1));
      ihBr.seg = seg.slice(0, 120);
       
      let fn = 0, fw = 0; const cold = [], form = [];
      team.forEach((arr, t) => {
        for (let i = 5; i < arr.length; i++) { if (arr.slice(i - 5, i).reduce((a, b2) => a + b2.w, 0) <= 1) { fn++; fw += arr[i].w; } }
        if (arr.length >= 5) { const l5 = arr.slice(-5), w5 = l5.reduce((a, b2) => a + b2, 0); form.push({ t, w5, n: arr.length }); if (w5 <= 1) cold.push(t); }
      });
      const [flo, fhi] = ihBrWilson(fw, fn, 1.96), coldValid = fn >= 15 && fhi < 0.5;
      ihBr.coldRule = { n: fn, w: fw, rate: fn ? fw / fn : null, valid: coldValid };
      ihBr.cold = coldValid ? cold : []; ihBr.form = form.sort((a, b2) => a.w5 - b2.w5).slice(0, 12);
      ihBr.eraStats = Array.from(eras.entries()).map(([k, v]) => ({ k, n: v.n, rate: v.w / v.n })).sort((a, b2) => b2.n - a.n).slice(0, 6);
       
      const byVal = new Map();
      rows.forEach(({ batch: b, market: m }) => { const w = /^WIN$/i.test(m.result) ? 1 : 0; ((b.configSnapshot && b.configSnapshot.tunables) || []).forEach((t) => { const kk = t.key + "|" + JSON.stringify(t.runtime); let s = byVal.get(kk); if (!s) byVal.set(kk, s = { key: t.key, val: JSON.stringify(t.runtime), n: 0, w: 0 }); s.n++; s.w += w; }); });
      const perKey = new Map(); byVal.forEach((s) => { if (s.n >= 30) { if (!perKey.has(s.key)) perKey.set(s.key, []); perKey.get(s.key).push(s); } });
      ihBr.cfg = []; perKey.forEach((list, key) => { if (list.length < 2) return; list.sort((a, b2) => b2.w / b2.n - a.w / a.n); const best = list[0], worst = list[list.length - 1], [l1] = ihBrWilson(best.w, best.n, 1.96), [, h2] = ihBrWilson(worst.w, worst.n, 1.96); ihBr.cfg.push({ key, best: best.val, bestRate: best.w / best.n, bestN: best.n, worst: worst.val, worstRate: worst.w / worst.n, worstN: worst.n, proven: l1 > h2 }); });
      ihBr.cfg.sort((a, b2) => (b2.bestRate - b2.worstRate) - (a.bestRate - a.worstRate)); ihBr.cfg = ihBr.cfg.slice(0, 8);
      ihBr.diag = diag.slice(0, 30); ihBr.diagTotal = diag.length;
      ihBr.stats = { rows: N, wins: rows.filter((r) => /^WIN$/i.test(r.market.result)).length };
      ihBr.sig = N + "|" + ihBr.eras.length; ihBr.run = { running: false, completedAt: Date.now(), done: N, total: N };
      ihBrLog("Backtest over " + N + " settled decisions: " + seg.filter((s) => s.status === "TRAP").length + " traps, " + seg.filter((s) => s.status === "POCKET").length + " pockets, " + diag.length + " watchdog findings.");
      g_ihAL.lastNotice = "Brain backtest finished over " + N + " settled decisions.";
    } catch (e) { ihBr.run = { running: false, error: String(e && e.message || e) }; ihBrLog("Backtest error: " + ihBr.run.error); }
    ihBrBusy = false; window.ihHeavy.release("brain"); ihBrSave(); try { if (document.querySelector(".ihbr")) window.renderConfigsPanel(); } catch (_e) {}
  }
   
  const ihBrCss = `
/* IH-ENGINE-SECTION:CSS:CSS-008 START | RANGE=27329-27331| CODE_LINES=1 | SHARE=0.04% | NAME=brain-backtester-dashboard-styles | CLASS=COMPONENT-STYLES */
.ihbr{font:14px/1.45 system-ui,sans-serif;color:#e8eefc;display:grid;gap:12px;padding:2px}.ihbr h2{margin:0;font-size:22px}.ihbr .hero{background:linear-gradient(135deg,#0b2a4a,#1b1146);border:1px solid #2e4a7a;border-radius:18px;padding:16px}.ihbr .eyebrow{font-size:11px;letter-spacing:.14em;color:#7dd3fc;text-transform:uppercase;font-weight:700}.ihbr .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ihbr .k{background:#0f172a;border:1px solid #243049;border-radius:14px;padding:12px}.ihbr .k b{display:block;font-size:24px}.ihbr .k span{font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em}.ihbr .sec{background:#0f172a;border:1px solid #243049;border-radius:16px;padding:12px}.ihbr .sec h3{margin:0 0 8px;font-size:15px}.ihbr .row{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid #1e293b;font-size:12.5px}.ihbr .row:first-of-type{border-top:0}.ihbr .tag{font-size:10px;font-weight:800;padding:2px 7px;border-radius:99px;white-space:nowrap}.ihbr .TRAP,.ihbr .bad{background:#7f1d1d;color:#fecaca}.ihbr .POCKET,.ihbr .good{background:#14532d;color:#bbf7d0}.ihbr .WATCH,.ihbr .mid{background:#713f12;color:#fde68a}.ihbr .bar{height:8px;background:#1e293b;border-radius:9px;overflow:hidden}.ihbr .bar i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#34d399)}.ihbr button{background:#38bdf8;color:#04121f;border:0;border-radius:12px;padding:11px;font-weight:800;width:100%}.ihbr .muted{color:#94a3b8;font-size:12px}
/* IH-ENGINE-SECTION:CSS:CSS-008 END */
  `;
  function ihBrRender() {
    const E = ihALEscape, pct = (v) => v == null ? "NaN" : (v * 100).toFixed(1) + "%", st = ihBr.stats || {}, run = ihBr.run || {};
    const seg = (ihBr.seg || []), traps = seg.filter((s) => s.status === "TRAP"), pockets = seg.filter((s) => s.status === "POCKET"), watch = seg.filter((s) => s.status === "WATCH").slice(0, 6);
    const line = (s) => '<div class="row"><span>' + E(s.k.replace(/\|/g, " · ")) + '<br><span class="muted">' + s.w + "/" + s.n + " · 99% range " + pct(s.lo) + "–" + pct(s.hi) + " · early " + pct(s.er) + " / late " + pct(s.lr) + '</span></span><span class="tag ' + s.status + '">' + s.status + " " + pct(s.rate) + "</span></div>";
    const sec = (t, body, empty) => '<div class="sec"><h3>' + t + "</h3>" + (body || '<div class="muted">' + empty + "</div>") + "</div>";
    const pctDone = run.total ? Math.round(100 * (run.done || 0) / run.total) : run.completedAt ? 100 : 0, cr = ihBr.coldRule;
    return '<style>' + ihBrCss + '</style><div class="ihbr"><div class="hero"><div class="eyebrow">Ice hockey intelligence · autonomous brain v2</div><h2>Self-driving backtester</h2><p class="muted">Re-grades every settled decision, hunts traps and pockets by team, league, matchup, edge size and confidence, validates each on a chronological split, and applies only separately validated market-specific trap evidence; team betting-pick streaks are never treated as team form. Runs by itself, resumes after interruption.</p><div class="bar"><i style="width:' + pctDone + '%"></i></div><p class="muted">' + (run.running ? "Backtesting… " + (run.done || 0) + "/" + (run.total || 0) : run.error ? "Last run error: " + E(run.error) : run.completedAt ? "Last full backtest " + new Date(run.completedAt).toLocaleString() : "Waiting for the next automatic learning cycle") + '</p>' + (window.ihIRProgressStripHtml ? window.ihIRProgressStripHtml() : "") + '<button onclick="window.ihCopyEntireLearningPage&&window.ihCopyEntireLearningPage(this)">Copy entire Learning page</button> <button onclick="window.ihDownloadEntireLearningPage&&window.ihDownloadEntireLearningPage(this)">Download entire page (.txt)</button></div>' +
      '<div class="grid"><div class="k"><span>Decisions backtested</span><b>' + (st.rows || 0) + '</b></div><div class="k"><span>Overall hit rate</span><b>' + (st.rows ? pct(st.wins / st.rows) : "NaN") + '</b></div><div class="k"><span>Validated traps</span><b>' + traps.length + '</b></div><div class="k"><span>Validated pockets</span><b>' + pockets.length + '</b></div></div>' +
      (function () { const c = ihBrCapAudit(); const row = (a, b) => '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>";
        return sec("Recording check (live predictions)", c.runs ? row("Live runs saved", c.runs + " (" + c.events + " games)") + row("From Auto Parlay", c.parlay) + row("Saved in last 24h", c.last24) + row("Markets recorded", c.markets + " (" + c.noPlay + " NO PLAY)") + row("Saved before kickoff, verified", c.preKick) + row("Last saved", c.last ? new Date(c.last).toLocaleString() : "NaN") + row("Imported history (not live)", c.legacy) : "", "⚠ No live prediction runs are saved yet. " + c.legacy + " records are imported history only."); })() +
      sec("Traps (shown only, not applied to picks)", traps.slice(0, 10).map(line).join(""), "None proven yet. A trap needs ≥12 results, a 99% bound under 50%, and the same weakness in both halves of history.") +
      sec("Pockets (proven strengths)", pockets.slice(0, 10).map(line).join(""), "None proven yet. Needs ≥20 results with a 99% lower bound above 52.4%.") +
      sec("Historical pick-streak diagnostic (not a team-form rule)", cr ? '<div class="row"><span>After a team won ≤1 of its last 5 graded picks, the next pick won ' + cr.w + "/" + cr.n + " (" + pct(cr.rate) + ')</span><span class="tag ' + (cr.valid ? "TRAP" : "WATCH") + '">' + (cr.valid ? "DIAGNOSTIC ONLY" : "WATCH") + "</span></div>" : "", "Not computed yet.") +
      sec("Watch list", watch.map(line).join(""), "Nothing leaning yet.") +
      sec("Config lab (natural experiments)", (ihBr.cfg || []).map((c) => '<div class="row"><span>' + E(c.key) + '<br><span class="muted">best ' + E(c.best) + " " + pct(c.bestRate) + " (n" + c.bestN + ") vs " + E(c.worst) + " " + pct(c.worstRate) + " (n" + c.worstN + ')</span></span><span class="tag ' + (c.proven ? "POCKET" : "WATCH") + '">' + (c.proven ? "PROPOSE" : "UNPROVEN") + "</span></div>").join(""), "Needs history recorded under at least two different values of the same setting, 30+ results each.") +
      sec("Engine change tracker", (ihBr.eras || []).slice().reverse().slice(0, 4).map((e) => '<div class="row"><span>' + new Date(e.at).toLocaleDateString() + " · " + E(e.gen.slice(0, 40)) + '<br><span class="muted">' + (e.diffs.length ? E(e.diffs.slice(0, 4).join(" | ")) : "baseline") + "</span></span></div>").join("") + (ihBr.eraStats || []).map((e) => '<div class="row"><span class="muted">era ' + E(e.k) + "</span><span>" + e.n + " · " + pct(e.rate) + "</span></div>").join(""), "No fingerprint yet.") +
      sec("Bug watchdog (" + (ihBr.diagTotal || 0) + " findings)", (ihBr.diag || []).slice(0, 6).map((d) => '<div class="row"><span>' + E(d) + "</span></div>").join(""), "No grading mismatches or edge/side contradictions found in stored history.") +
      sec("Brain log", (ihBr.log || []).slice(0, 5).map((l) => '<div class="row"><span class="muted">' + E(l) + "</span></div>").join(""), "Empty.") + "</div>";
  }
   
  function ihBrRepairLegacyActuals() {
    let fixed = 0; const touched = [];
    g_ihAL.batches.forEach((b) => {
      if (!b || b.source !== "legacy-tracker-import" || !b.markets || !b.markets[0]) return;
      const m = b.markets[0], mk = String(m.marketKey || "").toLowerCase();
      if (!/^(q[1-4]|h2)$/.test(mk)) return;
      const orig = b.sourceSnapshots && b.sourceSnapshots.legacyTrackedPick; if (!orig) return;
      const nv = ihALLegacyActualValue(orig, mk, b.roleA);
      if (nv != null && nv !== m.actualValue) { m.actualValueBeforeRepair = m.actualValue; m.actualValue = nv; fixed++; touched.push(b); }
    });
    if (fixed) { ihALInvalidateCaches(true); touched.forEach((b) => ihALSaveBatch(b)); ihALSaveMeta(); ihBrLog("Repaired " + fixed + " legacy period actual values (old parser kept one team's goals instead of the combined total)."); ihBrSave(); }
    return fixed;
  }
  function ihBrCapAudit() {
    const live = g_ihAL.batches.filter((b) => b && !b.source), day = Date.now() - 864e5;
    const mk = live.reduce((a, b) => a + (b.markets || []).length, 0), np = live.reduce((a, b) => a + (b.markets || []).filter((m) => m.decision === "NO PLAY").length, 0);
    return { runs: live.length, events: new Set(live.map((b) => b.eventKey)).size, markets: mk, noPlay: np, last24: live.filter((b) => b.capturedAtMs >= day).length,
      parlay: live.filter((b) => b.origin === "auto_parlay").length, preKick: live.filter((b) => b.eventIdVerified && b.eventDateMs && b.capturedAtMs < b.eventDateMs).length,
      last: live.reduce((m, b) => Math.max(m, b.capturedAtMs || 0), 0), legacy: g_ihAL.batches.length - live.length };
  }
  window.ihBrain = { run: ihBrRun, state: ihBr, render: ihBrRender, repair: ihBrRepairLegacyActuals };
  window.__ihLegacyLedgerRenderCache = window.__ihLegacyLedgerRenderCache || { html: null, revision: -1, promise: null };
  window.ihLegacyLedgerEnsureLoaded = function (details, force) {
    const d = details || document.getElementById("ihLegacyLedgerDetails");
    const currentHost = () => document.getElementById("ihLegacyLedgerContent");
    let host = currentHost();
    if (!host) return Promise.resolve(false);
    if (!force && (!d || d.open !== true)) return Promise.resolve(false);
    const cache = window.__ihLegacyLedgerRenderCache;
    const revision = Number(window.__ihLegacyLedgerRevision) || 0;
    const attach = () => {
      const liveHost = currentHost();
      if (!liveHost || !liveHost.isConnected) return false;
      const nowRevision = Number(window.__ihLegacyLedgerRevision) || 0;
      if (cache.html == null || cache.revision !== nowRevision) {
        cache.html = ihRenderLearnerPage();
        cache.revision = nowRevision;
      }
      liveHost.innerHTML = cache.html;
      liveHost.dataset.loaded = "1"; liveHost.dataset.loading = "0";
      liveHost.removeAttribute("aria-busy");
      return true;
    };
    if (host.dataset.loaded === "1" && cache.revision === revision) return Promise.resolve(true);
    if (cache.promise) return cache.promise.then(() => attach()).catch(() => false);
    host.dataset.loading = "1"; host.setAttribute("aria-busy", "true");
    cache.promise = Promise.resolve(window.__ihALBridge && window.__ihALBridge.init ? window.__ihALBridge.init() : null)
      .then(() => new Promise((resolve) => {
        const defer = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (fn) => setTimeout(fn, 0);
        defer(() => { try { resolve(attach()); } catch (e) {
          const liveHost = currentHost();
          if (liveHost) { liveHost.textContent = "Legacy ledger failed to render: " + String(e && e.message || e); liveHost.dataset.loading = "0"; liveHost.removeAttribute("aria-busy"); }
          resolve(false);
        }});
      }))
      .finally(() => { cache.promise = null; });
    return cache.promise;
  };
  window.renderConfigsPanel = function () {
    const panel = document.getElementById("trackerAnalyticsPanel"); if (!panel) return;
    try { if (typeof syncTrackerModalView === "function") syncTrackerModalView(); } catch (_e) {}
    try { panel.classList.remove("tracker-hidden"); } catch (_e) {} if (panel.style) panel.style.display = "block";
    panel.innerHTML = ihBrRender() + '<details id="ihLegacyLedgerDetails" style="margin-top:12px;border:1px solid #2e4a7a;background:#0f172a" ontoggle="if(this.open&&window.ihLegacyLedgerEnsureLoaded)window.ihLegacyLedgerEnsureLoaded(this,false)"><summary style="color:#7dd3fc;padding:12px 10px;min-height:46px;display:flex;align-items:center;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent">Full learning ledger (results, history and export)</summary><div id="ihLegacyLedgerContent" style="padding:8px 0">Open to load the full legacy ledger.</div></details>';
  };
   
  function ihBrTick() { try { if (!g_ihAL.batches.length || ihBrBusy) return; if (window.ihHeavy.busy() && window.ihHeavy.owner() !== "brain") return; const __rev = Number(window.__ihLegacyLedgerRevision) || 0, __now = Date.now(); if (!ihBr.run.running && __rev === ihBrLastRev && __now - ihBrLastFpAt < 300000) return; ihBrLastRev = __rev; ihBrLastFpAt = __now;
const sig = ihoHash(JSON.stringify(ihBrRows().map(({ batch: b, market: m }) => [ b.eventKey, b.eventDateMs, b.capturedAtMs, b.teamAName, b.teamBName, b.league, b.competitionId, m.marketKey, m.side, m.decision, m.result, m.actualValue, m.line, m.edge, m.baseThreshold, m.confidence, m.configFingerprint, m.modelVersion, m.appliedCorrection ]))) + "|" + ihBrEngineFp().fp; if (ihBr.run.running || sig !== ihBr.sigFull) { ihBr.sigFull = sig; ihBrRun(false); } } catch (_e) {} }
  setTimeout(function () { ihALInit().then(function () { setTimeout(function () { try { ihBrRepairLegacyActuals(); } catch (_e) {} ihBrTick(); }, 3500); setInterval(ihBrTick, 60000); }); }, 0);

   
  window.__ihALHardcodedDefaults = IH_AL_HARDCODED_DEFAULTS;
  ihALInit().then(() => {
    if (ihALPendingWrites.length) {
      const pending = ihALPendingWrites.splice(0);
      pending.forEach((b) => ihALPutBatch(b));
    }
    if (g_ihAL.batches.length) { ihALScheduleTraining(); }
    ihALScheduleLegacyMigration();
  });
})();

