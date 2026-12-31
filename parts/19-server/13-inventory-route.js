/* PART of new-worker.js. */
async function bbInventoryRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (request.method !== "GET")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(url.searchParams.get("user")) || sanitizeTrackerUser(request.headers.get("X-Engine-User")) || "";
  const out = { ok: true, readOnly: true, at: Date.now(), maintenance: await bbMaintRead(env, true), bucket: "thebetceo-icehockey", namespaces: [], ownership: {}, userDetail: null, durableObject: null, versioning: null, limitations: [] };
  try {
    const all = await bbInventoryListAll(env.BRAIN_BUCKET, "", BB_INV_SAFETY_CAP);
    out.totalObjects = all.keys.length;
    out.pagination = { pages: all.pages, truncated: all.truncated, cap: all.cap, complete: !all.truncated };
    out.namespaces = bbInventorySummarize(all.keys);
    if (userKey) {
      const detail = {};
      for (const p of ["hist/" + userKey + "/", "learn/" + userKey + "/b/", "learn/" + userKey + "/r/", "learn/" + userKey + "/settle/", "kv/tk3:" + userKey + ":", "kv/tracker_state_v2:" + userKey]) {
        const r = await bbInventoryListAll(env.BRAIN_BUCKET, p, BB_INV_SAFETY_CAP); if (bbIsLegacyTracker(p)) r.keys = r.keys.filter((k) => k === p);
        detail[p] = { count: r.keys.length, pages: r.pages, truncated: r.truncated, complete: !r.truncated };
      }
      out.userDetail = { user: userKey, counts: detail };
      const kvAll = await bbInventoryListAll(env.BRAIN_BUCKET, "kv/", BB_INV_SAFETY_CAP);
      const mine = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) === k);
      const other = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.kvKeys = { mine: mine, otherUsers: { count: other.length, note: "other tenants' key identities redacted; outside this owner's deletion scope" }, pagination: { pages: kvAll.pages, truncated: kvAll.truncated, complete: !kvAll.truncated } };
      
      const otherUserKeys = all.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.otherTenantKeySummary = { count: otherUserKeys.length, namespaces: bbInventorySummarize(otherUserKeys.map(k => bbRedactKeyForViewer(k, userKey))) };
      
    }
    out.versioning = { bucketVersioning: "Cloudflare R2 has no S3-style object versioning; objects are single-version", lifecycleRules: "NOT VERIFIED FROM WORKER — actual bucket lifecycle rules must be read via the authenticated Cloudflare API/dashboard (see Phase C2 investigation report)" };
    try {
      out.durableObject = await sbGateCall(env, { op: "storageInventory", viewerUser: userKey });
    } catch (e) {
      out.durableObject = { ok: false, error: String(e && e.message || e) };
      out.limitations.push("durable_object_inventory_failed");
    }
    out.limitations.push("browser localStorage/sessionStorage/IndexedDB/service-worker caches are on-device only and cannot be counted from the Worker");
    out.limitations.push("the separate bb-engine Worker deployment is outside this repository; see the writer map for its status");
  } catch (e) {
    return jsonResponse({ ok: false, error: "inventory_failed", detail: String(e && e.message || e), pagination: out.pagination || null, note: "an enumeration error is never reported as a complete inventory" }, 500);
  }
  return jsonResponse(out, 200);
}

