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
(er.diffs || []).slice(0, 5).forEach(d => L.push("  diff: " + d));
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

   
