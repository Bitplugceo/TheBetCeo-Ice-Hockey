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
