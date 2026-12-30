/* PART of new-worker.js. */
var worker_v3_default = {
  async scheduled(controller, env, ctx) {
    /* Design: two more bookmakers are read for the shadow measurement (worker/books.js), after everything else of this run */
    const last = booksLast(ctx); ctx = last.ctx;
    try { await sbGateCall(env, { op: "ensurealarm" }); } catch (_e) {}
    /* Design: The line recorder comes last and on its own: it puts away the page SportyBet has just answered with, and reads Cloudbet's list once. */
    try { ctx.waitUntil(ihsRefresh(env).then(function (r) { return linesPage(env.BRAIN_BUCKET, r && r.read); }).catch(function () { return null; })); } catch (_e) {}
    try { ctx.waitUntil(linesRound(env, env.BRAIN_BUCKET).catch(function () { return null; })); } catch (_e) {}
    try { ctx.waitUntil(pushWatchTick(env, IH_PUSH_CFG).catch(function () { return null; })); } catch (_e) {}
    try { if (new Date(controller && controller.scheduledTime || Date.now()).getUTCMinutes() < 5) ctx.waitUntil(ihAdvRetireTick(env).catch(function () { return null; })); } catch (_e) {}
    try { last.run(env.BRAIN_BUCKET, Date.now()); } catch (_b) {}
  },
  async fetch(request, env, ctx) {
    { const _mu = new URL(request.url); if (_mu.pathname.startsWith("/app-mirror/")) return await appMirrorRoute(request, _mu, "/TheBetCeo-Ice-Hockey/", "/TheBetCeo-Ice-Hockey-/"); }
    try {
      return ihOwnPagesOnly(request, await worker_v3_default._fetchInner(request, env, ctx));
    } catch (e) {
      return ihOwnPagesOnly(request, new Response(JSON.stringify({ ok: false, error: "worker_exception", detail: String(e && e.message || e).slice(0, 200) }), {
        status: 500,
        headers: Object.assign({ "Content-Type": "application/json" }, CORS_HEADERS, { "Cache-Control": "no-store" })
      }));
    }
  },
  async _fetchInner(request, env, ctx) {
    { const _rn = await pushRenew(request, new URL(request.url), env); if (_rn) return _rn; } /* a phone with a new address: tells it with the app closed, proves itself with its old one */
    { const _lockGate = await ihLockGate(request, env); if (_lockGate.response) return _lockGate.response; request = _lockGate.request; }
    { const _pu = new URL(request.url); const _pr = await pushRoute(request, _pu, env, IH_PUSH_CFG); if (_pr) return _pr; }
    const url = new URL(request.url);
    if (url.pathname.startsWith("/bb/")) return jsonResponse({ ok: false, error: "gone", reason: "the ice hockey worker has no basketball routes" }, 410);
    if (url.pathname === "/ih/gate") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
      return jsonResponse(await sbSharedGateStatus(env), 200);
    }
    if (url.pathname === "/ih/fast") return ihFastRoute(request, url, env);
    if (url.pathname === "/ih/adv") return ihAdvRoute(request, url, env);
    if (url.pathname === "/ih/ratings") return ihRatingsRoute(request, url, env);
    if (url.pathname === "/sporty/snapshot-status") return ihsStatusRoute(env, url);
    if (url.pathname === "/sporty/catalog") return cbCatalogRoute(request, url, env);
    if (url.pathname === "/ih/health") return jsonResponse({ ok: true, worker: "ice-hockey", caps: { learner: false, learnSync: true, fast: true, book: true, usage: true } }, 200);
    if (url.pathname === "/usage/v1") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
      return ihUsageRoute(env);
    }
    if (url.pathname === "/sporty/find" || url.pathname === "/sporty/health") return jsonResponse({ ok: false, error: "not_found" }, 404);
    if (url.pathname === "/sporty/list" || url.pathname === "/sporty/event" || url.pathname === "/sporty/events" || url.pathname === "/sporty/book" || url.pathname === "/sporty/booking" || url.pathname === "/sporty/cache-status") {
      const _snapLines = await ihsSportyRoute(request, url, env, ctx);
      if (_snapLines) return _snapLines;
      const _sporty = await bbSportyRoute(request, url, env, ctx);
      if (_sporty)
        return url.pathname === "/sporty/event" || url.pathname === "/sporty/events" ? ihSridTagResponse(_sporty, url.pathname, env) : _sporty;
    }
    if (url.pathname === "/sporty/live") {
      /* Design: There is no live feed; tracked picks settle from Sportradar. */
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({}, LIVE_CORS, LIVE_NO_STORE) });
      return liveJson({ ok: false, error: "disabled", reason: "live scores no longer come from SportyBet (shared SportyBet queue with the table tennis engine); tracked picks settle from Sportradar", games: [] }, 410);
    }
    if (url.pathname === "/maintenance/v1")
      return await bbMaintRoute(request, env);
    if (url.pathname === "/inventory/v1")
      return await bbInventoryRoute(request, env);
    if (url.pathname === "/diag" && request.method === "GET") {
      const out = { ok: true, at: Date.now(), worker: "ih-v1.0.0-basketball-parity-port" };
      const listP = env.BRAIN_BUCKET && env.BRAIN_BUCKET.list ? env.BRAIN_BUCKET.list({ prefix: SB_CACHE_PREFIX, limit: 1000 }).then(function (l) { return { entries: ((l && l.objects) || []).length, more: !!(l && l.truncated) }; }).catch(function (e) { return { error: String(e && e.message || e) }; }) : Promise.resolve({ error: "no_bucket" });
      try { out.sharedGate = await sbSharedGateStatus(env); } catch (e) { out.sharedGate = { error: String(e && e.message || e) }; }
      try {
        const g = await sbGateCall(env, { op: "diag" });
        out.repair = g.repair || null;
        out.settle = g.settle || null;
      } catch (e) { out.repair = { error: String(e && e.message || e) }; }
      try { out.cache = await listP; } catch (e) { out.cache = { error: String(e && e.message || e) }; }
      return jsonResponse(out, 200, { "Cache-Control": "no-store" });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS }); /* an answer without a text may not be given one, not even an empty one */
    }
    if (url.pathname.startsWith("/cloud-sync/v3/")) {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey)
        return tk3Err(400, "missing_user");
      const _frozenTk3 = await bbMaintGate(env, "tracker_sync");
      if (_frozenTk3) return _frozenTk3;
      const sub = url.pathname.slice("/cloud-sync/v3/".length);
      if (request.method === "GET")
        return tk3HandleGet(env, userKey, sub, url);
      if (request.method === "POST" && sub === "delta")
        return tk3HandleDelta(request, env, userKey);
      return tk3Err(405, "method_not_allowed");
    }
    if (url.pathname === "/evidence/v1/report" || url.pathname === "/evidence/v1/promotions")
      return await bbEvidenceRoute(request, env, url);
    if (url.pathname === "/evidence/v1/base")
      return await ihEvidenceBaseRoute(request, env, url);
    if (url.pathname.startsWith("/learn-sync/v1/"))
      return await ihLearnRoute(request, env, url, ctx);
    if (url.pathname.startsWith("/lock/v1/"))
      return await bbLockRoute(request, env, url);
    if (url.pathname === "/purge/v1")
      return await bbPurgeV1Route(request, env);
    if (url.pathname === "/cloud-sync") {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey) {
        return jsonResponse(
          { ok: false, error: "Missing or invalid X-Engine-User header" },
          400,
          TRACKER_NO_STORE_HEADERS
        );
      }
      const _frozenTk3Legacy = await bbMaintGate(env, "tracker_sync_legacy");
      if (_frozenTk3Legacy) return _frozenTk3Legacy;
      if (request.method === "GET") {
        return tk3LegacyGet(env, userKey);
      }
      if (request.method === "POST") {
        const _m = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(tk3Key(userKey, "m"), { type: "stream" });
        if (_m) {
          try {
            await _m.cancel();
          } catch (_) {
          }
          return jsonResponse({ ok: false, error: "tracker_upgraded_v3", detail: "This app version is out of date. Reload the latest app to sync." }, 409, TRACKER_NO_STORE_HEADERS);
        }
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400, TRACKER_NO_STORE_HEADERS);
        }
        let state;
        try {
          state = await writeTrackerState(env, userKey, body);
        } catch (_eW) {
          if (String(_eW && _eW.message || _eW) === "tk3_write_conflict")
            return jsonResponse({ ok: false, error: "tk3_write_conflict", retryable: true }, 503, TRACKER_NO_STORE_HEADERS);
          throw _eW;
        }
        return jsonResponse({ ok: true, state }, 200, TRACKER_NO_STORE_HEADERS);
      }
      return jsonResponse({ ok: false, error: "Method not allowed" }, 405, TRACKER_NO_STORE_HEADERS);
    }
    const target = url.searchParams.get("url");
    if (!target) {
      return textResponse("Missing url param", 400);
    }
    if (request.method !== "GET" || (url.pathname !== "/" && url.pathname !== "/bb/c")) return textResponse("not found", 404);
    const proxyConfig = getAllowedProxyConfig(target);
    if (!proxyConfig) {
      return textResponse("Blocked target host", 403);
    }
    try {
      const _ck = sbSrGetCacheKey(target);
      if (_ck) {
        try {
          const _c = await env.BRAIN_BUCKET.get(_ck.key);
          if (_c) {
            const _age = Date.now() - (Number(_c.customMetadata && _c.customMetadata.at) || 0);
            if (_age >= 0 && _age < _ck.ttl) {
              return new Response(await _c.text(), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": (_c.customMetadata && _c.customMetadata.ct) || "application/json; charset=utf-8", "X-Sr-Cache": "hit", "X-Sr-Cache-Age": String(Math.round(_age / 1000)) } });
            }
          }
        } catch (_e) {}
      }
      const upstream = await fetch(target, {
        signal: AbortSignal.timeout(10000),
        method: "GET",
        headers: { Accept: "application/json, text/plain, */*" }
      });
      const data = await upstream.text();
      const contentType = upstream.headers.get("content-type") || "application/json; charset=utf-8";
      if (_ck && upstream.status === 200 && !/"event"\s*:\s*"exception"/.test(data)) {
        let good = false; try { good = Array.isArray(JSON.parse(data).doc); } catch (_e) {}
        if (good) try { await env.BRAIN_BUCKET.put(_ck.key, data, { customMetadata: { at: String(Date.now()), ct: contentType } }); } catch (_e) {}
      }
      return new Response(data, {
        status: upstream.status,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": contentType,
          "X-Sr-Cache": _ck ? "miss" : "bypass"
        }
      });
    } catch (err) {
      return textResponse(String(err?.message || "Proxy fetch failed"), 500);
    }
  }
};
export {
  worker_v3_default as default, srmFind, srmTeamScore
};

