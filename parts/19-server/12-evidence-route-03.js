/* PART of new-worker.js. */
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
    dataCategory: ns.startsWith("evidence/") ? "evidence reports" : ns.startsWith("learn/") ? "learning batches/twins/settlement acks" : ns.startsWith("hist/") ? "historical ledger, repair, samples, pick backups" : ns.startsWith("kv/tk3:") ? "tracker cloud-sync state" : ns.startsWith("kv/tracker_state_v2:") ? "tracker state (legacy pointer)" : ns.startsWith("sporty/") || ns.startsWith("srget/") ? "provider response cache (shared)" : operational ? "maintenance flag" : "unclassified",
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
