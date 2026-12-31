/* PART of new-worker.js. */
var SB_SHARED_BASE = "https://www.sportybet.com/api/ng/";
/* LOCKED INPUT sbSharedGateFetch: owner order, do not change. */
async function sbSharedGateFetch(env, upstream, kind, maxWaitMs, init) {
  const t0 = Date.now();
  const fail = function (msg) { return { res: null, text: "", contentType: null, status: 0, retries: 0, error: "gate_unavailable: " + msg, timedOut: false, gate: "unavailable", gateStatus: "unavailable", gateError: msg, gateWaitMs: Date.now() - t0, source: "worker_gate", upstreamAttempts: 0, upstreamAttemptDetails: [] }; };
  if (!env || !env.SB_SHARED_GATE || typeof env.SB_SHARED_GATE.idFromName !== "function") return fail("shared SportyBet gate binding missing");
  const u = String(upstream || "");
  if (u.indexOf(SB_SHARED_BASE) !== 0) return fail("not a SportyBet address");
  const path = u.slice(SB_SHARED_BASE.length).replace(/([?&])_t=[^&]*&?/, "$1").replace(/[?&]$/, "");
  const method = (init && init.method) || "GET";
  const req = { path: path, method: method, body: (init && init.body) || undefined, kind: kind === "book" ? "book" : "read", owner: "ih", reuseMs: 0, maxWaitMs: Math.max(1000, Number(maxWaitMs) || SB_USER_MAX_WAIT_MS) };
  let meta, text = "";
  try {
    const stub = env.SB_SHARED_GATE.get(env.SB_SHARED_GATE.idFromName("tabletennis-" + SB_SHARED_PLACE), { locationHint: SB_SHARED_PLACE });
    /* the gate waits at most maxWaitMs and gives SportyBet at most 20 seconds more; one that is still silent 5 seconds later hangs */
    let timer = 0;
    try {
      await Promise.race([(async function () {
        const r = await stub.fetch("https://gate/run", { method: "POST", body: JSON.stringify(req) }), said = r.headers.get("X-Gate"), body = await r.text();
        try { meta = JSON.parse(said || "{}"); } catch (_e) { meta = null; }
        text = body;
      })(), new Promise(function (_ok, no) { timer = setTimeout(function () { no(new Error("gate_timeout")); }, req.maxWaitMs + 25000); })]);
    } finally { clearTimeout(timer); }
  } catch (e) { return fail(String(e && e.message || e)); }
  if (!meta || !meta.gate) return fail("gate reply unreadable");
  const t1 = Date.now();
  if (meta.gate === "busy" || meta.gate === "paused" || meta.gate === "cap") {
    const gate = meta.gate === "busy" ? "busy" : "cooldown";
    const retryAfterSec = Math.max(1, Math.ceil(((Number(meta.retryAt) || (t1 + 60000)) - t1) / 1000));
    return {
      res: { ok: false, status: 429, headers: { get: function (n) { return String(n).toLowerCase() === "retry-after" ? String(retryAfterSec) : null; } } },
      text: JSON.stringify({ error: "rate_limited", reason: gate, detail: meta.reason || null, source: "shared_gate_" + meta.gate }),
      contentType: "application/json", status: 429, retries: 0, error: null, timedOut: false,
      gate: gate, gateStatus: gate, gateReason: meta.reason || null, source: "shared_gate_" + meta.gate, gateWaitMs: t1 - t0, gateError: null,
      upstreamRequestStartEpochMs: null, upstreamResponseEndEpochMs: null, upstreamDurationMs: null, upstreamAttempts: 0, upstreamAttemptDetails: [], retryAfterSec: retryAfterSec
    };
  }
  if (meta.gate === "error") return { res: null, text: "", contentType: null, status: 0, retries: 0, error: meta.error || "sportybet_fetch_failed", timedOut: /abort|timeout/i.test(String(meta.error || "")), gate: "granted", gateStatus: "released", source: "sportybet", gateWaitMs: t1 - t0, upstreamAttempts: 1, upstreamAttemptDetails: [] };
  const status = Number(meta.status) || 0;
  const cls = sbClassifyUpstream(status, text);
  return {
    res: { ok: status >= 200 && status < 300, status: status, headers: { get: function () { return null; } } },
    text: text, contentType: "application/json", status: status, retries: 0, error: null, timedOut: false,
    gate: "granted", gateStatus: "released", gateWaitMs: t1 - t0, source: "sportybet", upstreamHttpStatus: status,
    appCode: cls.appCode, upstreamAppCode: cls.appCode, upstreamAttempts: 1, upstreamAttemptDetails: [],
    upstreamRequestStartEpochMs: null, upstreamResponseEndEpochMs: Number(meta.at) || t1,
    retryAfterSec: cls.rateLimited ? Math.max(1, Math.ceil(((Number(meta.retryAt) || (t1 + 600000)) - t1) / 1000)) : null,
    upstreamBodySnippet: cls.rateLimited ? String(text || "").slice(0, 400) : null
  };
}
/* END LOCKED INPUT */
/* LOCKED INPUT sbSharedGateStatus: owner order, do not change. */
async function sbSharedGateStatus(env) {
  if (!env || !env.SB_SHARED_GATE || typeof env.SB_SHARED_GATE.idFromName !== "function") return { ok: false, error: "shared SportyBet gate binding missing" };
  try {
    const stub = env.SB_SHARED_GATE.get(env.SB_SHARED_GATE.idFromName("tabletennis-" + SB_SHARED_PLACE), { locationHint: SB_SHARED_PLACE });
    const st = await (await stub.fetch("https://gate/status")).json();
    return Object.assign({ ok: true, shared: "table tennis + ice hockey", place: SB_SHARED_PLACE }, st);
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}
/* END LOCKED INPUT */

/* LOCKED INPUT sbGateFetch: owner order, do not change. */
async function sbGateFetch(env, key, upstream, timeoutMs, kind, headers, maxWaitMs, init, requestTrace) {
  return sbSharedGateFetch(env, upstream, kind, maxWaitMs, init);
}
/* END LOCKED INPUT */







var BB_SPORTY_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-Call-Site",
  "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
};
var SB_UP_TIMEOUT_MS = 8e3;
var SB_BOOK_TIMEOUT_MS = 1e4;

var SB_LIST_FRESH_MS = 9e5;
var SB_EVENT_FRESH_MS = 6e5;
var SB_STALE_MS = 216e5;
var SB_CACHE_PREFIX = "sporty/v1/";
