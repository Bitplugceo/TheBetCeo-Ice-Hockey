/* PIN lock (GFX-12): tokens are signed with a random key, not the PIN; expiry is capped at 12 hours; wrong PINs are
   counted atomically in the Durable Object, per caller (IPv6 /64) and for all callers. Synthetic PIN only.
   Run: node tests/lock.test.mjs */
const mod = await import("../new-worker.js");
const W = mod.default, Gate = mod.IceHockeyGate;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
globalThis.fetch = async () => { throw new Error("network blocked in tests"); };
function fakeR2() {
  const m = new Map();
  return { m, get: async (k) => (m.has(k) ? { text: async () => m.get(k) } : null), put: async (k, v, o) => { if (o && o.onlyIf && m.has(k)) return null; m.set(k, String(v)); return {}; }, delete: async (ks) => { (Array.isArray(ks) ? ks : [ks]).forEach((k) => m.delete(k)); } };
}
function fakeNs(env) {
  const objs = new Map();
  return { idFromName: (n) => n, get: (id) => { if (!objs.has(id)) { const st = new Map(); objs.set(id, new Gate({ storage: { get: async (k) => st.get(k), put: async (k, v) => { st.set(k, v); }, delete: async (k) => st.delete(k) }, blockConcurrencyWhile: async (f) => f() }, env)); } const o = objs.get(id); return { fetch: (u, i) => o.fetch(new Request(u, i)) }; } };
}
const PIN = "482915";
const env = { BRAIN_BUCKET: fakeR2(), BB_ENGINE_PIN: PIN }; env.IH_GATE = fakeNs(env);
const unlock = async (pin, ip) => { const r = await W.fetch(new Request("https://ih.local/lock/v1/unlock", { method: "POST", headers: { "CF-Connecting-IP": ip || "203.0.113.9" }, body: JSON.stringify({ pin }) }), env, { waitUntil() {} }); return { status: r.status, body: await r.json() }; };
const check = async (t) => (await (await W.fetch(new Request("https://ih.local/lock/v1/check?token=" + encodeURIComponent(t)), env, { waitUntil() {} })).json()).valid;

const good = await unlock(PIN);
ok(good.status === 200 && /^v2\.\d+\.[0-9a-f]{64}$/.test(good.body.token), "right PIN gives a token");
ok(await check(good.body.token), "token checks valid");
ok(/^[0-9a-f]{64}$/.test(env.BRAIN_BUCKET.m.get("lock/v1/secret") || ""), "a random signing key was created in the bucket");
{ /* the token is not keyed by the PIN: the old PIN-keyed signature no longer verifies */
  const exp = Number(good.body.token.split(".")[1]);
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(PIN + "|bb-lock-v2"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("v2." + exp)))).map((b) => b.toString(16).padStart(2, "0")).join("");
  ok(sig !== good.body.token.split(".")[2], "signature is not HMAC(PIN)");
  ok(!(await check("v2." + exp + "." + sig)), "a PIN-keyed token is refused");
}
{ /* expiry cap */
  const far = Date.now() + 10 * 365 * 86400000, key = env.BRAIN_BUCKET.m.get("lock/v1/secret");
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("ih-lock-v3|" + key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("v2." + far)))).map((b) => b.toString(16).padStart(2, "0")).join("");
  ok(!(await check("v2." + far + "." + sig)), "a 10-year token is refused even with the right key");
}
{ /* 40 wrong PINs in parallel from one IP: only the free tries are checked, the rest are throttled */
  const rs = await Promise.all(Array.from({ length: 40 }, (_, i) => unlock(String(100000 + i), "198.51.100.7")));
  const checked = rs.filter((r) => r.status === 403).length, throttled = rs.filter((r) => r.status === 429).length;
  ok(checked === 5 && throttled === 35, "parallel guesses: checked " + checked + ", throttled " + throttled);
}
{ /* 25 addresses in one IPv6 /64 share one counter */
  const rs = [];
  for (let i = 0; i < 25; i++) rs.push(await unlock("111111", "2001:db8:1:2::" + (i + 1).toString(16)));
  ok(rs.filter((r) => r.status === 403).length === 5, "one /64 gets 5 checks, not 25");
}
{ /* all callers together: after 20 wrong tries everyone waits */
  const env2 = { BRAIN_BUCKET: fakeR2(), BB_ENGINE_PIN: PIN }; env2.IH_GATE = fakeNs(env2);
  const u2 = async (pin, ip) => (await W.fetch(new Request("https://ih.local/lock/v1/unlock", { method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify({ pin }) }), env2, { waitUntil() {} })).status;
  let checked = 0; for (let i = 0; i < 40; i++) if ((await u2("222222", "192.0.2." + i)) === 403) checked++;
  ok(checked === 21, "fresh addresses: " + checked + " checked of 40 (limit 20 free + 1)");
}
{ /* LOCK_SECRET secret, when set, is used instead of the bucket key */
  const env3 = { BRAIN_BUCKET: fakeR2(), BB_ENGINE_PIN: PIN, LOCK_SECRET: "x".repeat(40) }; env3.IH_GATE = fakeNs(env3);
  const r = await W.fetch(new Request("https://ih.local/lock/v1/unlock", { method: "POST", headers: { "CF-Connecting-IP": "203.0.113.1" }, body: JSON.stringify({ pin: PIN }) }), env3, { waitUntil() {} });
  ok(r.status === 200 && !env3.BRAIN_BUCKET.m.has("lock/v1/secret"), "LOCK_SECRET used, no bucket key made");
}
console.log(pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
