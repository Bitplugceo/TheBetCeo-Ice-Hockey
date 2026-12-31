/* PART of new-worker.js. */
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
