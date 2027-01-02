/* PART of new-worker.js. */
async function ihBookTranslated(request, env) {
  /* Design: a selection may carry the names and the start of its game. A number that is not SportyBet's own (one from before 30 December 2026) is then found by them, and never sent to SportyBet as it is:
     SportyBet refuses the whole slip for one such number. */
  const byTeams = function (s) { const start = Number(s && s.start), h = String(s && s.home || ""), a = String(s && s.away || ""); return h && a && start > 0 ? sridResolve(env, SRID_SPORT, h, a, start, 10 * 60e3).catch(function () { return null; }) : null; };
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return bbSportyBookRoute(request, env);
  let body = null; const slip = await readSlip(request, 65536).catch(function () { return ""; }); if (slip === null) return bbBookJson({ error: "body_too_large" }, 413);
  request = new Request(request.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: slip });
  try { body = JSON.parse(slip); } catch (_e) { return bbSportyBookRoute(request, env); }
  if (!body || !Array.isArray(body.selections) || body.selections.length > MAX_BOOK_SELECTIONS) return bbSportyBookRoute(request, env);
  const keep = [], dropped = [], cache = {}; let changed = 0;
  for (const sel0 of body.selections) {
    const sel = Object.assign({}, sel0); if ("home" in sel || "away" in sel || "start" in sel) { delete sel.home; delete sel.away; delete sel.start; changed++; }
    if (IH_BOOK_MARKET[String(sel.marketId)]) { sel.marketId = IH_BOOK_MARKET[String(sel.marketId)]; changed++; }
    const oc = (IH_BOOK_OUTCOME[String(sel.marketId)] || {})[String(sel.outcomeId)]; if (oc) { sel.outcomeId = oc; changed++; }
    sel.specifier = String(sel.specifier || "").replace(/&/g, "|").replace(/\|+$/, "");
    if (!IH_BOOK_CATALOGUE[String(sel.marketId)] || !/(?:^|\|)(?:total|hcp)=[+-]?\d+(?:\.\d+)?(?:$|\|)/.test(sel.specifier)) {
      dropped.push({ eventId: String(sel.eventId), reason: "not a SportyBet catalogue main market/line" }); changed++; continue; }
    if ("sr" in sel) { const own = sel.sr === true; delete sel.sr; changed++; if (own) { keep.push(sel); continue; } }
    const m = /(\d{1,12})$/.exec(String(sel.eventId || ""));
    if (!m) { keep.push(sel); continue; }
    const id = m[1];
    if (!(id in cache)) {
      /* a number of the three bookmakers goes as it is; an older number of the same game is changed into it; else the game is found by its teams. The numbers a game was saved under before
         30 December 2026 lie under 50 million: SportyBet does not know them, and refuses the whole slip for one of them */
      const known = (await ihGames(env).catch(function () { return { games: [] }; })).games.some(function (g) { return g.id === id; }), other = known ? "" : sridMapGet(await sridMapLoad(env).catch(function () { return null; }), id);
      const to = known ? "keep" : other ? other : await byTeams(sel0) || (Number(id) < 5e7 ? "drop" : "keep");
      cache[id] = to;
    }
    if (cache[id] === "keep") keep.push(sel);
    else if (cache[id] === "drop") dropped.push({ eventId: String(sel.eventId), reason: "no SportyBet number found for this game" });
    else { sel.eventId = cache[id]; keep.push(sel); changed++; }
  }
  if (!keep.length) return bbSportyJson({ ok: false, error: dropped.some(function (d) { return /catalogue/.test(d.reason); }) ? "selection_not_found" : "no_sportybet_id", bizCode: 19000, reason: "selection_not_found", detail: "None of these games has a SportyBet catalogue selection yet.", dropped: dropped }, 422, BB_SPORTY_CORS);
  /* what SportyBet said is kept, so a refusal can be explained (worker/book-log.js); our own queue's no is not SportyBet's */
  const note = async function (res) { try { const said = await res.clone().json(); if (said && (said.ok === true || said.bizCode != null)) await bookNote(env.BRAIN_BUCKET, "ih-books/v1/book-log.json", keep, said); } catch (_n) {} return res; };
  if (!changed && !dropped.length) return note(await bbSportyBookRoute(request, env));
  const res = await note(await bbSportyBookRoute(new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(Object.assign({}, body, { selections: keep })) }), env));
  try { const js = await res.clone().json(); js.dropped = dropped; js.translated = changed; const h = new Headers(res.headers); h.delete("Content-Length"); return new Response(JSON.stringify(js), { status: res.status, headers: h }); } catch (_e) { return res; }
}

/* LOCKED INPUT ihsReadAt: owner order, do not change. */
function ihsReadAt(idx, e) { return Number(e && e.pgAt) || Number(idx && idx.pageAt && e && idx.pageAt[e.pg]) || Number(idx && idx.at) || 0; }
/* END LOCKED INPUT */
