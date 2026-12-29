import "./no-pin-open.mjs";
/* /learn-sync/v1 (IH-LEARN-SYNC-V1): the learner ledger's home on the server. Uploads are kept per record id, listed
   with the time each was written, read back 40 at a time; a deleted record becomes a tombstone that is never stored
   again; records older than 120 days are refused and removed. Synthetic records only.
   Run: node tests/learn-sync.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
function fakeR2() {
  const m = new Map(), at = new Map();
  return {
    m, at,
    get: async (k) => (m.has(k) ? { text: async () => m.get(k), body: m.get(k), uploaded: new Date(at.get(k)) } : null),
    put: async (k, v) => { m.set(k, String(v)); at.set(k, Date.now()); },
    delete: async (ks) => { (Array.isArray(ks) ? ks : [ks]).forEach((k) => { m.delete(k); at.delete(k); }); },
    list: async ({ prefix, limit }) => ({ objects: Array.from(m.keys()).filter((k) => k.startsWith(prefix)).sort().slice(0, limit || 1000).map((k) => ({ key: k, uploaded: new Date(at.get(k)) })), truncated: false })
  };
}
const U = "ihUserKey_0001";
const call = async (env, path, init) => { const i = Object.assign({}, init || {}); i.headers = Object.assign({ "X-Engine-User": U }, i.headers || {}); const r = await W.fetch(new Request("https://ih.local" + path, i), env, { waitUntil() {} }); let b = null; try { b = await r.clone().json(); } catch (_e) {} return { status: r.status, body: b }; };
const post = (env, sub, body) => call(env, "/learn-sync/v1/" + sub, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const now = Date.now();
const rec = (id, o) => Object.assign({ id, league: "NHL", eventId: "sr:" + id, eventDateMs: now - 3600e3, capturedAtMs: now - 7200e3, markets: [{ marketKey: "ft", line: 5.5, side: "OVER", result: null }] }, o || {});

{
  const env = { BRAIN_BUCKET: fakeR2() };
  const h = await call(env, "/ih/health"); ok(h.body && h.body.caps && h.body.caps.learnSync === true, "health says learnSync");
  const nu = await W.fetch(new Request("https://ih.local/learn-sync/v1/batches?list=1"), env, { waitUntil() {} }); ok(nu.status === 400, "no user: 400");
  const r = await post(env, "batches", { rows: [rec("a1"), rec("a2"), rec("../x"), rec("old1", { eventDateMs: now - 130 * 86400e3, capturedAtMs: now - 130 * 86400e3 })] });
  ok(r.status === 200 && r.body.stored === 2 && r.body.skipped === 2, "2 stored, bad id + 130-day-old refused: " + JSON.stringify(r.body));
  ok(env.BRAIN_BUCKET.m.has("learn/" + U + "/b/a1"), "stored at learn/<user>/b/<id>");
  const l = await call(env, "/learn-sync/v1/batches?list=1&meta=1");
  ok(l.body.ok && l.body.ids.join() === "a1,a2" && l.body.up.a1 > 0, "list with write times: " + JSON.stringify(l.body));
  const g = await call(env, "/learn-sync/v1/batches?ids=a1,a2,zz");
  ok(g.body.rows.length === 2 && g.body.rows[0].markets[0].line === 5.5, "read back by id");
  /* a settled copy replaces the stored one */
  await post(env, "batches", { rows: [rec("a1", { markets: [{ marketKey: "ft", line: 5.5, side: "OVER", result: "WIN" }] })] });
  const g2 = await call(env, "/learn-sync/v1/batches?ids=a1"); ok(g2.body.rows[0].markets[0].result === "WIN", "newer copy kept");
  /* delete -> tombstone -> never stored again */
  const d = await post(env, "delete", { ids: ["a2"] }); ok(d.body.ok && d.body.deleted === 1, "delete ok");
  const r2 = await post(env, "batches", { rows: [rec("a2")] }); ok(r2.body.stored === 0 && r2.body.skipped === 1, "deleted record refused on re-upload");
  const l2 = await call(env, "/learn-sync/v1/batches?list=1"); ok(l2.body.ids.join() === "a1" && l2.body.tombs.indexOf("a2") >= 0, "list drops it and lists the tombstone");
  /* 120-day retirement of stored records */
  env.BRAIN_BUCKET.at.set("learn/" + U + "/b/a1", now - 121 * 86400e3);
  const l3 = await call(env, "/learn-sync/v1/batches?list=1"); ok(l3.body.ids.length === 0 && l3.body.retiredNow === 1 && !env.BRAIN_BUCKET.m.has("learn/" + U + "/b/a1"), "record older than 120 days removed");
  const many = await post(env, "batches", { rows: Array.from({ length: 201 }, (_, i) => rec("m" + i)) }); ok(many.status === 400, "more than 200 rows refused");
  const big = await call(env, "/learn-sync/v1/batches", { method: "POST", headers: { "Content-Type": "application/json" }, body: "x".repeat(1600 * 1024) }); ok(big.status === 413, "oversized body refused");
  const other = await W.fetch(new Request("https://ih.local/learn-sync/v1/batches?ids=a1", { headers: { "X-Engine-User": "someoneElse_01" } }), env, { waitUntil() {} });
  ok((await other.json()).rows.length === 0, "another user key sees nothing");
}
{ /* PIN set: the lock gate covers these routes too */
  const env = { BRAIN_BUCKET: fakeR2(), BB_ENGINE_PIN: "4821" };
  const r = await post(env, "batches", { rows: [rec("p1")] }); ok(r.status === 401, "no token: refused (" + r.status + ")");
  const u = await call(env, "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pin: "4821" }) });
  const r2 = await call(env, "/learn-sync/v1/batches", { method: "POST", headers: { "Content-Type": "application/json", "X-Engine-Proxy-Token": u.body.token }, body: JSON.stringify({ rows: [rec("p1")] }) });
  ok(r2.status === 200 && r2.body.stored === 1, "with token: stored");
}
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
