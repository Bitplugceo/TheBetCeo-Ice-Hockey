import "./no-pin-open.mjs";
/* IH-ADV-V1 worker side: GET /ih/adv?ids= returns the special-teams numbers (power-play goals, power plays, penalties,
   penalty minutes, puck possession) for up to 20 finished matches. Each match is read from Sportradar once and then
   served from R2; a match with no numbers is asked again only after 12 hours. Sportradar is a fake here (synthetic
   numbers); no request leaves the test. Run: node tests/adv.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
function fakeR2() {
  const m = new Map();
  return { m, get: async (k) => (m.has(k) ? { text: async () => m.get(k) } : null), put: async (k, v) => { m.set(k, String(v)); }, delete: async (ks) => { (Array.isArray(ks) ? ks : [ks]).forEach((k) => m.delete(k)); },
    list: async () => ({ objects: Array.from(m.keys()).map((k) => ({ key: k, uploaded: k.indexOf("old") >= 0 ? new Date(Date.now() - 130 * 86400000) : new Date() })), truncated: false }) };
}
const calls = [];
const synth = (id) => ({ doc: [{ data: { values: {
  "1072": { name: "Goals in Powerplay", value: { home: 1, away: 2 } }, "1075": { name: "Powerplays", value: { home: 4, away: 3 } },
  "1070": { name: "Penalties", value: { home: 3, away: 4 } }, suspensionminutes: { value: { home: 8, away: 6 } }, "110": { value: { home: 52, away: 48 } }, "1073": { value: { home: 0, away: 1 } } } } }] });
globalThis.fetch = async (u) => {
  u = String(u); calls.push(u);
  if (!/^https:\/\/stats\.fn\.sportradar\.com\/sportradar\/en\/Etc:UTC\/gismo\/match_detailsextended\/\d+$/.test(u)) throw new Error("unexpected request " + u);
  const id = u.split("/").pop();
  if (id === "500") return new Response("{}", { status: 500 });
  if (id === "404") return new Response(JSON.stringify({ doc: [{ data: { values: { "110": { value: { home: 50, away: 50 } } } } }] }), { status: 200 });
  return new Response(JSON.stringify(synth(id)), { status: 200, headers: { "Content-Type": "application/json" } });
};
const call = async (env, path) => { const r = await W.fetch(new Request("https://ih.local" + path), env, { waitUntil() {} }); return { status: r.status, body: await r.json() }; };
const env = { BRAIN_BUCKET: fakeR2() };

const r = await call(env, "/ih/adv?ids=101,102,404,500");
ok(r.status === 200 && r.body.ok, "route answers: " + JSON.stringify(r.body).slice(0, 120));
const s = r.body.stats["101"];
ok(s && s.h.ppg === 1 && s.h.pp === 4 && s.a.ppg === 2 && s.a.pp === 3 && s.h.pen === 3 && s.a.pim === 6 && s.h.pos === 52 && s.a.shg === 1, "numbers slimmed per side: " + JSON.stringify(s));
ok(r.body.stats["404"] === null, "a match without power-play numbers comes back empty, nothing invented");
ok(r.body.stats["500"] === null, "a Sportradar error comes back empty");
ok(calls.length === 4 && r.body.fetched === 4, "one Sportradar read per new match (" + calls.length + ")");
ok(env.BRAIN_BUCKET.m.has("ihadv/v1/101.json") && env.BRAIN_BUCKET.m.has("ihadv/v1/404.json") && !env.BRAIN_BUCKET.m.has("ihadv/v1/500.json"), "kept in R2 (a failed read is not stored)");

calls.length = 0;
const r2 = await call(env, "/ih/adv?ids=101,102,404");
ok(calls.length === 0 && r2.body.cached === 3 && r2.body.stats["102"].h.pp === 4, "second time: served from R2, no Sportradar read");
/* a match with no numbers is asked again after 12 hours */
const e = JSON.parse(env.BRAIN_BUCKET.m.get("ihadv/v1/404.json")); e.at = Date.now() - 13 * 3600e3; env.BRAIN_BUCKET.m.set("ihadv/v1/404.json", JSON.stringify(e));
await call(env, "/ih/adv?ids=404");
ok(calls.length === 1, "empty match asked again after 12 hours");

const many = Array.from({ length: 30 }, (_, i) => 1000 + i).join(",");
calls.length = 0; const r3 = await call(env, "/ih/adv?ids=" + many);
ok(Object.keys(r3.body.stats).length === 20 && calls.length === 20, "at most 20 matches per request");
const bad = await call(env, "/ih/adv?ids=../x,abc");
ok(bad.status === 400, "only numeric ids accepted");
const post = await W.fetch(new Request("https://ih.local/ih/adv?ids=1", { method: "POST", body: "{}" }), env, { waitUntil() {} });
ok(post.status === 405, "read only (" + post.status + ")");

/* hourly retire: objects older than 120 days go */
env.BRAIN_BUCKET.m.set("ihadv/v1/old1.json", "{}");
const waits = []; await W.scheduled({ scheduledTime: Date.UTC(2026, 11, 21, 3, 1) }, Object.assign({}, env, { IH_GATE: null }), { waitUntil(p) { waits.push(p); } });
await Promise.allSettled(waits);
ok(!env.BRAIN_BUCKET.m.has("ihadv/v1/old1.json") && env.BRAIN_BUCKET.m.has("ihadv/v1/101.json"), "120-day retire deletes only the old ones");

/* PIN set: the route is behind the lock like every other */
const envL = { BRAIN_BUCKET: fakeR2(), BB_ENGINE_PIN: "4821" };
const l = await call(envL, "/ih/adv?ids=101");
ok(l.status === 401, "behind the PIN lock (" + l.status + ")");

console.log((fail ? "FAILED " : "ok ") + pass + "/" + (pass + fail));
if (fail) process.exit(1);