/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
/* Design: GitHub sends no visitor on from the page address of a renamed repository. An app that was put on the home screen under the old name gets its new versions here, from the new
   address; before is the old one, asked only while the new one does not have the file. */
async function appMirrorRoute(request, url, repoPath, before) {
  if (!url.pathname.startsWith("/app-mirror/")) return null;
  const H = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", "X-App-Mirror": "1" };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({ "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "*" }, H) });
  if (request.method !== "GET") return new Response("method not allowed", { status: 405, headers: H });
  let rel = null; try { rel = decodeURIComponent(url.pathname.slice("/app-mirror/".length)); } catch (_e) { return new Response("bad path", { status: 400, headers: H }); }
  if (!/^[A-Za-z0-9._\/-]{0,200}$/.test(rel) || rel.indexOf("..") >= 0 || rel.indexOf("//") >= 0) return new Response("bad path", { status: 400, headers: H });
  const file = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
  const ext = (/\.([a-z0-9]+)$/i.exec(file) || [])[1] || "";
  if (!Object.prototype.hasOwnProperty.call(APP_MIRROR_TYPES, ext.toLowerCase())) return new Response("not served", { status: 404, headers: H });
  let r;
  const get = (from) => fetch(APP_MIRROR_ORIGIN + from + file, { signal: AbortSignal.timeout(15000), cf: { cacheTtl: 20, cacheEverything: true } });
  try { r = await get(repoPath).catch((x) => { if (before) return null; throw x; }); if (before && (!r || !r.ok)) { const old = await get(before).catch(() => null); if (old && old.ok || !r) r = old; } if (!r) throw new Error("no answer"); /* any trouble at the new address asks the old one */ }
  catch (_e) { return new Response("github unreachable", { status: 502, headers: H }); }
  if (!r.ok) return new Response("github " + r.status, { status: r.status === 404 ? 404 : 502, headers: H });
  const tag = String(r.headers.get("ETag") || "").replace(/^W\//, "");
  if (tag && url.searchParams.get("have") === tag) { try { await r.body.cancel(); } catch (_c) {} return new Response(null, { status: 204, headers: H }); }
  H["X-App-Tag"] = tag; H["Access-Control-Expose-Headers"] = "X-App-Tag";
  return new Response(r.body, { status: 200, headers: Object.assign({ "Content-Type": APP_MIRROR_TYPES[ext.toLowerCase()] }, H) });
}

