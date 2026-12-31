/* PART of index.html. */
 

var IH_TK3_BASE = TRACKER_API_URL + "/v3";

 
 
var IH_TK3_BUNDLE_BYTES = 256 * 1024;       
 
var IH_TK3_SNAP_BUNDLE_BYTES = 400 * 1024;
 
var IH_TK3_DELTA_BYTES = 60 * 1024;         
 
var IH_TK3_DELTA_CHUNK_BYTES = 256 * 1024;  
 
var IH_TK3_DELTA_MAX_PICKS = 30;
 
var IH_TK3_DELTA_MAX_DAYS = 2;

 
 
var IH_TK3_IDS_PER_GET = 40;

 
 
var g_ihTk3Mode = null;           
 
var g_ihTk3Manifest = null;
 
var g_ihTk3Cache = null;          
 
var g_ihTk3ServerTomb = new Set();
 
var g_ihTk3HashMemo = new Map();  
 
var g_ihTk3SnapLoading = null;

 
 
var g_ihTk3Stats = { manifestFetches: 0, fullDownloads: 0, chunkRequests: 0, chunkIdsFetched: 0, deltaPosts: 0, picksPosted: 0,
  snapRequests: 0, snapsAttached: 0, cacheLoaded: false, cacheCorrupt: false, seededFromCache: false, lastError: null };

 
 
try { window.__ihTk3Stats = g_ihTk3Stats; } catch (_e) {}
var g_ihPersist = { local: { ok: null, at: 0, picks: 0, err: "" }, pull: { ok: null, at: 0, err: "" }, push: { ok: null, at: 0, err: "" } };
function ihPersistMark(kind, ok, err, extra) { try { g_ihPersist[kind] = Object.assign({ ok: !!ok, at: Date.now(), err: ok ? "" : String(err || "").slice(0, 80) }, extra || {}); } catch (_e) {} }
try { window.__ihPersist = g_ihPersist; } catch (_e) {}
function ihPersistSectionHtml() {
  try {
    const P = g_ihPersist, t = (ms) => (ms ? safeText(ihFmt12DateTime(ms)) : "never");
    const st = (o) => (o.ok === null ? "NaN" : o.ok ? "OK" : "FAIL");
    const sub = (o) => t(o.at) + (o.ok === false && o.err ? " · " + safeText(o.err) : "");
    const mem = (AppState.tracker.state.activePicks || []).length + (AppState.tracker.state.archivedPicks || []).length;
    const atRisk = P.local.ok === false || P.push.ok === false || !!g_ihTrackerSyncError;
    const ms = (n, v, s2) => `<div class="tracker-mini-stat"><div class="name">${n}</div><div class="value">${v}</div><div class="sub">${s2}</div></div>`;
    return `<div class="tracker-analytics-section"><div class="tracker-analytics-section-head"><div class="tracker-analytics-section-title">Tracker Persistence</div><div class="tracker-analytics-section-meta">${atRisk ? "AT RISK" : "SAVED"}</div></div><div class="tracker-analytics-section-body"><div class="tracker-mini-stat-grid">` +
      ms("Local save", st(P.local), P.local.ok === false ? safeText(P.local.err || "failed") : "last " + t(P.local.at)) +
      ms("Stored = memory", P.local.ok === null ? "NaN" : P.local.ok && P.local.picks === mem ? "YES" : P.local.ok ? "CHANGED" : "NO", P.local.ok ? P.local.picks + " picks, read back after saving" + (P.local.picks !== mem ? " · " + mem + " in memory now" : "") : P.local.ok === null ? "not checked yet" : "the picks on this screen are not in the phone's storage") +
      ms("Worker pull", st(P.pull), sub(P.pull)) +
      ms("Worker push", st(P.push), sub(P.push)) +
      `</div></div></div>`;
  } catch (_e) { return ""; }
}
 
function ihTk3Day(p) {
  const s = String((p && (p.createdAt || p.eventDate)) || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const t = Date.parse(s);
  return ihStrictFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00";
}
 
function ihTk3IsSettled(p) { const st = String((p && p.resultStatus) || "").toLowerCase(); return st !== "" && st !== "pending"; }
 
function ihTk3Key(p) { return p ? String(p.pickId || p.signature || "") : ""; }
 
function ihTk3CacheKey(kind) { return "ih_tk3:" + getTrackerUserKey() + ":" + kind; }
 
function ihTk3Stable(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
  if (Array.isArray(v)) return "[" + v.map(ihTk3Stable).join(",") + "]";
  const ks = Object.keys(v).filter((k) => v[k] !== undefined).sort();
  return "{" + ks.map((k) => JSON.stringify(k) + ":" + ihTk3Stable(v[k])).join(",") + "}";
}
 
function ihTk3HashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ":" + s.length; }
 
 
