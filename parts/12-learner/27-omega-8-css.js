/* PART of index.html. Inside installIHOmega, piece 8 of 12. */
function ihLearnerChangeReport() {
const L = [];
const bar = "==================================================";
const sec2 = t => { L.push("", bar, t, bar); };
L.push("LEARNER CHANGE REPORT \u2014 everything the learner changed, and why");
L.push("Generated: " + new Date().toISOString());
try {
sec2("[1] LEARNED POLICY (currently live)");
L.push("status: " + (S.cfg && S.cfg.status));
L.push("win multiplier (wm): " + (S.cfg && S.cfg.wm) + " \u2014 research value only; the memory blend is not applied to picks (calibration is)");
L.push("evidence k (evK): " + (S.cfg && S.cfg.evK) + " \u2014 how much data a market needs before the learner trusts it");
L.push("kernel (k): " + (S.cfg && S.cfg.k) + " \u2014 memory blend factor");
L.push("half-life (half): " + (S.cfg && S.cfg.half));
L.push("trap probability (trapP): " + (S.cfg && S.cfg.trapP) + " \u2014 would-veto trap rule");
} catch (_e1) { L.push("(policy section unavailable: " + _e1 + ")"); }
try {
sec2("[2] PER-LEAGUE SETTINGS");
L.push("The parameter tuner was removed (GFX-24): leagues are paused or reopened by the league trust learner, and the play minimum of a league and market moves only after 120 games of its own.");
} catch (_e2) {}
try {
sec2("[3] ENGINE SETTINGS TIMELINE (auto-detected config shifts)");
if (Array.isArray(S.eras) && S.eras.length) {
const er = S.eras[S.eras.length - 1];
L.push("Current era: " + er.id + " \u00b7 since " + new Date(er.at).toISOString());
(er.diffs || []).slice(0, 10).forEach(d => L.push("  diff: " + d));
} else L.push("(no eras recorded)");
if (Array.isArray(S.cfgChanges) && S.cfgChanges.length) {
S.cfgChanges.slice(0, 15).forEach(c => {
L.push("");
L.push("  change at " + new Date(c.at).toISOString() + ":");
(c.diffs || []).forEach(d => L.push("    " + d));
});
} else L.push("(no settings shifts recorded yet)");
} catch (_e4) { L.push("(timeline section unavailable: " + _e4 + ")"); }
try {
sec2("[4] THE FORMULA AND THE PAST SEASONS");
pastRows().forEach((x) => L.push("  " + x[0] + ": " + x[1]));
brainLines().forEach((x) => L.push("  " + x[0] + ": " + x[1]));
} catch (_e5) { L.push("(past seasons unavailable: " + _e5 + ")"); }
try {
sec2("[5] WATCHDOG FINDINGS & SUGGESTED ACTIONS");
if (!S.findings.length) L.push("(no open findings)");
S.findings.forEach(f => L.push("  [" + f.sev + "] " + f.title + (f.detail ? " \u2014 " + f.detail : "") + (f.fix ? "\n     SUGGESTED: " + f.fix : "")));
} catch (_e6) { L.push("(findings section unavailable: " + _e6 + ")"); }
try {
sec2("[6] HOW TO HARDCODE THIS INTO THE REAL CODE");
L.push("Give this entire report to a model/engineer. Pointers:");
L.push("  \u2022 Learned values in use are the play minimums per league and market and the league trust states; the formula stands in shared/ih-formula.js.");
L.push("  \u2022 A second text snapshot of raw values is available on the same page: the Hardcode pack card.");
} catch (_e7) { L.push("(hardcode section unavailable: " + _e7 + ")"); }
L.push("");
L.push("END OF REPORT \u2014 generated automatically by the learner.");
return L.join("\n");
}

  function hardcodePack() {
    const lines = [];
    lines.push("policy: " + JSON.stringify({ status: S.cfg.status, wm: S.cfg.wm, evK: S.cfg.evK, k: S.cfg.k, half: S.cfg.half, trapP: S.cfg.trapP, coldN: S.cfg.coldN }));
    pastRows().forEach((x) => lines.push(x[0].toLowerCase() + ": " + x[1]));
    lines.push("aliases learned: " + JSON.stringify(S.alias));
    lines.push("eras: " + JSON.stringify(S.eras.map((e) => ({ id: e.id, at: new Date(e.at).toISOString(), diffs: e.diffs.slice(0, 10) }))));
    lines.push("findings:"); S.findings.forEach((f) => lines.push(" - [" + f.sev + "] " + f.title + (f.fix ? "  FIX: " + f.fix : "")));
    return lines.join("\n");
  }

   
  let LIVE = null;

  function onCapture(batch) {
    const e = S.eras[S.eras.length - 1] || {}; let inj = null;
    try { const f = (g) => g && Array.isArray(g.notes) ? g.notes.slice(0, 12).map((x) => String(typeof x === "string" ? x : (x && (x.text || x.name || JSON.stringify(x))) || "").slice(0, 140)) : []; inj = { A: typeof g_injA !== "undefined" ? f(g_injA) : [], B: typeof g_injB !== "undefined" ? f(g_injB) : [] }; } catch (_e) {}
    return { v: 1, ver: VERSION, era: e.id || null, dna: e.sig ? String(e.sig).slice(0, 8) : null, cfgHash: S.lastCfgHash ? S.lastCfgHash.slice(0, 8) : null, policy: { status: S.cfg.status, wm: S.cfg.wm, trapP: S.cfg.trapP, coldN: S.cfg.coldN }, series: captureSeries(), injuryNotes: inj };
  }

   
  function noteError(msg, where) { try {
const k = cyrb53(JSON.stringify([ String(msg).slice(0, 120), String(where || "").slice(0, 140) ])); const o = S.errors[k] || (S.errors[k] = { n: 0, msg: String(msg).slice(0, 200), where: String(where || "").slice(0, 140), first: nowMs() }); o.n++; o.last = nowMs(); const ks = Object.keys(S.errors); if (ks.length > 40) {
const at = x => Number(S.errors[x] && S.errors[x].last) || 0;
ks.sort((a, b) => at(a) - at(b)).slice(0, ks.length - 40).forEach(x => delete S.errors[x]); } save(); } catch (_e) {} }
  window.addEventListener("error", (e) => { if (e && e.message && !/ResizeObserver|Script error\.?$/i.test(e.message)) noteError(e.message, (e.filename || "").split("/").pop() + ":" + (e.lineno || "?")); });
  window.addEventListener("unhandledrejection", (e) => { const r = e && e.reason; if (r && r.testStop) return; noteError("Unhandled promise: " + String(r && r.message || r), ""); });

   
  let jobBusy = false;
  function jobSig() { const e = S.eras[S.eras.length - 1]; return VERSION + "|" + Math.floor(settledAnyCount() / 100) + "|" + (e ? e.sig : "") + "|" + (loadFacts().key || ""); }
  async function runJob(force) {
    if (jobBusy || !alReady()) return; if (!window.ihHeavy.acquire("omega")) return; jobBusy = true;
    try {
      

      try { if (window.ihDurable && window.ihDurable.ready) await window.ihDurable.ready(); } catch (_durableReadyError) {}
      const sig = jobSig(); if (!force && S.lab.lastSig === sig && !(S.job && S.job.running)) return;
      S.job = { running: true, startedAt: nowMs(), phase: "prepare", i: 0, total: 0, sig }; saveNow(); refreshUi();
      storageGuard(true); S.unresolved = {}; loadFacts(true); const rows = labRows(); S.job.total = rows.length;
      const res = await runLab(rows, () => { refreshUi(true); });
      applyLabResult(res); S.job.phase = "audit"; watchdog(rows);
      S.lab.lastSig = sig; S.job = { running: false, completedAt: nowMs(), sig }; setTimeout(() => { catchUpSettle(false); }, 1500); await kvSet("memtab", null); log("Backtest complete over " + rows.length + " settled rows · policy " + S.cfg.status + " · " + S.findings.length + " finding(s)."); saveNow();
    } catch (e) { if (e && e.testStop) { S.job.running = true; saveNow(); return; } S.job = { running: false, error: String(e && e.message || e) }; log("Backtest error: " + S.job.error); noteError("OMEGA job: " + S.job.error, "omega"); saveNow(); }
    finally { jobBusy = false; window.ihHeavy.release("omega"); refreshUi(); }
  }
  let histLastCheckAt=0;
  function tick() {
    try {
      if (!alReady()) return;
      storageGuard(false); catchUpSettle(false);
      

      if (!histRecoveryBusy && nowMs()-histLastCheckAt>90000) { histLastCheckAt=nowMs(); recoverHistoricalLedger().then((state)=>{ if(state&&Number(state.pendingBeforeRun)>0){FB=null;loadFacts(true);S.lab.lastSig="";refreshUi(true);if(!jobBusy)runJob(true);} }).catch(()=>{}); }
      if (S.eras.length === 0) checkEra(); const e = S.eras[S.eras.length - 1]; const stale = !S.lab.lastRunAt || nowMs() - S.lab.lastRunAt > 6 * MS_H;
      if (!jobBusy && (S.job.running || S.lab.lastSig !== jobSig() || stale)) runJob(false);
    } catch (e) { noteError("OMEGA tick: " + String(e && e.message || e), "omega"); }
  }

   
   
  const CSS = `
/* IH-ENGINE-SECTION:CSS:CSS-009 START | RANGE=29106-29184| CODE_LINES=75 | SHARE=3.19% | NAME=omega-learning-dashboard-styles | CLASS=LEARNING-DASHBOARD-STYLES */

    .ihom{--ink:#eaf0f8;--muted:#99a8ba;--surface:#101824;--surface2:#151f2e;--stroke:#2a3749;--cyan:#55d6ff;--green:#4bdd9a;--amber:#ffc66d;--red:#ff6d7a;color:var(--ink);font:14px/1.5 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:grid;gap:12px;margin:0 0 12px;background:transparent;box-sizing:border-box;min-width:0}
    .ihom *{box-sizing:border-box;border-radius:0!important}
    .ihom .hero{position:relative;overflow:hidden;background:linear-gradient(135deg,#111a28,#172638 55%,#111723);color:var(--ink);border:1px solid #314256;border-top:2px solid var(--cyan);padding:16px 38px 16px 16px;box-shadow:none;min-width:0}
    .ihom h2{margin:0;font-size:22px;line-height:1.25;color:#f4f8ff;font-weight:900;letter-spacing:-.4px}
    .ihom .eyebrow{font-size:11px;letter-spacing:.14em;color:var(--cyan);text-transform:uppercase;font-weight:900;margin-bottom:5px}
    .ihom .hero>.muted{color:var(--muted);font-size:12px;overflow-wrap:anywhere}
    .ihom .hero p.muted{font-size:13px;line-height:1.55;color:#bdc9d8}
    .ihom .bar{height:8px;background:#080e16;border:1px solid #39485d;overflow:hidden;margin:9px 0}
    .ihom .bar i{display:block;height:100%;background:var(--cyan)}
    .ihom button{background:#1b2939;color:var(--ink);border:1px solid #39485d;padding:9px 12px;font:inherit;font-size:11px;font-weight:850;margin:4px 6px 0 0;cursor:pointer;box-shadow:none;touch-action:manipulation}
    .ihom button:hover{border-color:var(--cyan)}
    .ihom button:first-of-type{background:var(--cyan);color:#07121e;border-color:var(--cyan)}
    .ihom button.alt{background:#1b2939;color:var(--ink);border-color:#39485d}
    .ihom button.alt:hover{border-color:var(--cyan)}
    .ihom button:focus-visible,.ihom summary:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
    .ihom .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .ihom .k{position:relative;min-width:0;background:linear-gradient(150deg,var(--surface2),var(--surface));color:var(--ink);border:1px solid var(--stroke);border-top:2px solid #314256;padding:12px;box-shadow:none;overflow-wrap:anywhere}
    .ihom .k:nth-child(1),.ihom .k:nth-child(3){border-top-color:var(--cyan)}
    .ihom .k:nth-child(2){border-top-color:var(--green)}
    .ihom .k:nth-child(4){border-top-color:var(--amber)}
    .ihom .k .k-label{display:block;padding-right:24px;color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.08em;line-height:1.4;font-weight:850}
    .ihom .k b{display:block;margin-top:4px;color:var(--ink);font-size:22px;line-height:1.25;overflow-wrap:anywhere}
    .ihom .k:nth-child(1) b,.ihom .k:nth-child(3) b{color:var(--cyan)}
    .ihom .k:nth-child(2) b{color:var(--green)}
    .ihom .k:nth-child(4) b{color:var(--amber)}
    .ihom .k .tag{display:inline-block;margin-top:1px}
    .ihom .sec{position:relative;min-width:0;background:var(--surface);color:var(--ink);border:1px solid var(--stroke);border-top:2px solid #314256;padding:0;box-shadow:none;overflow:hidden}
    .ihom details.sec[open]{border-top-color:var(--cyan)}
    .ihom .sec-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;cursor:pointer;list-style:none;padding:12px 40px 12px 12px;background:#131d2a;color:var(--ink);font-weight:850}
    .ihom .sec-summary::-webkit-details-marker{display:none}
    .ihom .sec-summary::marker{content:""}
    .ihom .sec-summary .sec-title{font-size:15px;line-height:1.35;overflow-wrap:anywhere}
    .ihom .sec-summary .sec-chevron{flex:0 0 auto;color:var(--cyan);font-size:14px;font-weight:900;line-height:1}
    .ihom details.sec:not([open]) .sec-chevron{transform:rotate(-90deg)}
    .ihom .sec-body{padding:5px 12px 12px;min-width:0;background:var(--surface)}
    .ihom .row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:8px 0;border-top:1px solid #243143;font-size:12px;color:#d9e3ef;overflow-wrap:anywhere;min-width:0}
    .ihom .row>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}
    .ihom .row>span:last-child{text-align:right;max-width:58%;min-width:0;overflow-wrap:anywhere}
    .ihom .muted{color:var(--muted);font-size:12px}
    .ihom .watchdog-row>span:first-child{padding-right:4px}
    .ihom .watchdog-row strong{color:#f0f6ff;font-size:12px}
    .ihom .watchdog-fix{margin-top:5px;color:#a8e8fb;font-size:11px;line-height:1.45;overflow-wrap:anywhere}
    .ihom .watchdog-fix b{color:var(--cyan)}
    .ihom .tag{display:inline-block;background:#192536;color:#d9e3ef;border:1px solid #39485d;padding:2px 6px;font-size:10px;font-weight:900;white-space:nowrap;align-self:flex-start}
    .ihom .tag.ARMED,.ihom .tag.PROVEN{background:#123e48;color:#8feaff;border-color:#28758a}
    .ihom .tag.PROMISING{background:#3a3020;color:#ffd38f;border-color:#66502d}
    .ihom .tag.OFF,.ihom .tag.KEEP,.ihom .tag.GATHERING,.ihom .tag.INFO,.ihom .tag.LOW{background:#192536;color:#b7c6d8;border-color:#39485d}
    .ihom .tag.HIGH{background:#351c25;color:#ffabb1;border-color:#7a3541}
    .ihom .tag.MED{background:#3a3020;color:#ffd38f;border-color:#66502d}
    .ihom .ihom-info-btn{position:absolute;z-index:2;top:6px;right:6px;display:flex;align-items:center;justify-content:center;width:18px;height:18px;min-width:18px;padding:0;margin:0;background:#151f2e;color:var(--cyan);border:1px solid #39485d;font-size:10px;line-height:1;box-shadow:none}
    .ihom .ihom-info-btn:hover{background:#1b2939;border-color:var(--cyan)}
    .ihom details.ihom-details{position:relative;min-width:0;background:var(--surface);border:1px solid var(--stroke);border-top:2px solid #314256;padding:10px 12px 12px;color:var(--ink);overflow:hidden}
    .ihom details.ihom-details[open]{border-top-color:var(--cyan)}
    .ihom details.ihom-details summary{cursor:pointer;color:var(--ink);font-weight:850;padding:6px 28px 6px 0;list-style:none}
    .ihom details.ihom-details summary::-webkit-details-marker{display:none}
    .ihom details.ihom-details pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px;color:#b7f0ff;background:#080e16;border:1px solid #34445a;padding:8px}
    .ihom .ihom-info-overlay{display:none;position:fixed;inset:0;z-index:20000;align-items:center;justify-content:center;padding:12px;background:rgba(3,8,15,.82);box-sizing:border-box}
    .ihom .ihom-info-overlay.open{display:flex}
    .ihom .ihom-info-card{position:relative;width:min(620px,100%);max-height:min(82dvh,760px);display:flex;flex-direction:column;overflow:hidden;background:#101824;color:var(--ink);border:1px solid #314256;border-top:2px solid var(--cyan);box-shadow:0 12px 36px rgba(0,0,0,.42)}
    .ihom .ihom-info-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px 14px 10px;border-bottom:1px solid var(--stroke);flex-shrink:0;background:#131d2a}
    .ihom .ihom-info-head h3{font-size:17px;line-height:1.3;margin:0;color:#f4f8ff;padding-right:4px}
    .ihom .ihom-info-close{flex:0 0 auto;margin:0;padding:6px 9px;background:#1b2939;color:var(--ink);border:1px solid #39485d;font-size:12px}
    .ihom .ihom-info-body{padding:12px 16px 16px;overflow:auto;overscroll-behavior:contain;font-size:13px;line-height:1.55;color:#d9e3ef}
    .ihom .ihom-info-body p{margin:0 0 10px}
    .ihom .ihom-info-body ul{padding-left:20px;margin:5px 0 12px}
    .ihom .ihom-info-body li{margin:0 0 6px}
    .ihom .ihom-info-body strong{color:#f4f8ff}
    .ihom .ihom-info-note{padding:9px 10px;margin-top:10px;background:#152635;border-left:3px solid var(--cyan);color:#cfe8f3}
    @media(max-width:420px){.ihom .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ihom .hero{padding:14px 34px 14px 12px}.ihom h2{font-size:20px}.ihom .k{padding:10px}.ihom .sec-summary{padding:11px 36px 11px 10px}.ihom .sec-summary .sec-title{font-size:14px}.ihom .sec-body{padding:4px 10px 10px}.ihom .row{gap:7px}.ihom .row>span:last-child{max-width:54%}.ihom .ihom-info-overlay{padding:10px}.ihom .ihom-info-card{max-height:86dvh}}
    #trackerAnalyticsPanel .ihom-info-auto{position:absolute!important;z-index:6;top:6px;right:6px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;min-width:20px;padding:0;margin:0;background:#151f2e;color:#55d6ff;border:1px solid #39485d;font:10px/1 system-ui,-apple-system,sans-serif;box-shadow:none;border-radius:0!important;cursor:pointer}
    #trackerAnalyticsPanel .ihal-card,#trackerAnalyticsPanel .ihal-stat,#trackerAnalyticsPanel .ihal-hero,#trackerAnalyticsPanel .ihal-notice,#trackerAnalyticsPanel .ihbr .hero,#trackerAnalyticsPanel .ihbr .k,#trackerAnalyticsPanel .ihbr .sec{position:relative}
    #trackerAnalyticsPanel .ihal-card-head{padding-right:42px!important}
    #trackerAnalyticsPanel .ihal-stat{padding-right:38px!important}
    #trackerAnalyticsPanel .ihal-notice{padding-right:36px!important}
    #trackerAnalyticsPanel .ihbr .sec>h3{padding-right:34px}
  
/* IH-ENGINE-SECTION:CSS:CSS-009 END */
`;
  const sectionOpen = Object.create(null);  
const pc = v => ihStrictFinite(v) ? (v * 100).toFixed(1) + "%" : "NaN";;
