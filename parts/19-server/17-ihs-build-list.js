/* PART of new-worker.js. */
/* LOCKED INPUT ihsSnapByName: owner order, do not change. */
async function ihsSnapByName(env, now) {
  const idx = await ihsRead(env, "index.json"), ver = idx ? String(idx.at || "") + ":" + String(idx.newestAt || "") + ":" + String(idx.n || "") : "none";
  if (SNAPNAME_MEM && SNAPNAME_MEM.ver === ver && now - SNAPNAME_MEM.loadedAt < 10 * 60e3) return SNAPNAME_MEM.byName;
  const snap = idx ? await ihsRead(env, "snap.json") : null, byName = {};
  (snap && snap.events || []).forEach(function (e) { e.linesAt = ihsReadAt(snap, e); if (e.estimateStartTime > now && now - ihsReadAt(snap, e) <= SB_LIST_KEEP_MS && (e.markets || []).length) (byName[ihsNameKey(e.homeTeamName, e.awayTeamName)] = byName[ihsNameKey(e.homeTeamName, e.awayTeamName)] || []).push(e); });
  SNAPNAME_MEM = { ver: ver, loadedAt: now, byName: byName };
  return byName;
}
/* END LOCKED INPUT */
/* Design: a saved list page is answered at once; when it is older than LIST_PAGE_TTL_MS the next one is built after the
   answer. SportyBet ids of new games are matched after the answer too, so a list never waits for them. */
