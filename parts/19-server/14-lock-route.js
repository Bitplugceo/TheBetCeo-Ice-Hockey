/* PART of new-worker.js. */
async function ihFastRoute(request, url, env) {
  var noStore = { "Cache-Control": "no-store" }, now = Date.now();
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (!env || !env.BRAIN_BUCKET) return jsonResponse({ ok: false, error: "no_store" }, 503, noStore);
  if (request.method === "GET") {
    var id = String(url.searchParams.get("id") || "");
    if (id) {
      if (!/^\d{1,15}$/.test(id)) return jsonResponse({ ok: false, error: "bad_id" }, 400, noStore);
      var one = await ihFastGet(env, ihFastKey(id)), rows1 = {};
      if (one && ihFastValid(one)) { rows1[id] = one; ihFastPrune(rows1, now); }
      return jsonResponse({ ok: true, at: now, n: Object.keys(rows1).length, rows: rows1 }, 200, noStore);
    }
    if (url.searchParams.get("picks") === "1") {
      var pk = (await ihFastGet(env, IH_FAST_PICKS)) || { rows: {} }, rowsP = ihFastPrune(Object.assign({}, pk.rows || {}), now);
      return jsonResponse({ ok: true, at: now, n: Object.keys(rowsP).length, picks: true, rows: rowsP }, 200, noStore);
    }
    var ix = (await ihFastGet(env, IH_FAST_INDEX)) || { rows: {} }, rowsI = ihFastPrune(Object.assign({}, ix.rows || {}), now);
    return jsonResponse({ ok: true, at: now, n: Object.keys(rowsI).length, index: true, rows: rowsI }, 200, noStore);
  }
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "method_not_allowed" }, 405, noStore);
  if (!lockTestMark(env) && !(await bbLockTokenValid(env, request.headers.get("X-IH-Lock"), now)))
    return jsonResponse({ ok: false, error: "locked" }, 403, noStore);
  var text = await request.text();
  if (text.length > 200 * IH_FAST_MAX_BYTES) return jsonResponse({ ok: false, error: "too_large" }, 413, noStore);
  var body = null; try { body = JSON.parse(text); } catch (_e) { body = null; }
  var snaps = body && Array.isArray(body.snaps) ? body.snaps : null;
  if (!snaps || !snaps.length || snaps.length > 60) return jsonResponse({ ok: false, error: "snaps_array_required" }, 400, noStore);
  var ix0 = (await ihFastGet(env, IH_FAST_INDEX)) || { rows: {} }, known = ix0.rows || {}, saved = 0, refused = 0, fresh = [];
  for (var i = 0; i < snaps.length; i++) {
    var sn = snaps[i], size = 0; try { size = JSON.stringify(sn).length; } catch (_e) { size = Infinity; }
    if (!ihFastValid(sn) || size > IH_FAST_MAX_BYTES || Number(sn.start) <= now || Number(sn.at) > now + 60e3 || now - Number(sn.at) > IH_FAST_MAX_AGE) { refused++; continue; }
    var ex = known[sn.id]; if (ex && Number(ex.at) > Number(sn.at)) continue;
    await env.BRAIN_BUCKET.put(ihFastKey(sn.id), JSON.stringify(sn)); known[sn.id] = { at: Number(sn.at), start: Number(sn.start) }; /* two of one match in one batch: the newest stays */ fresh.push(sn); saved++;
  }
  var dropped = [];
  await ihFastChange(env, IH_FAST_INDEX, function (ix1) {
  fresh.forEach(function (sn) { ix1.rows[sn.id] = { at: Number(sn.at), start: Number(sn.start), mode: sn.mode ? String(sn.mode).slice(0, 24) : null, f: ihFastFormula(sn), ...(sn.rt === 0 ? { rt: 0 } : {}) /* made without the team ratings */ }; });
  var before = Object.keys(ix1.rows); ihFastPrune(ix1.rows, now); dropped = before.filter(function (k) { return !ix1.rows[k]; });
  });
  if (fresh.length || dropped.length) await ihFastChange(env, IH_FAST_PICKS, function (pk1) {
    dropped.forEach(function (id) { delete pk1.rows[id]; }); /* a game that left the list takes its picks along */
    fresh.forEach(function (sn) { if (dropped.indexOf(String(sn.id)) >= 0) return; pk1.rows[sn.id] = { at: Number(sn.at), start: Number(sn.start), league: String(sn.league).slice(0, 60), A: String(sn.A).slice(0, 80), B: String(sn.B).slice(0, 80), mode: sn.mode ? String(sn.mode).slice(0, 24) : null, f: ihFastFormula(sn), picks: ihFastPicks(sn) }; });
    ihFastPrune(pk1.rows, now);
  });
  if (dropped.length) { try { await env.BRAIN_BUCKET.delete(dropped.map(ihFastKey)); } catch (_e) {} }
  return jsonResponse({ ok: true, saved: saved, refused: refused, dropped: dropped.length }, 200, noStore);
}
/* no more of a question is read than a PIN can need, however long it is */
async function shortText(request, max) {
  const r = request.body && request.body.getReader ? request.body.getReader() : null; if (!r) return (await request.text()).slice(0, max);
  const d = new TextDecoder(); let t = ""; for (;;) { const x = await r.read(); if (x.done) break; t += d.decode(x.value, { stream: true }); if (t.length >= max) { r.cancel().catch(() => {}); break; } } return t.slice(0, max);
}
async function bbLockRoute(request, env, url) {
  const now = Date.now();
  const bad = bbPinBad(env), configured = bad || !!bbPinOf(env);
  const noStore = { "Cache-Control": "no-store" };
  if (url.pathname === "/lock/v1/check") {
    if (!configured) return jsonResponse({ ok: true, configured: false }, 200, noStore);
    return jsonResponse({ ok: true, configured: true, valid: !bad && await bbLockTokenValid(env, url.searchParams.get("token"), now) }, 200, noStore);
  }
  if (url.pathname !== "/lock/v1/unlock" || request.method !== "POST") return jsonResponse({ ok: false, error: "not_found" }, 404, noStore);
  /* the PIN can be typed on the engine's own page only (also on the copy of it that this server hands out): another website the owner visits can neither try PINs nor read an answer. Without an Origin it is one of our own jobs */
  /* LOCKED NOTE #9: chosen by the owner, see LOCKED-NOTES.md. */
  /* the engines are opened from Cloudflare Pages (thebetceo-<sport>.pages.dev) and from GitHub Pages: both are their own page */
  const OWN_PAGES = /^https:\/\/(?:bitplugceo\.github\.io|(?:[a-z0-9-]+\.)?thebetceo-(?:basketball|ice-hockey|american-football|baseball|tennis|football)\.pages\.dev)$/;
  const from = request.headers.get("Origin"); if (from && !OWN_PAGES.test(from) && from !== url.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(from)) return jsonResponse({ ok: false, configured: configured, error: "not_the_engines_page" }, 403, noStore);
  if (!configured) return jsonResponse({ ok: false, configured: false }, 200, noStore);
  if (bad) return jsonResponse({ ok: false, configured: true, error: "pin_not_4_to_8_digits" }, 503, noStore);
  let body = null;
  try { body = JSON.parse(await shortText(request, 200)); } catch (_e) { body = null; }
  const pin = String(body && body.pin || "");
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env.IH_GATE) {
    let j = null;
    try {
      const stub = env.IH_GATE.get(env.IH_GATE.idFromName("ih-lock-v1"));
      const r = await stub.fetch("https://ih-lock.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "lock_try", pin: pin, caller: ihLockCallerKey(ip) }) });
      j = await r.json();
    } catch (_e) { j = null; }
    if (!j) return jsonResponse({ ok: false, configured: true, error: "lock_unavailable" }, 503, noStore);
    if (j.locked) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: Number(j.retryInMs) || 0 }, 429, noStore);
    if (!j.ok) return jsonResponse({ ok: false, configured: true, wrong: true, triesLeft: Number(j.triesLeft) || 0, retryInMs: Number(j.retryInMs) || 0 }, 403, noStore);
    let t0;
    try { t0 = await bbLockMakeToken(env, now); } catch (_e) { return jsonResponse({ ok: false, configured: true, error: "lock_secret_missing" }, 503, noStore); }
    return jsonResponse({ ok: true, configured: true, token: t0.token, exp: t0.exp }, 200, noStore);
  }
  const failKey = "lock/v1/fails/" + (await bbLockSha256Hex("bb-lock|" + ip)).slice(0, 32);
  /* the try is counted before the PIN is looked at, and only one of several at the same moment gets its place */
  const B = env.BRAIN_BUCKET;
  const count = async (k, free, quiet) => {
    let f = { n: 0, until: 0 };
    for (let i = 0; i < 5; i++) {
      let o = null; try { o = await B.get(k); f = (o && JSON.parse(await o.text())) || { n: 0, until: 0 }; } catch (_e) { f = { n: 0, until: 0 }; }
      if (Number(f.until) > now) return { wait: Number(f.until) - now };
      if (quiet && now - (Number(f.at) || now) > quiet) f = { n: 0, until: 0 };
      f = { n: (Number(f.n) || 0) + 1, until: 0, at: now }; if (f.n > free) f.until = now + Math.min(3600e3, 30e3 * Math.pow(2, f.n - free - 1));
      try { if (await B.put(k, JSON.stringify(f), { onlyIf: o ? { etagMatches: o.etag } : { etagDoesNotMatch: "*" } }) !== null) return f; } catch (_e) {} /* null: somebody else was first */
    }
    return { wait: 5000 };
  };
  if (!B) return jsonResponse({ ok: false, configured: true, error: "lock_unavailable" }, 503, noStore); /* without a place to count the tries nobody is let in */
  const fails = await count(failKey, BB_LOCK_FREE_TRIES); if (fails.wait) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: fails.wait }, 429, noStore);
  /* and all callers together: many addresses do not make many more tries. A day without a wrong one starts it anew */
  const allKey = "lock/v1/fails/all", all = await count(allKey, BB_LOCK_FREE_TRIES_ALL, 864e5); if (all.wait) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: all.wait }, 429, noStore);
  const good = /^\d{4,8}$/.test(pin) && bbLockSameHex(await bbLockSha256Hex("bb-pin|" + pin), await bbLockSha256Hex("bb-pin|" + bbPinOf(env)));
  if (good) {
    try { await B.delete(failKey); } catch (_e) { }
    try { const o = await B.get(allKey), f = (o && JSON.parse(await o.text())) || null; if (f) await B.put(allKey, JSON.stringify({ n: Math.max(0, (Number(f.n) || 0) - 1), until: 0, at: f.at }), { onlyIf: { etagMatches: o.etag } }); } catch (_e) { } /* a right PIN is no wrong try */
    let t;
    try { t = await bbLockMakeToken(env, now); } catch (_e) { return jsonResponse({ ok: false, configured: true, error: "lock_secret_missing" }, 503, noStore); }
    return jsonResponse({ ok: true, configured: true, token: t.token, exp: t.exp }, 200, noStore);
  }
  return jsonResponse({ ok: false, configured: true, wrong: true, triesLeft: Math.max(0, BB_LOCK_FREE_TRIES + 1 - fails.n), retryInMs: Math.max(fails.until, all.until) ? Math.max(fails.until, all.until) - now : 0 }, 403, noStore);
}
async function bbPurgeV1Route(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  const auth = bbAdminAuth(request, env); /* like the other two maintenance routes */
  if (!auth.ok) return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey)
    return jsonResponse({ ok: false, error: "missing_user" }, 400);
  const prefixes = bbPurgePrefixes(userKey);
  if (request.method === "GET") {
    const counts = {};
    for (const p of prefixes) {
      try { counts[p] = (await bbPurgeListAll(env.BRAIN_BUCKET, p)).length; }
      catch (e) { counts[p] = "error: " + String(e && e.message || e); }
    }
    return jsonResponse({ ok: true, dryRun: true, user: userKey, counts }, 200, TRACKER_NO_STORE_HEADERS);
  }
  if (request.method !== "POST")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  if (env.BB_PURGE_REENABLE_ONCE !== "yes-really-once")
    return jsonResponse({ ok: false, error: "purge_retired", detail: "The one-time Step 4 purge already ran on 2026-12-12. Repeating it would destroy data saved since, so this route no longer deletes anything." }, 410, TRACKER_NO_STORE_HEADERS);
  let body = null;
  try { body = await request.json(); } catch (_e) { body = null; }
  if (!body || body.confirm !== BB_PURGE_CONFIRM)
    return jsonResponse({ ok: false, error: "confirm_required" }, 403);
  const deleted = {}, remaining = {}; let clean = true;
  for (const p of prefixes) {
    let total = null, lastError = null;
    try {
      for (let pass = 0; pass < 3; pass++) {
        const keys = await bbPurgeListAll(env.BRAIN_BUCKET, p);
        if (total === null) total = keys.length;
        if (!keys.length) break;
        for (let i = 0; i < keys.length; i += 500)
          await env.BRAIN_BUCKET.delete(keys.slice(i, i + 500));
      }
    } catch (e) { lastError = String(e && e.message || e); }
    try { remaining[p] = (await bbPurgeListAll(env.BRAIN_BUCKET, p)).length; } catch (e) { remaining[p] = null; lastError = lastError || String(e && e.message || e); }
    deleted[p] = lastError ? "error: " + lastError : Math.max(0, total - remaining[p]);
    if (lastError || remaining[p] !== 0) clean = false;
  }
  return jsonResponse({ ok: clean, user: userKey, deleted, remaining }, clean ? 200 : 500, TRACKER_NO_STORE_HEADERS);
}


