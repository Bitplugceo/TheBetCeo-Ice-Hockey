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