/* LOCKED INPUT ihsMixedList: owner order, do not change. */
async function ihsMixedList(request, url, env, now, ctx) {
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const cacheable = !url.searchParams.get("comp") && url.searchParams.get("fresh") !== "1", key = LIST_PAGE_PREFIX + "p-" + page + ".json";
  const serve = function (text, builtAt, store) { const h = new Headers(BB_SPORTY_CORS); h.set("Content-Type", "application/json; charset=utf-8"); h.set("Cache-Control", "no-store"); h.set("X-List-Store", store); h.set("X-List-Built-Age", String(Math.max(0, Math.round((now - builtAt) / 1000)))); return new Response(text, { status: 200, headers: h }); };
  const later = function (p) { p = p.catch(function () { return null; }); if (ctx && ctx.waitUntil) ctx.waitUntil(p); };
  if (cacheable) {
    let m = LIST_MEM[page];
    if (!m || now - m.builtAt >= LIST_PAGE_TTL_MS) {
      try { const o = await env.BRAIN_BUCKET.get(key), md = o && o.customMetadata || {}; if (o && Number(md.v) === 2 && Number(md.builtAt) > (m ? m.builtAt : 0)) m = LIST_MEM[page] = { builtAt: Number(md.builtAt), text: await o.text(), r2: 1 }; } catch (_r) {}
    }
    if (m && now - m.builtAt < LIST_PAGE_STALE_MS) {
      const store = m.r2 ? "r2" : "memory"; m.r2 = 0;
      if (now - m.builtAt >= LIST_PAGE_TTL_MS && !(now - Number(m.askedAt || 0) < 30e3)) { m.askedAt = now; later(ihsBuildList(request, url, env, now, page, key, true, later)); }
      return serve(m.text, m.builtAt, store);
    }
  }
  const built = await ihsBuildList(request, url, env, now, page, key, cacheable, later);
  return built.text ? serve(built.text, now, "built") : built.res;
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsBuildList: owner order, do not change. */
async function ihsBuildList(request, url, env, now, page, key, cacheable, later) {
  const got = await Promise.all([cbListRoute(request, url, env), ihsSnapByName(env, now).catch(function () { return {}; }), sridMapLoad(env)]);
  const res = got[0], byName = got[1], M = got[2];
  let js = null;
  if (res && res.status === 200) js = await res.json();
  else {
    if (!Object.keys(byName).length) return { res: res };
    js = { bizCode: 10000, ok: true, route: "/sporty/list", provider: "sportybet-snapshot", page: page, pageSize: IHS_PAGE, totalNum: 0, eventCount: 0, hasMore: false, endOfData: true, partial: true, errors: [{ error: "cloudbet_unavailable" }], data: { tournaments: [] }, events: [], at: now };
  }
  const used = {}, extra = [], byId = {};
  Object.values(byName).forEach(function (list) { list.forEach(function (s) { byId[srIdNum(s.eventId)] = s; }); });
  const shape = function (s, e) { return Object.assign({}, s, { markets: ihsServeMarkets(s.markets), __tn: e && e.__tn || s.__tn, __tid: e && e.__tid || s.__tid, __tcat: e && e.__tcat || s.__tcat, __tsport: "Ice Hockey", cloudbetEventId: e ? e.eventId : undefined, provider: "sportybet-snapshot" }); };
  /* a stored game belongs to one listed game; the same listed game stands in two places of the answer */
  const free = function (x, e) { return used[x.eventId] === undefined || used[x.eventId] === String(e && e.eventId); };
  const swap = function (e) {
    const c = byName[ihsNameKey(e && e.homeTeamName, e && e.awayTeamName)], t = Number(e && e.estimateStartTime) || 0;
    let hit = c && c.filter(function (x) { return free(x, e) && Math.abs(x.estimateStartTime - t) <= 3 * 3600e3; });
    if (!hit || hit.length !== 1) {
      /* Design: Both bookmakers write some names differently (FLA Panthers, Florida Panthers); the matched game number then finds the lines. */
      const sb = sridMapGet(M, e && e.eventId), own = sb && byId[srIdNum(sb)];
      if (own && free(own, e) && Math.abs(own.estimateStartTime - t) <= 3 * 3600e3) hit = [own];
      else { if (sb) { e.sbEventId = sb; if (used[sb] === undefined) used[sb] = String(e.eventId); } return e; }
    }
    used[hit[0].eventId] = String(e.eventId);
    /* Design: a stored SportyBet line never takes the place of Cloudbet's line of now. */
    if ((e.markets || []).length) {
      e.sbEventId = hit[0].eventId;
      e.markets = ihsFillMarkets(e.markets, ihsServeMarkets(hit[0].markets), now - Number(hit[0].linesAt || 0), ihsNameKey(e.homeTeamName, e.awayTeamName) === ihsNameKey(hit[0].homeTeamName, hit[0].awayTeamName));
      return e;
    }
    return shape(hit[0], e);
  };
  if (Array.isArray(js.events)) js.events = js.events.map(swap);
  ((js.data && js.data.tournaments) || []).forEach(function (t) { if (Array.isArray(t.events)) t.events = t.events.map(swap); });
  if (!js.hasMore) Object.values(byName).forEach(function (list) { list.forEach(function (s) { if (!used[s.eventId]) { used[s.eventId] = 1; extra.push(shape(s, null)); } }); });
  if (extra.length) {
    const byT = {};
    extra.sort(function (a, b) { return a.estimateStartTime - b.estimateStartTime; }).forEach(function (e) { js.events.push(e); (byT[[e.__tid || "", e.__tn || "", e.__tcat || ""].join("|")] = byT[[e.__tid || "", e.__tn || "", e.__tcat || ""].join("|")] || { id: e.__tid, name: e.__tn, category: { id: e.sport.category.id, name: e.__tcat }, sport: { id: IHS_SPORT, name: "Ice Hockey" }, events: [] }).events.push(e); });
    js.data.tournaments = (js.data.tournaments || []).concat(Object.values(byT));
    js.totalNum = (Number(js.totalNum) || 0) + extra.length; js.eventCount = js.events.length;
  }
  js.snapshotMatched = js.events.filter(function (e) { return e.provider === "sportybet-snapshot"; }).length;
  if (js.snapshotMatched && js.provider === "cloudbet") js.provider = "sportybet-snapshot+cloudbet";
  js.builtAt = now;
  const text = JSON.stringify(js), waiting = js.events.filter(function (e) { return e.provider !== "sportybet-snapshot" && sridMapGet(M, e.eventId) === undefined; }).slice(0, SRID_NEW_PER_BUILD);
  if (waiting.length) later((async function () {
    for (const e of waiting) { const sb = await sridResolve(env, SRID_SPORT, e.homeTeamName, e.awayTeamName, e.estimateStartTime).catch(function () { return null; }) || null; M.map[srIdNum(e.eventId)] = { sb: sb, at: Date.now() }; M.rev = null; }
    await sridMapSave(env, M);
  })());
  if (cacheable) { LIST_MEM[page] = { builtAt: now, text: text }; later(Promise.resolve(env.BRAIN_BUCKET.put(key, text, { httpMetadata: { contentType: "application/json" }, customMetadata: { v: "2", builtAt: String(now) } }))); }
  return { text: text };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsCbBySportyId: owner order, do not change. */
async function ihsCbBySportyId(request, url, env, rawId, later) {
  const cbFor = await sridCloudbetIdFor(env, rawId).catch(function () { return ""; });
  if (!cbFor) return null;
  const u = new URL(url.toString()); u.searchParams.set("id", cbFor);
  const r = await cbEventRoute(request, u, env).catch(function () { return null; });
  let js = null; try { js = r && r.status === 200 ? await r.json() : null; } catch (_j) { js = null; }
  if (!js || js.ok === false || !js.data) return null;
  js.data.sbEventId = "sr:match:" + srIdNum(rawId);
  await ihSridTagBody(js, env, later); js.sbEventId = js.data.sbEventId; js.sbEventIdFrom = "map"; js.requestedId = String(rawId);
  return js;
}
/* END LOCKED INPUT */
/* Cloudbet's answer for one game with the markets only SportyBet lists; null when Cloudbet has no line for it */
function ihsWithSnap(js, r) {
  if (!js || !(js.markets || js.data.markets || []).length) return r && r.status === 200 ? null : js;
  if (r && r.status === 200) js.markets = js.data.markets = ihsFillMarkets(js.markets || js.data.markets, r.body.markets, r.ageMs, ihsNameKey(js.data.homeTeamName, js.data.awayTeamName) === ihsNameKey(r.body.data.homeTeamName, r.body.data.awayTeamName));
  return js;
}
/* LOCKED INPUT ihsSnapHeaders: owner order, do not change. */
function ihsSnapHeaders(ageMs) { return sbCacheHeaders("hit", ageMs, { "X-Sporty-Upstream": "sportybet-snapshot", "X-Sporty-Store": "snapshot" }); }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsSportyRoute: owner order, do not change. */
async function ihsSportyRoute(request, url, env, ctx) {
  const p = url.pathname;
  if (p !== "/sporty/list" && p !== "/sporty/event" && p !== "/sporty/events") return null;
  if (request.method !== "GET") return null;
  if (url.searchParams.get("src") === "cloudbet") return null;
  const later = function (q) { q = q.catch(function () { return null; }); if (ctx && ctx.waitUntil) ctx.waitUntil(q); };
  if (p === "/sporty/event") {
    const id = url.searchParams.get("id"), r = await ihsSnapEvent(env, id).catch(function () { return { status: 0 }; });
    const viaCb = ihsWithSnap(await ihsCbBySportyId(request, url, env, id, later), r); if (viaCb) return bbSportyJson(viaCb, 200, BB_SPORTY_CORS);
    if (r.status === 200) return bbSportyJson(r.body, 200, ihsSnapHeaders(r.ageMs));
    return ihSridTagResponse(await cbEventRoute(request, url, env), p, env, later);
  }
  if (p === "/sporty/events") {
    const seen = {}, ids = [], t0 = Date.now(), memo = {};
    String(url.searchParams.get("ids") || "").split(",").forEach(function (x) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(String(x || "").trim()); if (m && !seen[m[1]] && ids.length < CB_BATCH_MAX_IDS) { seen[m[1]] = 1; ids.push(m[1]); } });
    if (!ids.length) return null;
    const events = {}, missing = String(url.searchParams.get("ids") || "").split(",").map(function (x) { return x.trim(); }).filter(function (x, i, all) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(x); return x && all.indexOf(x) === i && (!m || ids.indexOf(m[1]) < 0); }).map(function (x) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(x); return m ? "sr:match:" + m[1] : x; }), rest = [];
    await Promise.all(ids.map(async function (id) {
      const r = await ihsSnapEvent(env, id, 0, memo).catch(function () { return { status: 0 }; });
      const viaCb = ihsWithSnap(await ihsCbBySportyId(request, url, env, id, later), r);
      if (viaCb) events["sr:match:" + id] = viaCb;
      else if (r.status === 200) events["sr:match:" + id] = r.body;
      else rest.push(id);
    }));
    let provider = "sportybet-snapshot";
    if (rest.length) {
      const u = new URL(url.toString()); u.searchParams.set("ids", rest.join(","));
      try {
        const res = await cbEventsBatchRoute(request, u, env), js = res && res.status === 200 ? await res.json() : null;
        if (js && js.events) { for (const k of Object.keys(js.events)) { events[k] = js.events[k]; await ihSridTagBody(events[k], env, later); } provider = "sportybet-snapshot+cloudbet"; }
        (js && js.missing || rest.map(function (id) { return "sr:match:" + id; })).forEach(function (k) { if (!events[k]) missing.push(k); });
      } catch (_e) { rest.forEach(function (id) { missing.push("sr:match:" + id); }); }
    }
    return bbSportyJson({ ok: true, route: "/sporty/events", provider: provider, events: events, missing: missing, count: Object.keys(events).length, durationMs: Date.now() - t0, at: Date.now() }, 200, BB_SPORTY_CORS);
  }
  return ihsMixedList(request, url, env, Date.now(), ctx);
}
/* END LOCKED INPUT */

var IH_OWN_PAGE_RE = /^https:\/\/(([a-z0-9-]+\.)?thebetceo-(basketball|ice-hockey|american-football|tennis|baseball|football)\.pages\.dev|bitplugceo\.github\.io)$|^http:\/\/127\.0\.0\.1(:\d+)?$/; /* 127.0.0.1: the hourly robots open the page on their own machine */
function ihOwnPagesOnly(request, res) {
  const from = request.headers.get("Origin");
  if (!from || res.headers.get("Access-Control-Allow-Origin") !== "*") return res;
  const own = IH_OWN_PAGE_RE.test(from) || from === new URL(request.url).origin;
  const put = (r) => { if (own) r.headers.set("Access-Control-Allow-Origin", from); else r.headers.delete("Access-Control-Allow-Origin"); r.headers.append("Vary", "Origin"); return r; };
  try { return put(res); } catch (_e) { return put(new Response(res.body, res)); } /* an answer handed on as it came can not be changed in place */
}
