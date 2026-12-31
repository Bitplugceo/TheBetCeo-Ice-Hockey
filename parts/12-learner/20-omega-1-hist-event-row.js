/* PART of index.html. Inside installIHOmega, piece 1 of 12. */









(function installIHOmega() {
  "use strict";
  if (window.ihOmega) return;
  const VERSION = "OMEGA-1.2-LEDGER-FACTS";
  const LS_KEY = "IH_OMEGA_STATE_V1", KV_DB = "IH_OMEGA_DB_V1", KV_STORE = "kv";
  const MIN_WIN = window.IH_MIN_WIN_RATE, MS_H = 3600e3;
  const SUP = new Set(["ft", "p1", "team_a", "team_b"]);

   
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fin = v => ihStrictFinite(v);
const num = v => fin(v) ? Number(v) : null;
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  function erf(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
  const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
  function lgamma(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (let j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function betacf(x, a, b) { const MAXIT = 200, EPS = 3e-9, FPMIN = 1e-30; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d; for (let m = 1; m <= MAXIT; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break; } return h; }
  function betaCdf(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(x, a, b) / a : 1 - bt * betacf(1 - x, b, a) / b; }
  function cyrb53(str, seed) { let h1 = 0xdeadbeef ^ (seed || 0), h2 = 0x41c6ce57 ^ (seed || 0); for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
function ihOmegaLookAlpha(store, scope) {
const had = Number(store[scope]), k = (Number.isFinite(had) && had > 0 ? Math.floor(had) : 0) + 1;
store[scope] = k;
return .05 * 6 / (Math.PI * Math.PI * k * k); /* all looks together: 0.05 */
}
function bootCI(diffs, nBoot, alpha) { if (!diffs.length) return { mean: 0, low: 0, high: 0, n: 0 }; const m = mean(diffs); let seed = 987654 + diffs.length * 17; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; const a = Number(alpha) > 0 && Number(alpha) < 1 ? Number(alpha) : .05;
const B = nBoot || 600, out = [];
for (let j = 0; j < B; j++) {
let s = 0;
for (let k = 0; k < diffs.length; k++) s += diffs[Math.floor(rnd() * diffs.length)]; out.push(s / diffs.length); } out.sort((a, b) => a - b); return { mean: m, low: out[Math.min(B - 1, Math.floor(B * a / 2))],
high: out[Math.min(B - 1, Math.floor(B * (1 - a / 2)))],
n: diffs.length
};
}
function wilson(w, n, z) { if (!n) return [0, 1]; const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - s) / d, (c + s) / d]; }
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const sleep0 = () => new Promise((r) => setTimeout(r, 0));
  const nowMs = () => Date.now();
  function norm(v) { try { const b = window.__ihALBridge; if (b && b.norm) return b.norm(v); } catch (_e) {} return String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " "); }
  function gradeSide(side, line, actual) { if (!fin(line) || !fin(actual)) return null; const L = Number(line), A = Number(actual); if (Math.abs(A - L) < 1e-9) return "PUSH"; const over = A > L; return ((side === "OVER") === over) ? "WIN" : "LOSS"; }
  const scoreFor = (res) => ihLineScore(res) || 0;

   
  const defaults = () => ({
    v: 1, level: 3, firstBootAt: nowMs(),
    eras: [], lastCfgHash: "", cfgChanges: [],
    cfg: { status: "OFF", wm: 0, evK: 6, k: 8, half: 10, trapP: 0, coldN: 0, provenAt: null, holdout: null, train: null, ablation: null, note: "No proven edge yet — gathering evidence." },
    lab: { last: null, lastRunAt: null, lastSig: "", history: [] },
    job: { running: false }, findings: [], log: [], errors: {}, tunerAuto: { count: 0, lastSettled: 0, last: null },
    changepoints: {}, alias: {}, unresolved: {}, repairs: 0, forward: null, settle: { at: 0, tries: {}, settled: 0 }, calibFit: null, storageFreed: 0
  });
  let S = (function () { try { const o = JSON.parse(localStorage.getItem(LS_KEY) || "null"); if (o && o.v === 1) { const d = defaults(); const m = Object.assign(d, o); m.cfg = Object.assign(d.cfg, o.cfg || {}); delete m.core; delete m.probation; m.lab = Object.assign(d.lab, o.lab || {}); m.tunerAuto = Object.assign(d.tunerAuto, o.tunerAuto || {}); m.settle = Object.assign(d.settle, o.settle || {}); if (!m.settle.tries) m.settle.tries = {};
[ [ m, "log" ], [ m, "findings" ], [ m, "cfgChanges" ], [ m, "eras" ], [ m.core, "history" ], [ m.lab, "history" ] ].forEach(t => { if (!Array.isArray(t[0][t[1]])) t[0][t[1]] = []; });
return m; } } catch (_e) {} return defaults(); })();
  S.cfg.coldN = 0;  
  let saveTimer = null;
  function save() { if (saveTimer) return; saveTimer = setTimeout(() => { saveTimer = null; saveNow(); }, 400); }
  function saveNow() { try { S.log = S.log.slice(0, 40); S.findings = S.findings.slice(0, 60); S.cfgChanges = S.cfgChanges.slice(0, 40); localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (_e) { try { S.log = S.log.slice(0, 5); S.eras = S.eras.slice(-4); localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (_e2) {} } }
  function log(t) { S.log.unshift(new Date().toLocaleString() + " · " + t); S.log.length = Math.min(S.log.length, 40); save(); }

   
  let kvDb = null, kvReady = null;
  function kvOpen() { if (kvReady) return kvReady; kvReady = Promise.resolve(window.__ihNamespaceMigration).then(() => new Promise((res) => { try { if (typeof indexedDB === "undefined") return res(null); const rq = indexedDB.open(KV_DB, 1); rq.onupgradeneeded = () => { try { rq.result.createObjectStore(KV_STORE); } catch (_e) {} }; rq.onsuccess = () => { kvDb = rq.result; kvDb.onclose = () => { kvDb = null; kvReady = null; }; res(kvDb); }; rq.onerror = () => res(null); rq.onblocked = () => res(null); } catch (_e) { res(null); } })); return kvReady; }
  function kvWrite(db, key, val) { return new Promise((res) => { try { const tx = db.transaction([KV_STORE], "readwrite"); tx.objectStore(KV_STORE).put(val, key); tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => res(false); } catch (_e) { res(false); } }); }
  /* a value the big storage refused is the newest one: it is kept under its own name and read first */
  async function kvSet(key, val) { const db = await kvOpen(); if (val == null) { try { localStorage.removeItem("IH_LEARNER_KV2_" + key); localStorage.removeItem("IH_LEARNER_KV_" + key); } catch (_e) {} if (!db || await kvWrite(db, key, null)) return true; try { localStorage.setItem("IH_LEARNER_KV2_" + key, JSON.stringify({ __gone: 1 })); return true; } catch (_e) { return false; } } if (db && await kvWrite(db, key, val)) { try { localStorage.removeItem("IH_LEARNER_KV2_" + key); } catch (_e) {} return true; } try { localStorage.setItem((db ? "IH_LEARNER_KV2_" : "IH_LEARNER_KV_") + key, JSON.stringify(val)); return true; } catch (_e) { return false; } }
  async function kvGet(key) { const db = await kvOpen(); try { const late = JSON.parse(localStorage.getItem("IH_LEARNER_KV2_" + key) || "null"); if (late != null && late.__gone === 1) { if (db && await kvWrite(db, key, null)) localStorage.removeItem("IH_LEARNER_KV2_" + key); return null; } if (late != null) { if (db && await kvWrite(db, key, late)) localStorage.removeItem("IH_LEARNER_KV2_" + key); return late; } } catch (_e) {} if (!db) { try { return JSON.parse(localStorage.getItem("IH_LEARNER_KV_" + key) || "null"); } catch (_e) { return null; } } return new Promise((res) => { try { const rq = db.transaction([KV_STORE], "readonly").objectStore(KV_STORE).get(key); rq.onsuccess = () => res(rq.result == null ? null : rq.result); rq.onerror = () => res(null); } catch (_e) { res(null); } }); }

  

  const HIST_RECOVERY_KEY = "verifiedHistoricalRecoveryV3";
  const HIST_RECOVERY_CHUNK = 40;
  let histRecoveryBusy = false, histRecoveryPromise = null;
  const histValidScore = v => ihStrictFinite(v) && Number(v) >= 0 && Number(v) <= 200 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
  const histValidTotal = v => ihStrictFinite(v) && Number(v) >= 0 && Number(v) <= 400 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
   
  const histValidMargin = v => ihStrictFinite(v) && Math.abs(Number(v)) <= 200 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
  const histNorm = (v) => norm(v).replace(/\s+/g, " ").trim();
  function histBatchId(b) {
    return String(b && b.id || ("legacy:" + cyrb53(JSON.stringify([b && b.eventId, b && b.eventDateMs, b && b.capturedAtMs, b && b.eventKey, b && b.teamAName, b && b.teamBName]))));
  }
  function histBatchKey(b) {
    
