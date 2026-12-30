/* PART of new-worker.js. */
/* LOCKED INPUT ihsMerge: owner order, do not change. */
function ihsMerge(prev, body, pageNum, at, size) {
  const d = body && body.data, tours = ihsTours(body), asked = size || IHS_PAGE, raw = ihsRawCount(body), totalNum = Number(d && d.totalNum) || raw;
  const pageSize = pageNum === 1 && raw > 0 && raw < asked && raw < totalNum ? raw : asked, nPages = Math.max(1, Math.ceil(totalNum / pageSize));
  const old = prev && prev.v === 1 && prev.pageAt && (prev.pageSize || IHS_PAGE) === pageSize ? prev : null, pageAt = {}, skipped = {}, byId = new Map();
  if (old) Object.keys(old.pageAt).forEach(function (pg) { if (+pg !== pageNum && +pg <= nPages && at - old.pageAt[pg] <= IHS_PAGE_KEEP_MS) pageAt[pg] = old.pageAt[pg]; });
  pageAt[pageNum] = at;
  if (old) (old.events || []).forEach(function (e) { if ((e.pgAt || pageAt[e.pg]) && e.pg !== pageNum && e.estimateStartTime > at && soonYoung(e.pgAt || old.pageAt[e.pg], e.estimateStartTime, at)) byId.set(e.eventId, e); });
  tours.forEach(function (t) { (t && Array.isArray(t.events) ? t.events : []).forEach(function (e) { const r = ihsEvent(e, t); if (r.skip) { skipped[r.skip] = (skipped[r.skip] || 0) + 1; return; } r.ev.pg = pageNum; byId.set(r.ev.eventId, r.ev); }); });
  const events = Array.from(byId.values()).sort(function (x, y) { return x.estimateStartTime - y.estimateStartTime || (x.eventId < y.eventId ? -1 : 1); });
  const times = Object.values(pageAt), have = Object.keys(pageAt).length;
  return { ok: true, v: 1, at: Math.min.apply(null, times), newestAt: Math.max.apply(null, times), n: events.length, pages: have, nPages: nPages, pageSize: pageSize, totalNum: totalNum, pageAt: pageAt, soonAt: old && old.soonAt || null,
    partial: have < nPages, next: pageNum >= nPages ? 1 : pageNum + 1, skipped: skipped, events: events };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsMergeSoon: owner order, do not change. */
/* Design: the games of the next hours take the place of their older copies and carry their own time (pgAt); every other game stays as it was read, and so do the times of the pages */
function ihsMergeSoon(prev, body, answer, at) {
  const byId = new Map(), skipped = Object.assign({}, prev.skipped);
  (prev.events || []).forEach(function (e) { if (e.estimateStartTime > at && soonYoung(e.pgAt || prev.pageAt[e.pg], e.estimateStartTime, at) && !soonGone(answer, e.estimateStartTime, at)) byId.set(e.eventId, e); });
  ihsTours(body).forEach(function (t) { (t && Array.isArray(t.events) ? t.events : []).forEach(function (e) { const r = ihsEvent(e, t); if (r.skip || !(r.ev.estimateStartTime > at)) return; r.ev.pg = SOON; r.ev.pgAt = at; byId.set(r.ev.eventId, r.ev); }); });
  const events = Array.from(byId.values()).sort(function (x, y) { return x.estimateStartTime - y.estimateStartTime || (x.eventId < y.eventId ? -1 : 1); });
  return Object.assign({}, prev, { newestAt: at, soonAt: at, n: events.length, skipped: skipped, events: events });
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsDue: owner order, do not change. */
/* Design: The next page is the one whose last try is the longest ago. A page SportyBet refuses goes to the back and never keeps the others waiting. */
function ihsNextPage(snap, meta) {
  const tried = (meta && meta.tried) || {}, at = (snap && snap.pageAt) || {}, last = function (p) { return Math.max(tried[p] || 0, at[p] || 0); };
  let best = 1; for (let p = 2; p <= ((snap && snap.nPages) || 1); p++) if (last(p) < last(best)) best = p;
  return best;
}
function ihsOldest(snap, meta) { const p = ihsNextPage(snap, meta); return Math.max(meta && meta.tried && meta.tried[p] || 0, snap && snap.pageAt && snap.pageAt[p] || 0); }
function ihsDue(snap, meta, now) {
  meta = meta || {};
  if (Number(meta.pausedUntil) > now) return { due: false, why: "paused" };
  if (Number(meta.lastAt) && now - Number(meta.lastAt) < IHS_GAP_MS - 30e3) return { due: false, why: "gap" };
  if (!snap || !snap.pageAt || snap.partial) return { due: true, page: ihsNextPage(snap, meta) };
  const times = Object.values(snap.pageAt).map(function (v) { return v == null || v === "" || typeof v === "boolean" ? NaN : Number(v); });
  if (times.length < (snap.nPages || 1) || times.some(function (v) { return !Number.isFinite(v); })) return { due: true, page: ihsNextPage(snap, meta) };
  /* as many reads as when every page is read once in 30 minutes */
  if (soonMay(snap.nPages, meta, now)) return now - Math.max(Math.max.apply(null, times), Number(snap.soonAt) || 0) < IHS_RENEW_MS / snap.nPages - 30e3 ? { due: false, why: "fresh" } : { due: true, page: soonNext(snap.nPages, meta, ihsOldest(snap, meta), now) ? SOON : ihsNextPage(snap, meta) };
  return now - Math.min.apply(null, times) >= IHS_RENEW_MS - 30e3 ? { due: true, page: ihsNextPage(snap, meta) } : { due: false, why: "fresh" };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsBucket: owner order, do not change. */
function ihsBucket(eventId) { const m = /(\d+)$/.exec(String(eventId || "")); return m ? Number(m[1].slice(-6)) % IHS_BUCKETS : 0; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsFiles: owner order, do not change. */
function ihsFiles(snap, now) {
  const files = {}, ev = (snap.events || []).filter(function (e) { return e.estimateStartTime > now; }), pages = Math.max(1, Math.ceil(ev.length / IHS_PAGE));
  for (let p = 1; p <= pages; p++) {
    const slice = ev.slice((p - 1) * IHS_PAGE, p * IHS_PAGE), byT = {};
    slice.forEach(function (e) { const k = [e.__tid || "", e.__tn || "", e.__tcat || ""].join("|"); (byT[k] = byT[k] || { id: e.__tid, name: e.__tn, category: { id: e.sport.category.id, name: e.__tcat }, sport: { id: IHS_SPORT, name: "Ice Hockey" }, events: [] }).events.push(e); });
    files["list-" + p + ".json"] = { page: p, pageSize: IHS_PAGE, totalNum: ev.length, eventCount: slice.length, hasMore: p < pages, endOfData: p >= pages, events: slice, data: { tournaments: Object.values(byT) } };
  }
  const buckets = {}; for (let b = 0; b < IHS_BUCKETS; b++) buckets[b] = {};
  ev.forEach(function (e) { buckets[ihsBucket(e.eventId)][e.eventId] = e; });
  for (let b = 0; b < IHS_BUCKETS; b++) files["ev-" + b + ".json"] = buckets[b];
  const ids = {}; ev.forEach(function (e) { (e.markets || []).forEach(function (m) { const k = m.id; const x = ids[k] || (ids[k] = { id: k, desc: m.desc, n: 0, specifier: m.specifier, outcomes: m.outcomes.map(function (o) { return o.id + ":" + o.desc; }) }); x.n++; }); });
  files["index.json"] = { at: snap.at, newestAt: snap.newestAt, n: ev.length, pages: pages, nPages: snap.nPages, pageAt: snap.pageAt, soonAt: snap.soonAt || null, partial: snap.partial, totalNum: snap.totalNum, marketIds: Object.values(ids) };
  return files;
}
/* END LOCKED INPUT */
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
var SRM_GENERIC = { state: 1, st: 1, saint: 1, sankt: 1, san: 1, santa: 1, santo: 1, sao: 1, los: 1, las: 1, el: 1, new: 1, city: 1, north: 1, south: 1, east: 1, west: 1, central: 1, northern: 1, southern: 1, eastern: 1, western: 1, upper: 1, lower: 1, united: 1, real: 1, sporting: 1, athletic: 1, atletico: 1, atletica: 1, tech: 1, am: 1, college: 1, academy: 1, akademija: 1, academia: 1, cal: 1, union: 1, unione: 1, sportiva: 1, polisportiva: 1, women: 1, ladies: 1, jr: 1, ii: 1, iii: 1, b: 1, a: 1, m: 1, u: 1, uni: 1, uc: 1 };
/* LOCKED INPUT srmNorm: owner order, do not change. */
/* letters that do not come apart into a letter and an accent */
var SRM_LETTERS = { "ł": "l", "ø": "o", "đ": "d", "ð": "d", "æ": "ae", "œ": "oe", "ß": "ss", "þ": "th", "ı": "i" };
function srmNorm(s) { return String(s || "").toLowerCase().replace(/[łøđðæœßþı]/g, function (c) { return SRM_LETTERS[c]; }).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim(); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmWomen: owner order, do not change. */
function srmWomen(s) { return /\(w\)|\bwomen\b|\bwomens\b|\bfemenin|\bfeminin|\bladies\b|(^|\s)w$/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmYouth: owner order, do not change. */
function srmYouth(s) { var m = /\bu\s?-?(\d{2})\b/i.exec(String(s || "")); return m ? m[1] : ""; }
/* END LOCKED INPUT */
/* LOCKED INPUT srmReserve: owner order, do not change. */
function srmReserve(s) { return /(\s|^)(b|ii|2|res|reserves?|jun|juniors?)$/i.test(srmNorm(String(s || "").replace(/\(w\)/ig, " "))) || /ii/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmToks: owner order, do not change. */
function srmToks(s) { return srmNorm(String(s || "").replace(/\(w\)/ig, " ")).split(" ").filter(function (t) { return t && !SRM_STOP[t] && !/^u\d{2}$/.test(t) && t !== "w"; }); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmSim: owner order, do not change. */
function srmSim(x, y) {
  if (x === y) return 1; if (x.length < 5 || y.length < 5) return 0;
  var m = x.length, n = y.length, d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 0; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  return 1 - d[m][n] / Math.max(m, n);
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmLike: owner order, do not change. */
function srmLike(x, y) { return x === y || srmSim(x, y) >= 0.8 || (Math.min(x.length, y.length) >= 6 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmTeamScore: owner order, do not change. */
function srmTeamScore(cb, t, gw) {
  if (!t) return 0;
  var names = [t.name, t.mediumname, t.name && t.nickname ? t.name + " " + t.nickname : ""].filter(Boolean);
  if (srmWomen(cb) !== (gw === true || names.some(srmWomen))) return 0;
  if (srmYouth(cb) !== (srmYouth(t.name) || srmYouth(t.mediumname))) return 0;
  if (srmReserve(cb) !== names.some(srmReserve)) return 0;
  var a = srmToks(cb), ac = a.join(""), best = 0;
  if (!a.length) return 0;
  names.forEach(function (n) {
    var b = srmToks(n), bc = b.join("");
    if (!b.length) return;
    if (ac === bc) { best = Math.max(best, 1); return; }
    var adc = a.filter(function (x) { return !SRM_GENERIC[x]; }).join(""), bdc = b.filter(function (x) { return !SRM_GENERIC[x]; }).join("");
    if (Math.min(adc.length, bdc.length) >= 5 && (ac.indexOf(bc) >= 0 || bc.indexOf(ac) >= 0)) best = Math.max(best, 0.9);
    var ad = a.filter(function (x) { return !SRM_GENERIC[x]; }), bd = b.filter(function (x) { return !SRM_GENERIC[x]; });
    var shared = ad.filter(function (x) { return x.length >= 3 && bd.indexOf(x) >= 0; }).length, apart = false;
    if (shared && ad.length && bd.length && shared / Math.min(ad.length, bd.length) >= 0.5) {
      var aOnly = ad.filter(function (x) { return bd.indexOf(x) < 0; }), bOnly = bd.filter(function (x) { return ad.indexOf(x) < 0; });
      var plain = function (l, o) { return l.filter(function (x) { return SRM_GENERIC[x] && x.length >= 4 && o.indexOf(x) < 0; }); };
      if (!aOnly.length && bOnly.length && plain(a, b).length) { aOnly = plain(a, b); apart = true; }
      if (!bOnly.length && aOnly.length && plain(b, a).length) { bOnly = plain(b, a); apart = true; }
      var clash = aOnly.length && bOnly.length && !aOnly.some(function (x) { return bOnly.some(function (y) { return srmLike(x, y); }); });
      best = Math.max(best, clash ? (shared >= 2 ? 0.7 : 0.55) : 0.8);
    }
    var pre = ad.length && bd.length && ad.every(function (x) { return x.length < 4 || bd.some(function (y) { return srmLike(x, y); }); }) && bd.some(function (y) { return y.length >= 4 && ad.some(function (x) { return srmLike(x, y); }); });
    if (pre && !apart) best = Math.max(best, 0.65);
  });
  var ab = String(t.abbr || "").toLowerCase();
  if (ab && ab.length >= 3 && srmNorm(cb).split(" ")[0] === ab) {
    var all = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" ")), word = function (x) { return x !== ab && x.length >= 4 && !SRM_GENERIC[x]; };
    var own = srmToks(cb).filter(word), theirs = all.filter(word);
    if (!own.length || own.some(function (x) { return theirs.some(function (y) { return srmLike(x, y); }); }) || ab.length >= 4 && all.indexOf(ab) < 0) best = Math.max(best, 0.75);
  }
  /* the club name is known and the other name has an own word that fits none of its words: two different teams */
  if (best < 1 && t.nickname) {
    var words = function (l) { return l.filter(function (x) { return x.length >= 4 && !SRM_GENERIC[x] && x !== ab; }); }, mine = words(srmToks(cb)), full = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" "));
    if (mine.length && !mine.some(function (x) { return full.some(function (y) { return srmLike(x, y); }); })) best = Math.min(best, 0.55);
  }
  return best;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmFind: owner order, do not change. */
function srmFind(games, home, away, startMs) {
  var t = Number(startMs) / 1000, c = [], seen = {};
  (games || []).forEach(function (g) {
    if (!g || seen[g._id]) return; seen[g._id] = 1;
    var dt = Math.abs(Number(g._dt && g._dt.uts) - t);
    if (!(dt <= 3 * 3600)) return;
    var h = srmTeamScore(home, g.teams && g.teams.home, g.__w), a = srmTeamScore(away, g.teams && g.teams.away, g.__w);
    if (h >= 0.65 && a >= 0.65) c.push({ id: String(g._id), score: h + a - dt / 36000, h: h, a: a });
  });
  if (!c.length) return null;
  c.sort(function (x, y) { return y.score - x.score; });
  if (c.length > 1 && c[0].score - c[1].score < 0.3) return null;
  return c[0];
}
/* END LOCKED INPUT */


/* LOCKED INPUT srmFlatten: owner order, do not change. */
function srmFlatten(js) {
  var out = [];
  try {
    var list = function (x) { return Array.isArray(x) ? x.filter(function (y) { return y && typeof y === "object"; }) : []; }; /* a broken country, league or game is left out, the others stay */
    list(js.doc[0].data.sport.realcategories).forEach(function (c) { list(c.tournaments).forEach(function (t) { var w = /women|womens|femenin|feminin|ladies|\bw\b/i.test(String(t.name || "")); list(t.matches).forEach(function (m) { if (m.teams && m.teams.home && m.teams.away && m._id) { m.__w = w; out.push(m); } }); }); });
  } catch (_e) {}
  return out;
}
/* END LOCKED INPUT */
