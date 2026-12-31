/* PART of new-worker.js. */

var BB_EVIDENCE_PREFIX = "evidence/v1/";
var BB_EVIDENCE_MAX_BYTES = 4 * 1024 * 1024;
async function bbEvidenceRoute(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const _mEv = await bbMaintRead(env);
  if (_mEv.state !== "disabled") return learnJson(Object.assign({ v: 1 }, bbMaintBlockedPayload("evidence", _mEv.state)), 503);
  const base = BB_EVIDENCE_PREFIX + userKey + "/";
  if (url.pathname === "/evidence/v1/promotions") {
    if (request.method !== "GET") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
    const pobj = await env.BRAIN_BUCKET.get(base + "promotions.json");
    if (!pobj) return learnJson({ ok: true, v: 1, promotions: null });
    const ptext = await pobj.text();
    if (!tk3Whole(ptext, false)) return learnJson({ ok: false, v: 1, error: "evidence_unreadable", retryable: true }, 503);
    return new Response('{"ok":true,"v":1,"promotions":' + ptext + "}", {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS }
    });
  }
  if (request.method === "GET") {
    const obj = await env.BRAIN_BUCKET.get(base + "latest.json");
    if (!obj) return learnJson({ ok: true, v: 1, report: null });
    const text = await obj.text();
    if (!tk3Whole(text, false)) return learnJson({ ok: false, v: 1, error: "evidence_unreadable", retryable: true }, 503);
    return new Response('{"ok":true,"v":1,"report":' + text + "}", {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS }
    });
  }
  if (request.method === "POST" || request.method === "PUT") {
    const len = Number(request.headers.get("Content-Length") || 0);
    if (len > BB_EVIDENCE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_MAX_BYTES }, 413);
    const text = await request.text();
    if (bytesOf(text) > BB_EVIDENCE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_MAX_BYTES }, 413);
    let report = null;
    try { report = JSON.parse(text); } catch (_e) { report = null; }
    if (!report || typeof report !== "object" || !/^bb-evidence-v\d/.test(String(report.engine || "")) || !(Number(report.generatedAtMs) > 0) || !report.coverage)
      return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    if (Number(report.generatedAtMs) > Date.now() + 36e5) return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    if (Number(report.generatedAtMs) > Date.now() + 36e5) return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    let histKey = base + "history/" + Math.floor(Number(report.generatedAtMs)) + ".json";
    const prior = await env.BRAIN_BUCKET.head(histKey);
    if (!prior) await env.BRAIN_BUCKET.put(histKey, text, { httpMetadata: { contentType: "application/json" } });
    else {
      const old = await env.BRAIN_BUCKET.get(histKey);
      if ((old ? await old.text() : null) !== text) {
        const stem = histKey.slice(0, -5) + "-" + Date.now();
        for (let n = 0; ; n++) { histKey = stem + (n ? "-" + n : "") + ".json"; if (!(await env.BRAIN_BUCKET.head(histKey))) break; }
        await env.BRAIN_BUCKET.put(histKey, text, { httpMetadata: { contentType: "application/json" } });
      }
    }
    const now = await env.BRAIN_BUCKET.get(base + "latest.json");
    let newest = 0; if (now) { try { newest = Number(JSON.parse(await now.text()).generatedAtMs) || 0; } catch (_l) { newest = 0; } }
    if (newest > Date.now() + 36e5) newest = 0; /* a report from the future (a clock that ran ahead) stops nothing */
    const late = Number(report.generatedAtMs) < newest; /* a report that comes in late goes to the past ones, it does not replace a newer one */
    if (!late) await env.BRAIN_BUCKET.put(base + "latest.json", text, { httpMetadata: { contentType: "application/json" } });
    let promotionsStored = false;
    if (!late && report.promotions && typeof report.promotions === "object" && report.promotions.v === 1 && report.promotions.entries && typeof report.promotions.entries === "object") {
      await env.BRAIN_BUCKET.put(base + "promotions.json", JSON.stringify(report.promotions), { httpMetadata: { contentType: "application/json" } });
      promotionsStored = true;
    }
    return learnJson({ ok: true, v: 1, stored: true, bytes: text.length, historyKey: histKey.slice(base.length), historyExisted: !!prior, promotionsStored: promotionsStored });
  }
  return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
}






