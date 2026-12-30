/* PART of new-worker.js. */

function sbRepNewState() {
  return {
    phase: "idle",
    queue: [],
    idxCursor: 0,
    repCursor: 0,
    lastScanAt: 0,
    batchesTotal: 0,
    repairedTotal: 0,
    counts: {},
    startedAt: null,
    finishedAt: null,
    lastTickAt: 0,
    lastTickOutcome: null,
    lastError: null,
    nextAlarmAt: 0
  };
}
function sbRepNormLg(lg) {
  return String(lg || "unknown").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}
function sbRepTeamKey(league, id, name) {
  const lg = sbRepNormLg(league);
  const cid = id == null ? "" : String(id).trim();
  if (/^\d+$/.test(cid)) return lg + ":id:" + cid;
  const nm = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return nm ? lg + ":n:" + nm : "";
}
function sbRepShardAddGame(teams, key, g) {
  if (!teams || !key || !Number.isFinite(g.ts) || !Number.isFinite(g.scored) || !Number.isFinite(g.allowed)) return;
  let list = teams[key];
  if (!Array.isArray(list)) list = teams[key] = [];
  const known = list.find(function (x) { return g.gid != null && x[3] != null ? String(x[3]) === String(g.gid) : Number(x[0]) === Number(g.ts); });
  if (known) { known[1] = g.scored; known[2] = g.allowed; }
  /* a game stands in as many records as it was predicted: it counts once */
  if (list.some(function (x) { return String(x[3]) === String(g.gid) || Number(x[0]) === Number(g.ts); })) return;
  list.push([g.ts, g.scored, g.allowed, g.gid]);
  list.sort(function (a, b) { return (Number(b[0]) || 0) - (Number(a[0]) || 0); });
  if (list.length > SB_REPAIR_SHARD_KEEP) list.length = SB_REPAIR_SHARD_KEEP;
}
function sbRepAddBatchGames(shard, batch) {
  if (!shard || !batch || !batch.league) return null;
  const lg = sbRepNormLg(batch.league);
  const ts = Number(batch.eventDateMs);
  if (!Number.isFinite(ts)) return lg;
  const keyA = sbRepTeamKey(batch.league, batch.teamAId, batch.teamAName);
  const keyB = sbRepTeamKey(batch.league, batch.teamBId, batch.teamBName);
  if (!keyA || !keyB || keyA === keyB) return lg;
  let actA = NaN, actB = NaN, total = NaN;
  const mkts = Array.isArray(batch.markets) ? batch.markets : [];
  for (const m of mkts) {
    const mk = String(m && m.marketKey || "").toLowerCase();
    if (!m || m.actualValue == null || typeof m.actualValue === "boolean" || String(m.actualValue).trim() === "") continue;
    const v = Number(m.actualValue);
    if (!Number.isFinite(v)) continue;
    if (mk === "team_a") actA = v;
    else if (mk === "team_b") actB = v;
    else if (mk === "ft") total = v;
  }
  if (!Number.isFinite(actA) && Number.isFinite(actB) && Number.isFinite(total)) actA = total - actB;
  if (!Number.isFinite(actB) && Number.isFinite(actA) && Number.isFinite(total)) actB = total - actA;
  if (!Number.isFinite(actA) || !Number.isFinite(actB)) return lg;
  if (![actA, actB].every((v) => Number.isInteger(v) && v >= 0 && v <= 300) || Number.isFinite(total) && total !== actA + actB) return lg;
  const gid = lg + "|" + String(batch.eventId || batch.eventKey || (keyA + "|" + keyB + "|" + ts));
  let s = shard[lg];
  if (!s || typeof s !== "object" || !s.t || typeof s.t !== "object") shard[lg] = s = { t: {} };
  sbRepShardAddGame(s.t, keyA, { ts: ts, scored: actA, allowed: actB, gid: gid });
  sbRepShardAddGame(s.t, keyB, { ts: ts, scored: actB, allowed: actA, gid: gid });
  return lg;
}
function sbRepRecomputeForm(teams, teamKey, asOfMs, excludeEventId, n) {
  const games = [];
  const list = teams ? teams[teamKey] : null;
  if (!Array.isArray(list)) return { games: games, n: 0 };
  const cutoff = Number(asOfMs) - SB_REPAIR_CUTOFF_MS;
  for (let i = 0; i < list.length && games.length < n; i++) {
    const g = list[i];
    if (!Array.isArray(g)) continue;
    const ts = Number(g[0]);
    if (!Number.isFinite(ts) || ts >= cutoff) continue;
    if (excludeEventId && String(g[3]) === String(excludeEventId)) continue;
    games.push({ ts: ts, scored: Number(g[1]), allowed: Number(g[2]) });
  }
  return { games: games, n: games.length };
}
/* how far the scores saved at capture are from the game list, over the games both hold; null when fewer than three can be compared */
function sbRepDelta(stored, recomputed) {
  const a = (Array.isArray(stored) ? stored : []).filter(function (v) { return v != null && v !== "" && typeof v !== "boolean"; }).map(Number).filter(Number.isFinite), k = Math.min(5, a.length, recomputed.length);
  if (k < 3) return null;
  const mean = function (v) { return v.slice(0, k).reduce(function (s, x) { return s + x; }, 0) / k; };
  return Math.abs(mean(a) - mean(recomputed));
}
function sbRepRepairBatch(batch, shard) {
  let dirty = false, repaired = 0, mismatches = 0, insufficient = 0, skipped = 0;
  const lg = sbRepNormLg(batch.league);
  const shardLg = shard && typeof shard === "object" ? shard[lg] : null;
  const teams = shardLg && typeof shardLg === "object" && shardLg.t && typeof shardLg.t === "object" ? shardLg.t : null;
  const mkts = Array.isArray(batch.markets) ? batch.markets : [];
  for (const m of mkts) {
    try {
      if (!m || typeof m !== "object") continue;
      if (m.repairedInputs && Number(m.repairedInputs.version) >= SB_REPAIR_VERSION) continue;
      const mk = String(m.marketKey || "").toLowerCase();
      if (!SB_REPAIR_MARKETS.includes(mk)) { skipped++; continue; }
      const capturedAtMs = Number(batch.capturedAtMs), eventDateMs = Number(batch.eventDateMs);
      if (!Number.isFinite(capturedAtMs) || !Number.isFinite(eventDateMs) || capturedAtMs >= eventDateMs) { skipped++; continue; }
      const excludeEventId = lg + "|" + String(batch.eventId || batch.eventKey || "");
      const keyA = sbRepTeamKey(batch.league, batch.teamAId, batch.teamAName);
      const keyB = sbRepTeamKey(batch.league, batch.teamBId, batch.teamBName);
      if (!keyA || !keyB || keyA === keyB) { skipped++; continue; }
      if (!teams) { skipped++; continue; }
      const fA = sbRepRecomputeForm(teams, keyA, capturedAtMs, excludeEventId, SB_REPAIR_WINDOW);
      const fB = sbRepRecomputeForm(teams, keyB, capturedAtMs, excludeEventId, SB_REPAIR_WINDOW);
      if (fA.n < SB_REPAIR_MIN_GAMES || fB.n < SB_REPAIR_MIN_GAMES) { insufficient++; continue; }
      /* the page saves the scores it saw in omegaCtx.series: team A scored is aS, team B scored is bS */
      const kept = batch.omegaCtx && batch.omegaCtx.series ? batch.omegaCtx.series[mk] : null;
      const dA = kept ? sbRepDelta(kept.aS, fA.games.map(function (g) { return g.scored; })) : null;
      const dB = kept ? sbRepDelta(kept.bS, fB.games.map(function (g) { return g.scored; })) : null;
      const delta = dA === null ? dB : dB === null ? dA : Math.max(dA, dB);
      let status = "NO_STORED_SERIES";
      if (delta !== null) status = delta <= SB_REPAIR_TOLERANCE_PTS ? "OK" : "MISMATCH_CORRECTED";
      repaired++;
      if (status === "MISMATCH_CORRECTED") mismatches++;
      m.repairedInputs = {
        version: SB_REPAIR_VERSION,
        at: new Date().toISOString(),
        asOfMs: capturedAtMs,
        window: SB_REPAIR_WINDOW,
        teamA: { key: keyA, scored: fA.games.map(function (g) { return g.scored; }), allowed: fA.games.map(function (g) { return g.allowed; }) },
        teamB: { key: keyB, scored: fB.games.map(function (g) { return g.scored; }), allowed: fB.games.map(function (g) { return g.allowed; }) },
        complete: fA.n >= SB_REPAIR_WINDOW && fB.n >= SB_REPAIR_WINDOW,
        storedComparison: delta !== null ? { path: "omegaCtx.series." + mk, delta: +delta.toFixed(2) } : null,
        status: status,
        source: "worker_game_index"
      };
      dirty = true;
    } catch (_e) { skipped++; }
  }
  return { dirty: dirty, repaired: repaired, mismatches: mismatches, insufficient: insufficient, skipped: skipped };
}
async function sbRepListIds(bucket, prefix) {
  const ids = []; Object.defineProperty(ids, "up", { value: new Map(), enumerable: false });
  let cursor;
  for (let page = 0; ; page++) {
    if (page >= 200) throw new Error("the list of records is longer than can be read"); /* a part of it is never taken for the whole */
    const cur = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const k = String(o.key || "");
      if (!k.startsWith(prefix)) continue;
      const id = k.slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) { if (!ids.up.has(id)) ids.push(id); ids.up.set(id, Math.max(ids.up.get(id) || 0, Date.parse(o.uploaded) || Number(o.uploaded) || 0)); }
    }
    if (!cur || !cur.truncated) break;
    if (!cur.cursor || cur.cursor === cursor) throw new Error("the list of records is longer than can be read");
    cursor = cur.cursor;
  }
  return ids;
}
/* LOCKED INPUT sbGateStub: owner order, do not change. */
function sbGateStub(env) {
  if (!env || !env.IH_GATE) return null;
  return env.IH_GATE.get(env.IH_GATE.idFromName(SB_GATE_NAME));
}
/* END LOCKED INPUT */

/* LOCKED INPUT sbGateCall: owner order, do not change. */
async function sbGateCall(env, payload) {
  const stub = sbGateStub(env);
  if (!stub) throw new Error("SB_GATE binding unavailable");
  const r = await stub.fetch("https://sb-gate.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  let j;
  try { j = await r.json(); } catch (e) { throw new Error("SB_GATE returned invalid JSON: " + String(e && e.message || e)); }
  if (!r.ok) throw new Error("SB_GATE HTTP " + r.status + (j && j.error ? ": " + j.error : ""));
  if (!j || typeof j !== "object") throw new Error("SB_GATE returned an invalid response");
  if (j.error) throw new Error("SB_GATE " + String(j.error));
  return j;
}
/* END LOCKED INPUT */


/* Design: SportyBet requests of hockey and football share one gate, one queue and one daily ceiling. */
var SB_SHARED_PLACE = "weur";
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