var BB_PURGE_CONFIRM = "purge-everything-step4";
/* the saved state of the old tracker is one file; the name of another user can begin the same way */
function bbLegacyTrackerKey(userKey) { return "kv/tracker_state_v2:" + userKey; }
function bbIsLegacyTracker(prefix) { return prefix.startsWith("kv/tracker_state_v2:"); }
function bbPurgePrefixes(userKey) {
  return ["hist/" + userKey + "/", "learn/" + userKey + "/", "evidence/" + userKey + "/", "kv/tk3:" + userKey + ":", bbLegacyTrackerKey(userKey)];
}
async function bbPurgeListAll(bucket, prefix) {
  const keys = [];
  let cursor = undefined;
  do {
    const l = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
  } while (cursor);
  return bbIsLegacyTracker(prefix) ? keys.filter((k) => k === prefix) : keys;
}
var BB_LOCK_TTL_MS = 12 * 3600000;
var BB_LOCK_FREE_TRIES = 4;
async function bbLockSha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
async function bbLockHmacHex(keyText, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(keyText)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(msg)));
  return Array.from(new Uint8Array(sig)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
function bbLockSameHex(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length || !a.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
var IH_LOCK_SECRET_KEY = "lock/v1/secret";
var ihLockSecretMemo = new WeakMap();
async function ihLockSecret(env) {
  if (env && typeof env.LOCK_SECRET === "string" && env.LOCK_SECRET.length >= 32) return env.LOCK_SECRET;
  if (!env || !env.BRAIN_BUCKET) return null;
  if (ihLockSecretMemo.has(env.BRAIN_BUCKET)) return ihLockSecretMemo.get(env.BRAIN_BUCKET).k;
  try {
    const o = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY);
    const t = o ? String(await o.text()).trim() : "";
    if (/^[0-9a-f]{64}$/.test(t)) { ihLockSecretMemo.set(env.BRAIN_BUCKET, { k: t, at: Date.now() }); return t; }
    const b = new Uint8Array(32); crypto.getRandomValues(b);
    const fresh = Array.from(b).map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    try { await env.BRAIN_BUCKET.put(IH_LOCK_SECRET_KEY, fresh, { onlyIf: { etagDoesNotMatch: "*" } }); } catch (_p) {}
    let o2 = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY);
    if (!o2) { await env.BRAIN_BUCKET.put(IH_LOCK_SECRET_KEY, fresh); o2 = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY); }
    const t2 = o2 ? String(await o2.text()).trim() : "";
    if (/^[0-9a-f]{64}$/.test(t2)) { ihLockSecretMemo.set(env.BRAIN_BUCKET, { k: t2, at: Date.now() }); return t2; }
  } catch (_e) {}
  return null;
}
async function bbLockMakeToken(env, nowMs) {
  const exp = nowMs + BB_LOCK_TTL_MS;
  const body = "v2." + exp;
  const key = await ihLockSecret(env);
  if (!key) throw new Error("lock_secret_missing");
  return { token: body + "." + await bbLockHmacHex("ih-lock-v3|" + key, body), exp: exp };
}
/* the PIN of the engine, without spaces around it. A PIN is saved but it is no PIN (not 4 to 8 digits): the engine stays shut and says so, it never stands open without a word */
function bbPinOf(env) { const p = String(env && env.BB_ENGINE_PIN || "").trim(); return /^\d{4,8}$/.test(p) ? p : ""; }
function bbPinBad(env) { return !bbPinOf(env) && String(env && env.BB_ENGINE_PIN || "").trim() !== ""; }
async function bbLockTokenValid(env, token, nowMs) {
  if (!bbPinOf(env)) return false;
  const m = /^v2\.(\d{10,16})\.([0-9a-f]{64})$/.exec(String(token || ""));
  if (!m || !(Number(m[1]) > nowMs) || Number(m[1]) > nowMs + BB_LOCK_TTL_MS + 60000) return false;
  const key = await ihLockSecret(env);
  if (!key) return false;
  if (bbLockSameHex(m[2], await bbLockHmacHex("ih-lock-v3|" + key, "v2." + m[1]))) return true;
  /* the secret may have been made anew since this copy of it: it is read again, once a minute at most */
  const memo = env.BRAIN_BUCKET && ihLockSecretMemo.get(env.BRAIN_BUCKET); if (!memo || Date.now() - memo.at < 60e3) return false;
  ihLockSecretMemo.delete(env.BRAIN_BUCKET); const key2 = await ihLockSecret(env); return !!key2 && key2 !== key && bbLockSameHex(m[2], await bbLockHmacHex("ih-lock-v3|" + key2, "v2." + m[1]));
}
/* Design: Wrong PINs are counted per caller and for everyone together; the owner is never locked out for good. */
var BB_LOCK_FREE_TRIES_ALL = 20;
function ihLockCallerKey(ip) {
  ip = String(ip || "unknown");
  if (ip.indexOf(":") >= 0) {
    const full = ip.split("::");
    const head = full[0] ? full[0].split(":") : [], tail = full.length > 1 && full[1] ? full[1].split(":") : [];
    const groups = full.length > 1 ? head.concat(new Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), tail) : head;
    return "v6:" + groups.slice(0, 4).map(function (g) { return (g || "0").toLowerCase().replace(/^0+(?=.)/, ""); }).join(":");
  }
  return "v4:" + ip;
}
/* a stored count that is damaged starts clean; no wait is ever longer than an hour */
function soundCount(v, now) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {}, num = (x) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0), until = num(o.until), at = num(o.at);
  return { n: num(o.n), until: until > now + 3600e3 ? 0 : until, at: at > now ? 0 : at };
}
function ihLockWait(n, free, now) { return n > free ? now + Math.min(3600000, 30000 * Math.pow(2, n - free - 1)) : 0; }
/* Design: With a PIN set, every request needs the unlock token. */
/* the tests of the other parts run a server without a PIN. Only code inside the same process can set this mark; no setting, address or request can */
function lockTestMark(env) { return !ihPinConfigured(env) && globalThis[Symbol.for("engine-lock.tests")] === true; }
function ihPinConfigured(env) { return bbPinBad(env) || !!bbPinOf(env); }
async function ihLockGate(request, env) {
  /* LOCKED NOTE #28: chosen by the owner, see LOCKED-NOTES.md. */
  /* Owner's order (29 Dec 2026): without a PIN the engine locks itself. It never stands open because a PIN is gone. */
  if (request.method === "OPTIONS" || lockTestMark(env)) return { request: request };
  const u = new URL(request.url);
  if (u.pathname.startsWith("/lock/v1/")) return { request: request };
  const lk = u.searchParams.get("lk");
  const head = request.headers.get("X-Engine-Proxy-Token") || request.headers.get("X-IH-Lock") || "", tok = lk && (!head || (await bbLockTokenValid(env, lk, Date.now()))) ? lk : head; /* an old token in the address does not stand in the way of a good one beside it */
  if (!(await bbLockTokenValid(env, tok, Date.now())))
    return { response: jsonResponse({ ok: false, error: "pin_required", reason: "this engine is locked: unlock it with your PIN" }, 401, { "Cache-Control": "no-store" }) };
  if (lk === null && request.headers.get("X-IH-Lock") === tok) return { request: request };
  u.searchParams.delete("lk");
  const r2 = new Request(u.toString(), request);
  r2.headers.set("X-IH-Lock", tok);
  return { request: r2 };
}
/* Design: a snapshot also carries the match's predictions. All of them are kept together in one small file
   (ih-fast/picks.json), so the page and Auto Parlay read every upcoming prediction in one request. */
