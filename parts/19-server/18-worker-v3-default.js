/* PART of new-worker.js. */
var worker_v3_default = {
  async scheduled(controller, env, ctx) {
    /* Design: Bangbet and Superbet are read (worker/books.js) after everything else of this run; what they answered goes to the line recorder too */
    const last = booksLast(ctx); ctx = last.ctx;
    try { await sbGateCall(env, { op: "ensurealarm" }); } catch (_e) {}
    /* Design: The line recorder works on its own: it puts away the page SportyBet has just answered with. */
    try { ctx.waitUntil(ihsRefresh(env).then(function (r) { return linesPage(env.BRAIN_BUCKET, r && r.read).then(function () { var input = r && r.read ? ihEvidence2SportyInput(r.read) : null; return input ? ihEvidence2Tick(env, input, Date.now()) : null; }); }).catch(function () { return null; })); } catch (_e) {}
    try { ctx.waitUntil(pushWatchTick(env, IH_PUSH_CFG).catch(function () { return null; })); } catch (_e) {}
    try { if (new Date(controller && controller.scheduledTime || Date.now()).getUTCMinutes() < 5) ctx.waitUntil(ihAdvRetireTick(env).catch(function () { return null; })); } catch (_e) {}
    try { last.run(env.BRAIN_BUCKET, Date.now(), function (got) { return linesBooks(env.BRAIN_BUCKET, got, Date.now()).then(function () { return ihEvidence2Tick(env, { copies: got.map(function (x) { return x[0]; }), fixtures: got.map(function (x) { var k = x[0] || {}, g = x[1] || {}; return { id: k.id, start: k.start || g.at, league: k.league || g.l, cat: g.c || "", tid: g.t || "", home: k.home || g.h, away: k.away || g.a, hid: g.hi || "", aid: g.ai || "" }; }) }, Date.now()); }); }); } catch (_b) {}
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
    if (url.pathname === "/ih/health") return jsonResponse({ ok: true, worker: "ice-hockey", caps: { learner: false, learnSync: true, fast: true, book: true, usage: true } }, 200);
    if (url.pathname === "/usage/v1") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
      return ihUsageRoute(env);
    }
    if (url.pathname === "/sporty/find" || url.pathname === "/sporty/health") return jsonResponse({ ok: false, error: "not_found" }, 404);
    if (url.pathname === "/sporty/list" || url.pathname === "/sporty/event" || url.pathname === "/sporty/events" || url.pathname === "/sporty/book" || url.pathname === "/sporty/booking" || url.pathname === "/sporty/cache-status") {
      const _sporty = await bbSportyRoute(request, url, env, ctx);
      if (_sporty) return _sporty;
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
    if (url.pathname.startsWith("/evidence/v2/"))
      return await ihEvidence2Route(request, env, url);
    if (url.pathname.startsWith("/learn-sync/v1/"))
      return await ihLearnRoute(request, env, url, ctx);
    if (url.pathname.startsWith("/lock/v1/"))
      return await bbLockRoute(request, env, url);
    if (url.pathname === "/purge/v1")
      return await bbPurgeV1Route(request, env);
    if (url.pathname === "/cloud-sync") {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
