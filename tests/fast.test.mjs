import "./no-pin-open.mjs";
/* /ih/fast: saved stats for fast predict. Only verified snapshots of matches not yet started are kept; saving needs
   the PIN lock token when the PIN is set; files go at kickoff; an older save never replaces a newer one.
   Run: node tests/fast.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
function fakeR2() {
  const m = new Map();
  /* like the real storage: the name of a version is its text, and a write that expects another version is refused */
  return { m, get: async (k) => { if (!m.has(k)) return null; const t = m.get(k); return { etag: t, text: async () => t }; }, put: async (k, v, o) => { const w = o && o.onlyIf; if (w && (w.etagMatches !== undefined && w.etagMatches !== m.get(k) || w.etagDoesNotMatch === "*" && m.has(k))) return null; m.set(k, String(v)); return { etag: String(v) }; }, delete: async (ks) => { (Array.isArray(ks) ? ks : [ks]).forEach((k) => m.delete(k)); } };
}
const call = async (env, path, init) => { const r = await W.fetch(new Request("https://ih.local" + path, init), env, { waitUntil() {} }); let b = null; try { b = await r.clone().json(); } catch (_e) {} return { status: r.status, body: b }; };
const now = Date.now();
const snap = (id, o) => Object.assign({ v: "IH-FAST-1", id: String(id), at: now - 60e3, start: now + 3 * 3600e3, league: "ih_268", A: "Home", B: "Away", nA: 10, nB: 10, fields: { aFTScored: { v: "1,2,3" } }, verified: true }, o || {});
const post = (env, snaps, headers) => call(env, "/ih/fast", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, headers || {}), body: JSON.stringify({ snaps }) });

{ /* no PIN set: saves verified snapshots, refuses the rest */
  const env = { BRAIN_BUCKET: fakeR2() };
  const r = await post(env, [snap(1), snap(2, { verified: false }), snap(3, { start: now - 1000 }), snap(4, { at: now - 13 * 3600e3 }), snap("x5"), snap(6, { fields: null })]);
  ok(r.status === 200 && r.body.saved === 1 && r.body.refused === 5, "1 saved, 5 refused: " + JSON.stringify(r.body));
  const g = await call(env, "/ih/fast?id=1");
  ok(g.body.ok && g.body.rows["1"] && g.body.rows["1"].fields.aFTScored.v === "1,2,3", "GET ?id= returns the saved snapshot");
  await post(env, [snap(20, { mode: "meetings-form-1", f: "2.test", picks: [{ k: "ft", pick: "Over 5.5", line: 5.5, g: "A", prob: 0.67, edge: 0.17, play: true, odds: 1.9, n: "Full Time", s: "Over", pu: 0, lk: true, h: "AGREE" }, { k: "p1", pick: "NO PLAY", line: 1.5, play: false, why: "Win chance below 55%" }, { pick: "no key" }] })]);
  const gp = await call(env, "/ih/fast?picks=1"), p20 = gp.body.rows["20"]; ok(gp.body.n === 2 && p20 && p20.A === "Home" && p20.picks.length === 2 && p20.picks[0].n === "Full Time" && p20.picks[0].lk === true && p20.picks[0].h === "AGREE" && p20.picks[1].pick === "NO PLAY" && p20.picks[1].why === "Win chance below 55%" && p20.picks[0].prob === 0.67 && p20.picks[0].play === true && !("odds" in p20.picks[0]), "every saved prediction in one request, without a price: " + JSON.stringify(p20));
  const g0 = await call(env, "/ih/fast"); ok(p20.f === "2.test" && g0.body.rows["20"].f === "2.test" && g0.body.rows["1"].f === null, "the version of the formula stands beside every saved prediction: " + JSON.stringify([p20.f, g0.body.rows]));
  { const r0 = env.BRAIN_BUCKET.m; ["ih-fast/20.json"].forEach((k) => r0.delete(k)); const i0 = JSON.parse(r0.get("ih-fast/index.json")); delete i0.rows["20"]; r0.set("ih-fast/index.json", JSON.stringify(i0)); }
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
{ /* PIN set (ENGINE-LOCK-V3 gate): every route needs a valid lock token; saves still check it */
  const env = { BRAIN_BUCKET: fakeR2(), BB_ENGINE_PIN: "4821" };
  const r = await post(env, [snap(1)]); ok(r.status === 401 && r.body.error === "pin_required", "no token: pin_required (" + r.status + ")");
  const r1 = await post(env, [snap(1)], { "X-IH-Lock": "v2.9999999999999.0000" }); ok(r1.status === 401, "bad token: refused");
  const c0 = await call(env, "/lock/v1/check"); ok(c0.status === 200 && c0.body.configured === true && c0.body.valid === false, "lock check is open: " + JSON.stringify(c0.body));
  const opt = await W.fetch(new Request("https://ih.local/ih/fast", { method: "OPTIONS" }), env, { waitUntil() {} }); ok(opt.status === 204, "CORS preflight is open (" + opt.status + ")");
  const wrong = await call(env, "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pin: "1111" }) }); ok(!wrong.body.token, "wrong PIN: no token " + JSON.stringify(wrong.body));
  const u = await call(env, "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pin: "4821" }) });
  ok(u.body && u.body.token, "unlock (text/plain, no preflight) gives a token");
  const r2 = await post(env, [snap(1)], { "X-IH-Lock": u.body.token }); ok(r2.status === 200 && r2.body.saved === 1, "valid X-IH-Lock token: saved");
  const r3 = await call(env, "/ih/fast?lk=" + encodeURIComponent(u.body.token), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ snaps: [snap(2)] }) });
  ok(r3.status === 200 && r3.body.saved === 1, "lk= token passes the gate and the save check (" + r3.status + " " + JSON.stringify(r3.body) + ")");
  const g0 = await call(env, "/ih/fast?id=1"); ok(g0.status === 401 && g0.body.error === "pin_required", "reading without the token: pin_required");
  const g = await call(env, "/ih/fast?id=1&lk=" + encodeURIComponent(u.body.token)); ok(g.status === 200 && g.body.n === 1, "reading with lk=: served " + JSON.stringify(g.body).slice(0, 80));
  const o = await call(env, "/usage/v1"); ok(o.status === 401, "other routes locked too (" + o.status + ")");
  const env2 = { BRAIN_BUCKET: fakeR2(), BB_ENGINE_PIN: "5555" };
  const x = await call(env2, "/ih/fast?id=1&lk=" + encodeURIComponent(u.body.token)); ok(x.status === 401, "a token from another engine (bucket) is refused");
}
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