var IH_FAST_PICKS = "ih-fast/picks.json", IH_FAST_PICKS_PER_GAME = 12;
function ihFastPicks(s) {
  const text = function (v, n) { return typeof v === "string" ? v.slice(0, n) : typeof v === "number" && Number.isFinite(v) ? String(v).slice(0, n) : null; }, num = function (v) { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };
  return (Array.isArray(s.picks) ? s.picks : []).slice(0, IH_FAST_PICKS_PER_GAME).map(function (p) {
    return p && typeof p.k === "string" && p.k && typeof p.pick === "string" && p.pick ? { k: text(p.k, 40), pick: text(p.pick, 80), line: num(p.line), g: /^[ABC]$/.test(String(p.g)) ? p.g : null, prob: num(p.prob), pd: num(p.pd), th: num(p.th), edge: num(p.edge), proj: num(p.proj), play: p.play === true, ml: num(p.ml), n: text(p.n, 60), s: text(p.s, 12), pu: num(p.pu), lk: p.lk === true, h: text(p.h, 12), why: text(p.why, 160), rc: Array.isArray(p.rc) && p.rc.length === 2 && p.rc.every(Number.isFinite) ? p.rc : null, dq: Array.isArray(p.dq) && /^(full|thin|insufficient)$/.test(String(p.dq[0])) ? [String(p.dq[0]), p.dq[1] ? 1 : 0] : null } : null;
  }).filter(Boolean);
}
/* Design: the version of the formula that made a prediction stands beside it: another version makes it again. */
function ihFastFormula(s) { return s && s.f ? String(s.f).slice(0, 24) : null; }
var IH_FAST_MAX_AGE = 12 * 3600e3, IH_FAST_MAX_BYTES = 400000, IH_FAST_MAX_ROWS = 400, IH_FAST_INDEX = "ih-fast/index.json";
function ihFastValid(s) {
  return !!(s && typeof s === "object" && /^\d{1,15}$/.test(String(s.id || "")) && Number(s.at) > 0 && Number(s.start) > 0 && s.verified === true &&
    typeof s.A === "string" && typeof s.B === "string" && typeof s.league === "string" && s.fields && typeof s.fields === "object");
}
function ihFastPrune(rows, now) {
  Object.keys(rows).forEach(function (k) { var r = rows[k]; if (!r || Number(r.start) <= now || now - Number(r.at) > IH_FAST_MAX_AGE) delete rows[k]; });
  var ks = Object.keys(rows);
  if (ks.length > IH_FAST_MAX_ROWS) ks.sort(function (a, b) { return rows[a].at - rows[b].at; }).slice(0, ks.length - IH_FAST_MAX_ROWS).forEach(function (k) { delete rows[k]; });
  return rows;
}
function ihFastKey(id) { return "ih-fast/" + String(id).replace(/[^0-9]/g, "") + ".json"; }
/* a read that breaks off is tried again and then is an error: it is never an empty file, which the next save would write over the real one */
async function ihReadJson(B, key) {
  for (var i = 0; ; i++) {
    try { var o = await B.get(key), text = o ? await o.text() : ""; return text ? JSON.parse(text) : null; }
    catch (e) { if (i >= 2) throw e; }
  }
}
async function ihFastGet(env, key) { return ihReadJson(env.BRAIN_BUCKET, key); }
/* Design: The usage count covers the whole Cloudflare account. */
var IH_USAGE_CACHE_S = 300, IH_FREE_DAILY = 100000;
async function ihReadUsage(env, fetchImpl) {
  const T = String(env && env.CF_USAGE_TOKEN || "").trim(), A = String(env && env.CF_USAGE_ACCOUNT || "").trim();
  if (!T || !A) return { ok: false, error: "usage_token_not_set" };
  const now = new Date(), d0 = now.toISOString().slice(0, 10) + "T00:00:00Z";
  const q = "query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests}}}}}";
  const r = await (fetchImpl || fetch)("https://api.cloudflare.com/client/v4/graphql", { method: "POST", signal: AbortSignal.timeout(10000), headers: { Authorization: "Bearer " + T, "Content-Type": "application/json" },
    body: JSON.stringify({ query: q, variables: { a: A, s: d0, u: now.toISOString().slice(0, 19) + "Z" } }) });
  let j = null; try { j = await r.json(); } catch (_e) {}
  const acc = j && j.data && j.data.viewer && j.data.viewer.accounts && j.data.viewer.accounts[0];
  if (!acc || r.ok === false) return { ok: false, error: "analytics_unreadable", status: r.status };
  /* an answer with errors, without a list or with a count below nothing is no count */
  const list = acc.workersInvocationsAdaptive; if (j.errors && j.errors.length || !Array.isArray(list) || list.some((x) => !(x && x.sum && Number(x.sum.requests) >= 0))) return { ok: false, error: "analytics_unreadable", status: r.status };
  if (j.errors && !Array.isArray(j.errors) || list.some((x) => { const v = x.sum.requests; return v === null || typeof v === "boolean" || String(v).trim() === ""; })) return { ok: false, error: "analytics_unreadable", status: r.status };
  const used = list.reduce((s2, x) => s2 + (Number(x && x.sum && x.sum.requests) || 0), 0);
  return { ok: true, used: used, cap: IH_FREE_DAILY, day: d0.slice(0, 10), at: Date.now() };
}
async function ihUsageRoute(env, fetchImpl) {
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const key = new Request("https://ih-usage.cache/v1");
  if (cache) { try { const hit = await cache.match(key); if (hit) { const h = await hit.json(); if (h && h.ok === true && Number(h.used) >= 0 && h.day === new Date().toISOString().slice(0, 10)) return jsonResponse(Object.assign(h, { cached: true }), 200); } } /* the count of yesterday is not the count of today */ catch (_e) {} }
  let out; try { out = await ihReadUsage(env, fetchImpl); } catch (e) { out = { ok: false, error: String(e && e.message || e).slice(0, 120) }; }
  if (cache && out.ok) { try { await cache.put(key, new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + IH_USAGE_CACHE_S } })); } catch (_e) {} }
  return jsonResponse(out, out.ok ? 200 : 503);
}
/* two devices may save at the same moment: the file is read, changed and written only when nobody wrote in between */
async function ihFastChange(env, key, change) {
  for (let i = 0; i < 6; i++) {
    const o = await env.BRAIN_BUCKET.get(key); let v = null; if (o) { try { v = JSON.parse(await o.text()); } catch (_e) { v = null; } }
    if (!v || typeof v !== "object" || Array.isArray(v)) v = { rows: {} }; if (!v.rows || typeof v.rows !== "object") v.rows = {};
    change(v);
    let put; try { put = await env.BRAIN_BUCKET.put(key, JSON.stringify(v), { onlyIf: o ? { etagMatches: o.etag } : { etagDoesNotMatch: "*" } }); } catch (e) { if (i < 5) continue; throw e; } /* a write that breaks off is tried again too */
    if (put) return v;
  }
  throw new Error("fast_list_busy");
}
