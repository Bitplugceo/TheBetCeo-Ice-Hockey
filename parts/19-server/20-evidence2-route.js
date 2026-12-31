/* PART of new-worker.js. */
/* Batch 2 evidence (owner approved all 22, 2026-12-31): recording only from
   copies/payloads already read, zero added upstream requests, counts only in
   every answer, no price shown. POST /evidence/v2/predictions stores
   immutable prediction rows (server-validated receipts, append-only CAS);
   GET /evidence/v2/report?day=YYYY-MM-DD returns the counts-only report.
   The lock gate in the dispatcher runs before this route. */
import { evidencePass, evidenceReport, recordPredictionEvidence } from "./worker/evidence-pass.js";

async function ihEvidence2Route(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return jsonResponse({ ok: false, v: 2, error: "no_bucket" }, 503);
  const _m = await bbMaintRead(env);
  if (_m.state !== "disabled") return jsonResponse(Object.assign({ v: 2 }, bbMaintBlockedPayload("evidence", _m.state)), 503);
  if (url.pathname === "/evidence/v2/report") {
    if (request.method !== "GET") return jsonResponse({ ok: false, v: 2, error: "method_not_allowed" }, 405);
    const report = await evidenceReport(env, url.searchParams.get("day"));
    return jsonResponse({ ok: true, v: 2, report: report || null }, 200, { "Cache-Control": "no-store" });
  }
  if (url.pathname === "/evidence/v2/predictions") {
    if (request.method !== "POST") return jsonResponse({ ok: false, v: 2, error: "method_not_allowed" }, 405);
    const text = await request.text();
    if (bytesOf(text) > 1024 * 1024) return jsonResponse({ ok: false, v: 2, error: "body_too_large" }, 413);
    let body = null;
    try { body = JSON.parse(text); } catch (_e) { body = null; }
    if (!body || !Array.isArray(body.records)) return jsonResponse({ ok: false, v: 2, error: "bad_records" }, 400);
    const out = await recordPredictionEvidence(env, body.records);
    return jsonResponse(Object.assign({ ok: true, v: 2 }, out), 200, { "Cache-Control": "no-store" });
  }
  return jsonResponse({ ok: false, v: 2, error: "not_found" }, 404);
}

/* SportyBet page already read by ihsRefresh: fixtures, its own copies and the
   raw payload shape go to the evidence pass. Nothing is fetched here. */
function ihEvidence2SportyInput(read) {
  let body = null;
  try { body = JSON.parse(String(read && read.text || "")); } catch (_e) { return null; }
  const at = Number(read.at) || Date.now(), copies = [], fixtures = [];
  for (const t of ihsTours(body)) {
    for (const e of (t && Array.isArray(t.events) ? t.events : [])) {
      const r = ihsEvent(e, t);
      if (!r || r.skip || !r.ev) continue;
      const id = (/(?:sr:match:)?(\d{1,12})$/.exec(r.ev.eventId) || [])[1] || r.ev.eventId;
      const copy = sportyCopy(r.ev, at);
      copy.id = id; copy.league = r.ev.__tn; copy.cat = r.ev.__tcat; copy.quoteAt = null;
      copies.push(copy);
      fixtures.push({ id: id, start: r.ev.estimateStartTime, league: r.ev.__tn, cat: r.ev.__tcat,
        tid: r.ev.__tid, home: r.ev.homeTeamName, away: r.ev.awayTeamName });
    }
  }
  return { copies: copies, fixtures: fixtures, payloads: [body] };
}
async function ihEvidence2Tick(env, input, now) {
  try { return await evidencePass(env, input, now); }
  catch (e) { return { ok: false, error: String(e && e.message || e).slice(0, 160) }; }
}
