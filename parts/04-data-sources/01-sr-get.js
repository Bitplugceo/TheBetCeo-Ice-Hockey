/* PART of index.html. */


/* LOCKED INPUT hockeyPeriodGoals: owner order, do not change. */
function hockeyPeriodGoals(scoreObj) {
  const num = function (v) { if (v === null || v === undefined || v === "") return NaN; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : NaN; };
  const o = scoreObj && typeof scoreObj === "object" ? scoreObj : {};
  const p = [num(o.period1), num(o.period2), num(o.period3)];
  const ot = num(o.overtime);
  const so = num(o.penalties);
  const periodsComplete = p.every(Number.isFinite);
  let regulation = periodsComplete ? p[0] + p[1] + p[2] : num(o.normaltime);
  return { p: p, ot: ot, shootout: so, periodsComplete: periodsComplete, regulation: regulation };
}
/* END LOCKED INPUT */

const SR_GISMO_BASE = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
const SR_HOCKEY_SPORT_ID = 4;
const _srCache = new Map();
const _srInflight = new Map();
const SR_CACHE_MAX = 250;
function srGismoErrorMessage(status, body, fallback) {
  const raw = String(body || "").trim();
  if (raw.charAt(0) === "<" || /<!doctype html|<html/i.test(raw.slice(0, 300))) return "Sportradar returned an HTML challenge/page instead of JSON (HTTP " + status + ").";
  if (status === 429) return "Sportradar rate-limited the request (HTTP 429). Retry after a short pause.";
  if (status >= 500) return "Sportradar server error (HTTP " + status + ").";
  return fallback || ("Sportradar HTTP " + status);
}
/* LOCKED INPUT srGet: owner order, do not change. */
async function srGet(path, maxAgeMs, timeoutMs) {
  path = String(path || "").replace(/^\/+/, "");
  if (!path || /(?:^|\/)undefined(?:\/|$)|(?:^|\/)null(?:\/|$)/i.test(path) || /[?#\s]/.test(path)) throw new Error("Sportradar request blocked: invalid endpoint path.");
  const ttl = Number.isFinite(Number(maxAgeMs)) ? Math.max(0, Number(maxAgeMs)) : 120000;
  const hit = _srCache.get(path);
  if (ttl > 0 && hit && Date.now() - hit.at < ttl) return hit.data;
  /* a running request is shared only within the same action: stopping one action never stops the other */
  const running = _srInflight.get(path), action = window.__abortSignal || null;
  if (running && running.action === action) return running.request;
  const request = (async function () {
    let lastError = null;
    const maxAttempts = 3;
    const operationSignal = action;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (operationSignal && operationSignal.aborted) {
        const canceled = new Error("Sportradar request cancelled because the selected match or fetch operation changed.");
        canceled.name = "AbortError";
        throw canceled;
      }
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeout = Number(timeoutMs) > 0 ? Number(timeoutMs) : 15000;
      let timedOut = false, externallyAborted = false;
      const timer = ctrl ? setTimeout(function () { timedOut = true; ctrl.abort(); }, timeout) : null;
      let outerAbort = null;
      try {
        if (operationSignal && ctrl) {
          outerAbort = function () { externallyAborted = true; ctrl.abort(); };
          operationSignal.addEventListener("abort", outerAbort, { once: true });
        }
        const response = await fetch(SR_GISMO_BASE + path, {
          signal: ctrl ? ctrl.signal : undefined,
          cache: "no-store",
          headers: { Accept: "application/json" },
          credentials: "omit"
        });
        const body = await response.text();
        if (!response.ok) {
          const e = new Error(srGismoErrorMessage(response.status, body));
          e.status = response.status;
          const retryAfter = Number(response.headers && response.headers.get ? response.headers.get("Retry-After") : NaN);
          if (Number.isFinite(retryAfter) && retryAfter > 0) e.retryAfterMs = Math.min(10000, retryAfter * 1000);
          throw e;
        }
        let payload;
        try { payload = JSON.parse(body); }
        catch (_parseError) { throw new Error(srGismoErrorMessage(response.status, body, "Sportradar returned invalid JSON.")); }
        const doc = payload && Array.isArray(payload.doc) ? payload.doc[0] : null;
        if (!doc || doc.event === "exception") {
          const providerMessage = doc && doc.data && (doc.data.message || doc.data.error);
          throw new Error("Sportradar response did not contain usable Gismo data" + (providerMessage ? ": " + String(providerMessage) : "."));
        }
        const data = doc.data;
        if (data == null) throw new Error("Sportradar returned an empty data payload for " + path + ".");
        if (ttl > 0) {
          _srCache.set(path, { at: Date.now(), data: data });
          if (_srCache.size > SR_CACHE_MAX) {
            const oldest = Array.from(_srCache.entries()).sort(function (a, b) { return a[1].at - b[1].at; });
            for (let i = 0; i < Math.max(1, _srCache.size - SR_CACHE_MAX); i++) _srCache.delete(oldest[i][0]);
          }
        }
        try {
          window.__ihSportradarRequestState = window.__ihSportradarRequestState || {};
          window.__ihSportradarRequestState[path] = { ok: true, at: Date.now(), attempt: attempt + 1, cached: false };
        } catch (_diagError) {}
        return data;
      } catch (err) {
        if (externallyAborted || (operationSignal && operationSignal.aborted)) {
          const canceled = new Error("Sportradar request cancelled because the selected match or fetch operation changed.");
          canceled.name = "AbortError";
          throw canceled;
        }
        if (timedOut || (err && err.name === "AbortError")) {
