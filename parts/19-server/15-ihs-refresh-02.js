/* PART of new-worker.js. */
/* LOCKED INPUT ihsRefresh: owner order, do not change. */
async function ihsRefresh(env, now) {
  now = now || Date.now();
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, error: "no_store" };
  const get = async function (k, d) { const j = await ihReadJson(B, IHS_PREFIX + k); return j === null ? d : j; };
  const put = function (k, v) { return B.put(IHS_PREFIX + k, JSON.stringify(v), { httpMetadata: { contentType: "application/json" } }); };
  const meta = await get("meta.json", {}), snap = await get("snap.json", null);
  const due = ihsDue(snap, meta, now); if (!due.due) return { ok: true, job: null, why: due.why };
  let page = due.page || 1; const soon = page === SOON, day = new Date(now).toISOString().slice(0, 10);
  if (meta.day !== day) { meta.day = day; meta.dayCount = 0; }
  if ((meta.dayCount || 0) >= IHS_DAILY_CAP) return { ok: true, job: null, why: "daily_cap" };
  const out = await sbSharedGateFetch(env, SB_SHARED_BASE + (soon ? soonPath(function (p) { return ihsListPath(p, IHS_PAGE); }, meta) : ihsListPath(page, IHS_PAGE)), "read", 90000);
  meta.log = (meta.log || []).slice(-19);
  if (out.gate === "busy" || out.gate === "cooldown" || out.gate === "unavailable") {
    meta.lastGateWait = { at: now, gate: out.gate, reason: out.gateReason || out.gateError || null }; await put("meta.json", meta); return { ok: true, job: null, why: "gate_" + out.gate };
  }
  meta.lastAt = now; meta.lastPage = page; meta.dayCount = (meta.dayCount || 0) + 1; meta.soonLast = soon; if (soon) meta.soonAsked = now; meta.tried = Object.assign({}, meta.tried); if (!soon) meta.tried[page] = now;
  let body = null; try { body = out.text ? JSON.parse(out.text) : null; } catch (_e) { body = null; }
  const biz = body && body.bizCode != null ? Number(body.bizCode) : null;
  const limited = out.status === 429 || biz === 19411 || /rate limit exceeded/i.test(String(out.text || ""));
  if (limited) {
    meta.pauseMs = Math.min(IHS_PAUSE_MAX_MS, meta.pauseMs ? meta.pauseMs * 2 : IHS_PAUSE0_MS); meta.pausedUntil = now + meta.pauseMs; meta.limitedTotal = (meta.limitedTotal || 0) + 1; meta.lastLimitAt = now; meta.lastErr = "rate_limited";
    meta.log.push({ at: now, page: page, status: out.status, biz: biz, limited: true }); await put("meta.json", meta); return { ok: false, job: "snapshot", error: "rate_limited" };
  }
  const list = body && body.data && (Array.isArray(body.data) ? body.data : body.data.tournaments), broken = !Array.isArray(list) ? "no_list" : list.some(function (t) { return !t || typeof t !== "object" || t.events != null && !Array.isArray(t.events); }) ? "broken_list" : page === 1 && !ihsRawCount(body) && Number(body.data.totalNum) > 0 ? "empty_but_total" : "";
  if (!body || (biz !== null && biz !== 10000) || !body.data || broken) {
    meta.lastErr = out.error || (body && body.data && (biz === null || biz === 10000) && broken) || ("http_" + out.status + (biz != null ? "_biz_" + biz : "")); meta.lastErrBody = String(out.text || "").slice(0, 300);
    meta.log.push({ at: now, page: page, status: out.status, biz: biz, error: meta.lastErr }); await put("meta.json", meta); return { ok: false, job: "snapshot", error: meta.lastErr };
  }
  meta.pauseMs = 0; meta.pausedUntil = 0; meta.lastErr = null; meta.lastOkAt = now;
  let merged = null;
  try {
    const known = soon ? (snap.events || []).filter(function (e) { return e.estimateStartTime > now && e.estimateStartTime < now + (meta.soon && meta.soon.h || 6) * 3600e3; }).length : 0, answer = soon ? soonAnswer(meta, out.text, body.data.totalNum, IHS_PAGE, known, now) : null;
    if (answer && answer.kind === "page") { page = 1; meta.tried[1] = now; } /* what came is the first page: it is kept as that */
    if (answer && answer.kind === "none") merged = Object.assign({}, snap, { soonAt: now }); /* nothing came: nothing is taken off */
    else merged = page === SOON ? ihsMergeSoon(snap, body, answer, now) : ihsMerge(snap, body, page, now, IHS_PAGE);
    const files = ihsFiles(merged, now);
    meta.log.push({ at: now, page: page, status: out.status, rows: ihsRawCount(body), n: merged.n, nPages: merged.nPages });
    await put("snap.json", merged);
    await Promise.all(Object.keys(files).map(function (k) { return put(k, files[k]); }));
    meta.listPages = files["index.json"].pages;
  } catch (e) { /* the page was read, but not kept: it is written down, so the next run goes on */
    meta.lastErr = "not_kept: " + String(e && e.message || e).slice(0, 160); meta.log.push({ at: now, page: page, status: out.status, error: meta.lastErr });
    await put("meta.json", meta); return { ok: false, job: "snapshot", page: page, error: meta.lastErr };
  }
  await put("meta.json", meta);
  return { ok: true, job: "snapshot", page: page, n: merged.n, read: { text: out.text, page: page === SOON ? SOON_PIECE : page, at: now } };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsRead: owner order, do not change. */
