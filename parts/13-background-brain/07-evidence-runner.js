/* PART of index.html. */
(function ihEvidenceRunnerInstall() {
"use strict";
if (window.__ihEvidenceRunnerInstalled) return;
window.__ihEvidenceRunnerInstalled = true;
var KEY = "IH_EVIDENCE_REPORT_V1";
var EVERY_MS = 30 * 60 * 1000;
var state = { running: false, lastError: null, local: null, server: null, serverCheckedAt: 0 };
function esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
}
function pct(v) { return v == null || !isFinite(v) ? "NaN" : (v * 100).toFixed(1) + "%"; }
function whole(r) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return null;
  var obj = function (v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }, list = function (v) { return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === "object" && !Array.isArray(x); }) : []; };
  r.coverage = obj(r.coverage); r.coverage.totals = obj(r.coverage.totals); r.coverage.scopes = list(r.coverage.scopes);
  ["experiments", "teamMarketMemory", "noPlay", "hardGates"].forEach(function (k) { r[k] = list(r[k]); });
  r.calibration = obj(r.calibration); r.calibration.grades = list(r.calibration.grades); r.calibration.bins = list(r.calibration.bins);
  return r;
}
function trim(r) {
  if (!r) return r;
  var o = whole(JSON.parse(JSON.stringify(r)));
  if (!o) return null;
  o.teamMarketMemory = o.teamMarketMemory.slice(0, 30);
  o.experiments.forEach(function (e) { delete e.trainCurve; });
  return o;
}
try { state.local = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_e) { state.local = null; }
function batches() {
  try {
    var st = typeof window.ihALGetState === "function" ? window.ihALGetState() : null;
    return st && Array.isArray(st.batches) ? st.batches : [];
  } catch (_e) { return []; }
}
function engineSource() {
  var el = document.getElementById("ih-evidence-engine-v1");
  return el ? el.textContent : "";
}
function runInWorker(payload) {
  return new Promise(function (resolve, reject) {
    var src = engineSource();
    if (!src || typeof Worker === "undefined" || typeof Blob === "undefined" || !window.URL || !URL.createObjectURL) { reject(new Error("no_worker")); return; }
    var code = src + "\nself.onmessage=function(e){try{self.postMessage({ok:true,report:self.IHEvidence.runAll(e.data.batches,{formula:e.data.formula,nowMs:e.data.nowMs,promotions:e.data.promotions||null,advancePromotions:false})});}catch(err){self.postMessage({ok:false,error:String(err&&err.message||err)});}};";
    var url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    var w;
    try { w = new Worker(url); } catch (e) { URL.revokeObjectURL(url); reject(e); return; }
    var timer = setTimeout(function () { try { w.terminate(); } catch (_e) {} URL.revokeObjectURL(url); reject(new Error("evidence_worker_timeout")); }, 120000);
    w.onmessage = function (e) {
      clearTimeout(timer);
      try { w.terminate(); } catch (_e) {}
      URL.revokeObjectURL(url);
      if (e.data && e.data.ok) resolve(e.data.report); else reject(new Error(e.data && e.data.error || "evidence_worker_failed"));
    };
    w.onerror = function (e) { clearTimeout(timer); try { w.terminate(); } catch (_e) {} URL.revokeObjectURL(url); reject(new Error(e && e.message || "evidence_worker_error")); };
    w.postMessage(payload);
  });
}
async function run(force) {
  if (state.running || !window.IHEvidence) return null;
  if (!force) {
    try { if (typeof window.ihBgOk === "function" && !window.ihBgOk()) return null; } catch (_e) {}
    if (document.visibilityState === "hidden") return null;
  }
  state.running = true;
  state.lastError = null;
  render();
  try {
    var raw = batches();
    var slim = raw.map(window.IHEvidence.slimBatch).filter(Boolean);
    var payload = { batches: slim, formula: IHFormula.ID, nowMs: Date.now(), promotions: window.ihEvPromotions && window.ihEvPromotions.state && window.ihEvPromotions.state.registry || null };
    var report;
    try { report = await runInWorker(payload); }
    catch (_w) { report = window.IHEvidence.runAll(payload.batches, { formula: payload.formula, nowMs: payload.nowMs, promotions: payload.promotions || null, advancePromotions: false }); }
    report.source = { runner: "device", batchesUsed: slim.length };
    state.local = trim(report);
    try { localStorage.setItem(KEY, JSON.stringify(state.local)); } catch (_q) {}
    return state.local;
  } catch (e) {
    state.lastError = String(e && e.message || e);
    return null;
  } finally {
    state.running = false;
    render();
  }
}
async function pullServer(force) {
  if (!force && Date.now() - state.serverCheckedAt < 10 * 60 * 1000) return state.server;
  state.serverCheckedAt = Date.now();
  try {
    var base = typeof IH_WORKER_BASE_URL === "string" ? IH_WORKER_BASE_URL.replace(/\/+$/, "") : "";
    var user = "";
    try { user = typeof getTrackerUserKey === "function" ? String(getTrackerUserKey() || "") : ""; } catch (_e) { user = ""; }
    if (!base || !/^[a-zA-Z0-9_-]{8,120}$/.test(user)) return state.server;
    var res = await fetch(base + "/evidence/v1/report", { signal: AbortSignal.timeout(15000), headers: { "X-Engine-User": user, Accept: "application/json" }, cache: "no-store" });
    var body = await res.json().catch(function () { return null; });
    if (res.ok && body && body.ok && body.report) state.server = trim(body.report);
  } catch (_e) {}
  render();
  return state.server;
}