/* Design: Notifications are sent by this worker as web push, so they arrive with the app closed. */
const PUSH_STATE_KEY = "push-v1/state.json";
const PUSH_HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const PUSH_MAX_SUBS = 6, PUSH_MAX_WATCH = 600, PUSH_SR_PER_TICK = 8, PUSH_RECHECK_MS = 10 * 60e3, PUSH_GIVE_UP_MS = 30 * 3600e3, PUSH_LATE_GIVE_UP_MS = 96 * 3600e3, PUSH_LATE_RECHECK_MS = 3600e3;
const PUSH_GISMO = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/match_info/";
function pushBucket(env) { return (env && (env.BRAIN_BUCKET || env.TT_BUCKET)) || null; }
function pushB64u(buf) { const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function pushUnb64u(str) { const s = String(str || "").replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(s + "===".slice((s.length + 3) % 4)); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
function pushCat() { const parts = Array.prototype.slice.call(arguments); const n = parts.reduce((s, p) => s + p.length, 0); const out = new Uint8Array(n); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; }); return out; }
const pushTxt = (s) => new TextEncoder().encode(s);
async function pushHmac(key, data) { const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, data)); }
async function pushLoad(env) {
  const b = pushBucket(env); const def = { v: 1, subs: [], watch: {}, done: {}, sentAt: 0, log: [] };
  if (!b) return def;
  const o = await b.get(PUSH_STATE_KEY); if (!o) return def;
  const text = await o.text(); let j = null; try { j = JSON.parse(text); } catch (_e) {}
  const whole = !!j && typeof j === "object" && !Array.isArray(j) && (j.subs === undefined || Array.isArray(j.subs)); Object.assign(def, whole ? j : j && typeof j === "object" && !Array.isArray(j) ? Object.assign({}, j, { subs: [] }) : {});
  /* only what can be used is taken; the rest is kept aside like a file that can not be read */
  def.subs = def.subs.filter((s) => s && typeof s === "object" && typeof s.endpoint === "string" && pushKeysOk(s)); ["log", "out", "gone"].forEach((k) => { if (!Array.isArray(def[k])) def[k] = []; }); def.out = def.out.filter((m) => m && m.id && m.msg && Array.isArray(m.had)); def.gone = def.gone.filter((s) => s && s.endpoint && s.auth && Date.now() - s.at < 30 * 864e5); ["watch", "done"].forEach((k) => { if (!def[k] || typeof def[k] !== "object" || Array.isArray(def[k])) def[k] = {}; });
  Object.defineProperty(def, "etag", { value: o.etag || "" }); if (!whole) Object.defineProperty(def, "raw", { value: text }); return def;
}
async function pushChange(env, change) {
  const b = pushBucket(env);
  for (let i = 0; i < 6; i++) {
    let st; try { st = await pushLoad(env); } catch (e) { if (i < 5) continue; throw e; } change(st); if (!b) return st;
    if (st.raw) { /* the bytes that can not be read are kept once, under a name made from them, before a new list takes their place */
      let h = 5381; for (let c = 0; c < st.raw.length; c++) h = ((h << 5) + h + st.raw.charCodeAt(c)) >>> 0;
      await b.put(PUSH_STATE_KEY + ":unreadable-" + h.toString(36), st.raw, { onlyIf: { etagDoesNotMatch: "*" } });
    }
    if (await b.put(PUSH_STATE_KEY, JSON.stringify(st), { httpMetadata: { contentType: "application/json" }, onlyIf: st.etag ? { etagMatches: st.etag } : { etagDoesNotMatch: "*" } })) return st;
  }
  throw new Error("push_state_busy");
}
/* the two halves of the stored key belong together, or it can sign nothing a phone accepts */
function pushKeysOk(s) { try { const p = pushUnb64u(s.keys.p256dh); return p.length === 65 && p[0] === 4 && pushUnb64u(s.keys.auth).length === 16; } catch (_e) { return false; } }
async function pushKeysUsable(s) { if (!pushKeysOk(s)) return false; try { await crypto.subtle.importKey("raw", pushUnb64u(s.keys.p256dh), { name: "ECDH", namedCurve: "P-256" }, false, []); return true; } catch (_e) { return false; } }
