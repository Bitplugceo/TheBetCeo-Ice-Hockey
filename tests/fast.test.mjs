/* /ih/fast: saved stats for fast predict. Only verified snapshots of matches not yet started are kept; saving needs
   the PIN lock token when the PIN is set; files go at kickoff; an older save never replaces a newer one.
   Run: node tests/fast.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
function fakeR2() {
  const m = new Map();
  return { m, get: async (k) => (m.has(k) ? { text: async () => m.get(k) } : null), put: async (k, v) => { m.set(k, String(v)); }, delete: async (ks) => { (Array.isArray(ks) ? ks : [ks]).forEach((k) => m.delete(k)); } };
}
const call = async (env, path, init) => { const r = await W.fetch(new Request("https://ih.local" + path, init), env, { waitUntil() {} }); let b = null; try { b = await r.clone().json(); } catch (_e) {} return { status: r.status, body: b }; };
const now = Date.now();
const snap = (id, o) => Object.assign({ v: "IH-FAST-1", id: String(id), at: now - 60e3, start: now + 3 * 3600e3, league: "ih_268", A: "Home", B: "Away", nA: 10, nB: 10, fields: { aFTScored: { v: "1,2,3" } }, verified: true }, o || {});
const post = (env, snaps, headers) => call(env, "/ih/fast", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, headers || {}), body: JSON.stringify({ snaps }) });

{ /* no PIN set: saves verified snapshots, refuses the rest */
  const env = { BRAIN_BUCKET: fakeR2() };
  const r = await post(env, [snap(1), snap(2, { verified: false }), snap(3, { start: now - 1000 }), snap(4, { at: now - 7 * 3600e3 }), snap("x5"), snap(6, { fields: null })]);
  ok(r.status === 200 && r.body.saved === 1 && r.body.refused === 5, "1 saved, 5 refused: " + JSON.stringify(r.body));
  const g = await call(env, "/ih/fast?id=1");
  ok(g.body.ok && g.body.rows["1"] && g.body.rows["1"].fields.aFTScored.v === "1,2,3", "GET ?id= returns the saved snapshot");
  const g2 = await call(env, "/ih/fast?id=2"); ok(g2.body.ok && g2.body.n === 0, "unverified snapshot not served");
  const gi = await call(env, "/ih/fast"); ok(gi.body.index && gi.body.n === 1 && gi.body.rows["1"].start > now, "index lists the match with its start");
  const bad = await call(env, "/ih/fast?id=../x"); ok(bad.status === 400, "bad id refused");
  /* an older save never replaces a newer one */
  await post(env, [snap(1, { at: now - 30e3, nA: 9 })]); await post(env, [snap(1, { at: now - 90e3, nA: 3 })]);
  const g3 = await call(env, "/ih/fast?id=1"); ok(g3.body.rows["1"].nA === 9, "newest save kept (" + g3.body.rows["1"].nA + ")");
  /* kickoff: the file and the index row go on the next save */
  const old = JSON.parse(env.BRAIN_BUCKET.m.get("ih-fast/1.json")); old.start = now - 1; env.BRAIN_BUCKET.m.set("ih-fast/1.json", JSON.stringify(old));
  const ix = JSON.parse(env.BRAIN_BUCKET.m.get("ih-fast/index.json")); ix.rows["1"].start = now - 1; env.BRAIN_BUCKET.m.set("ih-fast/index.json", JSON.stringify(ix));
  const g4 = await call(env, "/ih/fast?id=1"); ok(g4.body.n === 0, "started match not served");
  const r2 = await post(env, [snap(7)]); ok(r2.body.saved === 1 && r2.body.dropped === 1 && !env.BRAIN_BUCKET.m.has("ih-fast/1.json"), "started match's file deleted: " + JSON.stringify(r2.body));
  const big = await post(env, [snap(8, { fields: { x: { v: "9".repeat(410000) } } })]); ok(big.body.saved === 0 && big.body.refused === 1, "oversized snapshot refused");
}
{ /* PIN set: saving needs a valid lock token */
  const env = { BRAIN_BUCKET: fakeR2(), BB_ENGINE_PIN: "4821" };
  const r = await post(env, [snap(1)]); ok(r.status === 403 && r.body.error === "locked", "no token: locked (" + r.status + ")");
  const r1 = await post(env, [snap(1)], { "X-IH-Lock": "v2.9999999999999.0000" }); ok(r1.status === 403, "bad token: locked");
  const u = await call(env, "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: "4821" }) });
  ok(u.body && u.body.token, "unlock gives a token");
  const r2 = await post(env, [snap(1)], { "X-IH-Lock": u.body.token }); ok(r2.status === 200 && r2.body.saved === 1, "valid token: saved");
  const g = await call(env, "/ih/fast?id=1"); ok(g.body.n === 1, "anyone may read");
}
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