async function ihsRead(env, k) { try { const o = await env.BRAIN_BUCKET.get(IHS_PREFIX + k); return o ? JSON.parse(await o.text()) : null; } catch (_e) { return null; } }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsStatusRoute: owner order, do not change. */
async function ihsStatusRoute(env, url) {
  const idx = await ihsRead(env, "index.json"), meta = (await ihsRead(env, "meta.json")) || {}, now = Date.now();
  const body = { ok: true, provider: "sportybet-snapshot", sport: IHS_SPORT, askedMarkets: IHS_MARKETS, snapshot: idx ? Object.assign({ ageMs: now - Number(idx.at || 0) }, idx) : null,
    lastAt: meta.lastAt || null, lastOkAt: meta.lastOkAt || null, lastErr: meta.lastErr || null, lastErrBody: meta.lastErrBody || null, pausedUntil: meta.pausedUntil || 0, limitedTotal: meta.limitedTotal || 0,
    today: meta.dayCount || 0, dailyCap: IHS_DAILY_CAP, lastGateWait: meta.lastGateWait || null, log: meta.log || [] };
  const id = url.searchParams.get("id");
  if (id) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(id); const all = m ? await ihsRead(env, "ev-" + ihsBucket(m[1]) + ".json") : null; body.event = all ? all["sr:match:" + m[1]] || null : null; }
  if (url.searchParams.get("list") === "1") { const snap = await ihsRead(env, "snap.json"); body.events = (snap && snap.events || []).map(function (e) { return { id: e.eventId, home: e.homeTeamName, away: e.awayTeamName, start: e.estimateStartTime, league: e.__tcat + " - " + e.__tn, pg: e.pg }; }); }
  return bbSportyJson(body, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */

/* Design: a game saved under an older number is matched to its SportyBet number by its teams and start, so it can be booked. */
var SRM_STOP = { basket: 1, basketball: 1, basquete: 1, basquet: 1, baloncesto: 1, pallacanestro: 1, bc: 1, bk: 1, kk: 1, cb: 1, cd: 1, club: 1, the: 1, de: 1, del: 1, da: 1, do: 1, la: 1, le: 1, fc: 1, sc: 1, ac: 1, as: 1, ca: 1, ec: 1, sk: 1, ks: 1, mks: 1, hc: 1, ehc: 1, hk: 1, team: 1, university: 1, univ: 1, of: 1, and: 1, sport: 1, sports: 1, sportiva: 0, ice: 1, hockey: 1 };