var IHS_SPORT = "sr:sport:4";
var IHS_MARKETS = ["18", "19", "20", "446", "406", "410"];
var IHS_PAGE = 100, IHS_GAP_MS = 10 * 60e3, IHS_RENEW_MS = 30 * 60e3, IHS_PAUSE0_MS = 10 * 60e3, IHS_PAUSE_MAX_MS = 30 * 60e3, IHS_PAGE_KEEP_MS = FAR_KEEP_MS, IHS_DAILY_CAP = 150;
var IHS_PREFIX = "ih-sb-snapshot/v1/", IHS_BUCKETS = 16;
/* LOCKED INPUT ihsListPath: owner order, do not change. */
function ihsListPath(page, size) { return "factsCenter/pcUpcomingEvents?sportId=" + encodeURIComponent(IHS_SPORT) + "&marketId=" + IHS_MARKETS.join(",") + "&pageSize=" + (size || IHS_PAGE) + "&pageNum=" + page; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsBlocked: owner order, do not change. */
function ihsBlocked(cat, tn) { return /simulated|\bsrl\b|virtual|e-?ice|esport|cyber/i.test(String(cat || "") + " " + String(tn || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsNum: owner order, do not change. */
function ihsNum(x) { const n = Number(x); return Number.isFinite(n) ? n : null; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsMarket: owner order, do not change. */
function ihsMarket(m) {
  if (!m || m.id == null) return null;
  const outs = (Array.isArray(m.outcomes) ? m.outcomes : []).filter(function (o) { return o && o.id != null; }).map(function (o) { return { id: String(o.id), desc: String(o.desc || ""), isActive: Number(o.isActive) === 1 && ihsNum(o.odds) > 1 ? 1 : 0, paid: Number(o.isActive) === 1 && ihsNum(o.odds) > 1 ? ihsNum(o.odds) : undefined }; });
  const open = Number(m.status) === 0, live = outs.filter(function (o) { return o.isActive === 1; }).length;
  return { id: String(m.id), name: String(m.name || m.desc || ""), desc: String(m.desc || m.name || ""), title: m.title != null ? String(m.title) : undefined, group: m.group != null ? String(m.group) : undefined,
    specifier: String(m.specifier || ""), status: Number(m.status) || 0, favourite: Number(m.favourite) === 1 ? 1 : 0, cbMain: Number(m.favourite) === 1, suspended: !(open && live >= 2), outcomes: outs, provider: "sportybet" };
}
/* END LOCKED INPUT */
/* Design: SportyBet's own favourite line is the main line; without one, the most balanced pair is */
/* LOCKED INPUT ihsFlagMain: owner order, do not change. */
function ihsFlagMain(raw, markets) {
  const groups = {};
  markets.forEach(function (m, i) { const k = m.id + "|" + m.specifier.replace(/(?:total|hcp)=[^|&]*/g, ""); (groups[k] = groups[k] || []).push(i); });
  Object.values(groups).forEach(function (all) {
    /* the main line is one of the open lines, as long as there is one */
    const open = all.filter(function (i) { return !markets[i].suspended; }), ix = open.length ? open : all;
    if (ix.some(function (i) { return markets[i].cbMain; })) return;
    all.forEach(function (i) { markets[i].cbMain = false; });
    let best = ix[0], gap = Infinity;
    ix.forEach(function (i) { const q = (raw[i].outcomes || []).map(function (o) { return Number(o && o.odds); }), d = q.length === 2 && q[0] > 1 && q[1] > 1 ? Math.abs(1 / q[0] - 1 / q[1]) : Infinity; if (d < gap - 1e-9) { gap = d; best = i; } });
    markets[best].cbMain = true;
  });
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsEvent: owner order, do not change. */
function ihsEvent(e, t) {
  if (!e || !e.eventId) return { skip: "no id" };
  const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {};
  const cat = String(c.name || (t && t.categoryName) || ""), tn = String(tour.name || (t && t.name) || ""), tid = String(tour.id || (t && t.id) || "");
  if (ihsBlocked(cat, tn)) return { skip: "simulated" };
  if (Number(e.status) !== 0) return { skip: "not pre-match" };
  const raw = (Array.isArray(e.markets) ? e.markets : []).filter(function (m) { return m && m.id != null; }), markets = raw.map(ihsMarket);
  ihsFlagMain(raw, markets);
  return { ev: { eventId: String(e.eventId), homeTeamName: String(e.homeTeamName || ""), awayTeamName: String(e.awayTeamName || ""), estimateStartTime: Number(e.estimateStartTime) || 0, status: 0,
    sport: { id: IHS_SPORT, name: "Ice Hockey", category: { id: String(c.id || ""), name: cat, tournament: { id: tid, name: tn } } }, __tn: tn, __tid: tid, __tcat: cat, __tsport: "Ice Hockey", markets: markets } };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsTours: owner order, do not change. */
function ihsTours(body) { const d = body && body.data; return Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []); }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsRawCount: owner order, do not change. */
function ihsRawCount(body) { return ihsTours(body).reduce(function (s, t) { return s + (t && Array.isArray(t.events) ? t.events.length : 0); }, 0); }
/* END LOCKED INPUT */
