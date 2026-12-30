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






var BB_MAINT_KEY = "maintenance/v1/flag.json";
var BB_MAINT_SCHEMA = "bb-maintenance-v1";
var BB_INV_SAFETY_CAP = 1000000;
function bbMaintTimingSafeEq(a, b) {
  const ab = String(a == null ? "" : a), bb = String(b == null ? "" : b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab.charCodeAt(i) ^ bb.charCodeAt(i);
  return diff === 0;
}
function bbAdminTokenOk(provided, expected) {
  return bbMaintTimingSafeEq(provided, expected);
}
function bbAdminAuth(request, env) {
  const expected = env && env.BB_ADMIN_TOKEN ? String(env.BB_ADMIN_TOKEN).trim() : "";
  if (!expected) return { ok: false, reason: "admin_token_not_configured" };
  let provided = request && request.headers ? request.headers.get("X-Admin-Token") : null;
  if (!provided) {
    const auth = request.headers.get("Authorization") || "";
    provided = /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, "").trim() : null;
  }
  if (!provided) return { ok: false, reason: "admin_token_missing" };
  return bbAdminTokenOk(provided, expected) ? { ok: true } : { ok: false, reason: "admin_token_invalid" };
}
function bbMaintParseFlagText(text) {
  if (text == null) return { state: "unavailable", reason: "flag_missing" };
  let j = null;
  try { j = JSON.parse(text); } catch (_e) { return { state: "unavailable", reason: "flag_malformed" }; }
  if (!j || typeof j !== "object" || Array.isArray(j)) return { state: "unavailable", reason: "flag_malformed" };
  if (j.schema !== BB_MAINT_SCHEMA) return { state: "unavailable", reason: "flag_schema_unknown", foundSchema: j.schema == null ? null : String(j.schema).slice(0, 60), on: !!j.enabled };
  if (typeof j.enabled !== "boolean") return { state: "unavailable", reason: "flag_enabled_invalid" };
  return j.enabled ? { state: "frozen", flag: j } : { state: "disabled", flag: j };
}
async function bbMaintRead(env, look) {
  if (!env || !env.BRAIN_BUCKET) return { state: "unavailable", reason: "no_bucket" };
  let text = null, etag = null;
  try {
    const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY);
    text = o ? await o.text() : null; etag = o && o.etag;
  } catch (e) {
    return { state: "unavailable", reason: "flag_read_failed", error: String(e && e.message || e) };
  }
  if (text == null && look) return { state: "unavailable", reason: "flag_missing" };
  if (text == null) {
    const seed = { schema: BB_MAINT_SCHEMA, enabled: false, reason: "bootstrap: fresh bucket seeded with the default disabled flag so writers are never permanently blocked (an owner freeze is always an existing written object, so absence can never mask one)", at: Date.now(), by: "bootstrap" };
    try {
      if (await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(seed), { onlyIf: { etagDoesNotMatch: "*" } }) === null) {
        const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY); return o ? bbMaintParseFlagText(await o.text()) : { state: "unavailable", reason: "flag_missing" };
      }
    } catch (_eSeed) {
      return { state: "unavailable", reason: "flag_missing_seed_failed" };
    }
    return { state: "disabled", flag: seed, bootstrapped: true };
  }
  const parsed = bbMaintParseFlagText(text);
  if (!look && parsed.state === "unavailable" && parsed.reason === "flag_schema_unknown" && !parsed.on) {
    const healed = { schema: BB_MAINT_SCHEMA, enabled: false, reason: "self-heal: unrecognised flag schema replaced with the default disabled flag (original backed up)", at: Date.now(), by: "self-heal" };
    try {
      await env.BRAIN_BUCKET.put("maintenance/v1/flag.unrecognised-" + Date.now() + ".json", text);
      if (await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(healed), etag ? { onlyIf: { etagMatches: etag } } : undefined) === null) {
        const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY); return o ? bbMaintParseFlagText(await o.text()) : { state: "unavailable", reason: "flag_missing" };
      }
    } catch (_eHeal) {
      return { state: "unavailable", reason: "flag_schema_unknown_heal_failed", foundSchema: parsed.foundSchema || null };
    }
    return { state: "disabled", flag: healed, healed: true, healedFrom: parsed.foundSchema || null };
  }
  return parsed;
}
function bbMaintBlockedPayload(scope, state, reason) {
  const code = state === "frozen" ? "maintenance_freeze" : "maintenance_state_unavailable";
  const base = code === "maintenance_freeze" ? "Data writers and cloud restore are frozen by the owner (Phase C1)." : "Maintenance state could not be verified; writers stay blocked (fail closed).";
  const detail = reason ? base + " [" + String(reason).slice(0, 80) + "]" : base;
  return { ok: false, error: code, detail: detail, scope: String(scope || "sync"), at: Date.now() };
}
function bbMaintBlockedResponse(scope, state, reason) {
  return jsonResponse(Object.assign({ v: 2 }, bbMaintBlockedPayload(scope, state, reason)), 503, TRACKER_NO_STORE_HEADERS);
}
async function bbMaintGate(env, scope) {
  const m = await bbMaintRead(env);
  if (m.state === "disabled") return null;
  return bbMaintBlockedResponse(scope, m.state, m.reason);
}
async function bbMaintNoteFrozenTick(kind, state) {
  return { kind: kind, state: state, at: Date.now() };
}
async function bbMaintRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET, POST" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  if (request.method === "GET") {
    const m = await bbMaintRead(env, true);
    return jsonResponse({ ok: true, maintenance: { state: m.state, reason: m.flag && m.flag.reason || null, at: m.flag && m.flag.at || null, schema: m.flag && m.flag.schema || null }, unverifiable: m.state === "unavailable" ? { reason: m.reason, foundSchema: m.foundSchema || null } : null, flagKey: BB_MAINT_KEY }, 200);
  }
  if (request.method !== "POST")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  let body = null;
  try { body = await request.json(); } catch (_e) { body = null; }
  if (!body || typeof body !== "object" || typeof body.enabled !== "boolean")
    return jsonResponse({ ok: false, error: "bad_request", detail: "POST { enabled: true|false, reason } with the X-Admin-Token header" }, 400);
  const flag = { schema: BB_MAINT_SCHEMA, enabled: body.enabled, reason: String(body.reason || (body.enabled ? "Phase C1 owner-authorized writer freeze" : "Owner-authenticated resume")), at: Date.now(), by: "owner-authenticated" };
  try {
    await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(flag));
  } catch (e) {
    return jsonResponse({ ok: false, error: "flag_write_failed", detail: String(e && e.message || e) }, 500);
  }
  return jsonResponse({ ok: true, maintenance: { state: body.enabled ? "frozen" : "disabled", reason: flag.reason, at: flag.at, schema: flag.schema } }, 200);
}
function bbInventoryNamespaceOf(key) {
  const k = String(key || "");
  const first = k.indexOf("/");
  if (first === -1) return "(root)";
  const top = k.slice(0, first + 1);
  if (top === "kv/") {
    const rest = k.slice(first + 1);
    if (rest.startsWith("tk3:")) return "kv/tk3:{user}";
    if (rest.startsWith("tracker_state_v2:")) return "kv/tracker_state_v2:{user}";
    const slash = rest.indexOf("/");
    return "kv/" + (slash === -1 ? rest : rest.slice(0, slash));
  }
  if (top === "hist/" || top === "learn/") {
    const rest = k.slice(first + 1);
    const uEnd = rest.indexOf("/");
    if (uEnd === -1) return top + "{user}";
    return top + "{user}/" + rest.slice(uEnd + 1).split("/")[0];
  }
  if (top === "evidence/") {
    const rest = k.slice(first + 1), uEnd = rest.indexOf("/");
    return uEnd === -1 ? "evidence/{user}" : "evidence/{user}/" + rest.slice(uEnd + 1).split("/")[0];
  }
  if (top === "maintenance/") return "maintenance/";
  const rest = k.slice(first + 1);
  const second = rest.indexOf("/");
  return top + (second === -1 ? "(objects)" : rest.slice(0, second) + "/");
}
function bbRedactKeyForViewer(key, viewerUser) {
  const k = String(key || "");
  const tk3 = k.match(/^kv\/tk3:([^:]+):(.*)$/);
  if (tk3) return tk3[1] === viewerUser ? k : "kv/tk3:<other-user>:<redacted>";
  const tsv2 = k.match(/^kv\/tracker_state_v2:(.+)$/);
  if (tsv2) return tsv2[1] === viewerUser ? k : "kv/tracker_state_v2:<other-user>";
  const lu = k.match(/^(?:hist|learn|evidence)\/([^/]+)\/(.*)$/);
  if (lu) return lu[1] === viewerUser ? k : k.slice(0, k.indexOf("/") + 1) + "<other-user>/" + lu[2];
  return k;
}
function bbInventoryClassify(ns) {
  const userScoped = ns.startsWith("hist/") || ns.startsWith("learn/") || ns.startsWith("evidence/") || ns.startsWith("kv/tk3:") || ns.startsWith("kv/tracker_state_v2:");
  const operational = ns === "maintenance/";
  return {
    scope: userScoped ? "user-scoped" : operational ? "operational" : "shared-or-provider",
    dataCategory: ns.startsWith("evidence/") ? "evidence reports" : ns.startsWith("learn/") ? "learning batches/twins/settlement acks" : ns.startsWith("hist/") ? "historical ledger, repair, samples, pick backups" : ns.startsWith("kv/tk3:") ? "tracker cloud-sync state" : ns.startsWith("kv/tracker_state_v2:") ? "tracker state (legacy pointer)" : ns.startsWith("sporty/") || ns.startsWith("cloudbet/") || ns.startsWith("srget/") ? "provider response cache (shared)" : operational ? "maintenance flag" : "unclassified",
    deletableSafely: userScoped ? "candidate (pending director authorization)" : operational ? "keep (operational)" : "DO NOT DELETE (shared/unverified)"
  };
}
function bbInventorySummarize(keys) {
  const groups = new Map;
  for (const k of keys) {
    const ns = bbInventoryNamespaceOf(k);
    const g = groups.get(ns) || Object.assign({ namespace: ns, objects: 0 }, bbInventoryClassify(ns));
    g.objects++;
    groups.set(ns, g);
  }
  return Array.from(groups.values()).sort((a, b) => a.namespace.localeCompare(b.namespace));
}
async function bbInventoryListAll(bucket, prefix, cap) {
  const keys = [];
  let cursor = undefined, pages = 0, truncated = false;
  do {
    const l = await bucket.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    pages++;
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
    if (cap && keys.length >= cap) { truncated = !!cursor || keys.length > cap; keys.length = cap; break; }
  } while (cursor);
  return { keys: keys, pages: pages, truncated: truncated, cap: cap || null };
}
