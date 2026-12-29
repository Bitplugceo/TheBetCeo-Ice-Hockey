import "./no-pin-open.mjs";
/* LOCKED NOTE #943 (LOCKED #943): issue 794, LOCKED NOTE #944 (LOCKED #944): issue 919, LOCKED NOTE #946 (LOCKED #946): issue 1157, LOCKED NOTE #952 (LOCKED #952): issue 1726, LOCKED NOTE #959 (LOCKED #959): issue 2046, LOCKED NOTE #960 (LOCKED #960): issue 2191, LOCKED NOTE #962 (LOCKED #962): issue 2315, LOCKED NOTE #965 (LOCKED #965): issue 2468. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1164 (LOCKED #1164): issue 236. Fixed for good, see LOCKED-NOTES.md. */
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
/* weak tests of the list, part 4 */
{ const X = await import("../new-worker.js"), W = X.default, say = (n, c, x) => ok(c, n + (c || x === undefined ? "" : " " + JSON.stringify(x))), str = JSON.stringify, real = Date.now, PIN = "7305"; let now = 1766000000000;
  const box = (slow) => { const m = new Map(); let n = 0; return { m, async get(k) { const o = m.get(k); await (slow ? new Promise((d) => setTimeout(d, slow)) : 0); return o ? { etag: o.etag, text: async () => o.v } : null; }, async put(k, v, o) { await 0; const c = o && o.onlyIf, have = m.get(k); if (c && (c.etagDoesNotMatch === "*" ? !!have : c.etagMatches !== (have && have.etag))) return null; m.set(k, { v: String(v), etag: "e" + ++n }); return {}; }, async delete(k) { m.delete(k); } }; };
  const make = (g, B = box()) => { const e = { BB_ENGINE_PIN: PIN, BRAIN_BUCKET: B }; if (g) e.IH_GATE = fakeNs(e); return e; }, ask = async (e, p, init) => { const r = await W.fetch(new Request("https://w.example" + p, init), e, { waitUntil() {} }); return { status: r.status, h: r.headers, b: await r.json() }; };
  const un = (e, pin, ip) => ask(e, "/lock/v1/unlock", { method: "POST", body: str({ pin }), headers: { "CF-Connecting-IP": ip || "203.0.113.7" } }), chk = async (e, t) => (await ask(e, "/lock/v1/check?token=" + encodeURIComponent(t))).b;
  Date.now = () => now; try { for (const gate of [true, false]) { const a = make(gate), left = []; let r; for (let i = 0; i < 5; i++) { r = await un(a, "100" + i); left.push([r.status, r.b.triesLeft]); } say("#794 the tries left are counted down, and the first wait is 30 seconds", str(left) === "[[403,4],[403,3],[403,2],[403,1],[403,0]]" && r.b.retryInMs === 30e3, [left, r.b]);
    const w1 = await un(a, PIN), other = await un(a, PIN, "198.51.100.9"); say("#1157 another caller is not shut out by the wrong PINs of the first", w1.status === 429 && other.status === 200, [w1.status, other.status]); now += 29e3; const w2 = await un(a, PIN); now += 2e3; const w3 = await un(a, PIN); say("#794 a second before the end it is still shut, then it opens", w1.b.retryInMs === 30e3 && w2.status === 429 && w2.b.retryInMs === 1e3 && w3.status === 200, [w1.b, w2.b, w3.status]);
    const tok = w3.b.token, t0 = now; say("#919 the unlock holds for 12 hours", w3.b.exp === t0 + 12 * 36e5 && (await chk(a, tok)).valid === true, w3.b.exp - t0); now = t0 + 12 * 36e5 - 1; const last = (await chk(a, tok)).valid; now = t0 + 12 * 36e5 + 1; say("#236 #919 and not longer", last === true && (await chk(a, tok)).valid === false); now = t0;
    say("#2046 a token with one other character is refused", (await Promise.all([3, 8, 30, 63].map((i) => { const at = tok.lastIndexOf(".") + 1 + i; return chk(a, tok.slice(0, at) + (tok[at] === "0" ? "1" : "0") + tok.slice(at + 1)); }))).every((x) => x.valid === false) && (await chk(a, tok.replace(/^(v\d)\.(\d+)/, (_, v, n) => v + "." + (Number(n) - 1)))).valid === false && (await chk(a, "")).valid === false);
    const z = make(gate), j = await ask(z, "/lock/v1/unlock", { method: "POST", body: "no json" }), none = Object.assign({}, a, { BB_ENGINE_PIN: "" }); say("#2191 #2315 every kind of question gets its own answer", str((await ask(none, "/lock/v1/check")).b) === '{"ok":true,"configured":false}' && str((await un(none, PIN)).b) === '{"ok":false,"configured":false}' && (await ask(a, "/lock/v1/unlock")).status === 404 && (await ask(a, "/lock/v1/other")).status === 404 && j.status === 403 && j.b.wrong === true && j.b.triesLeft === 4 && j.b.configured === true && str(await chk(a, tok)) === '{"ok":true,"configured":true,"valid":true}' && w3.b.ok === true && w3.b.configured === true && w1.b.ok === false && w1.b.locked === true && w1.b.configured === true, [j, w3.b, w1.b]);
    for (const x of [await ask(a, "/lock/v1/check?token=" + tok), await un(a, PIN)]) say("#2468 an answer of the lock is never kept, and is JSON", x.h.get("cache-control") === "no-store" && /json/.test(x.h.get("content-type")), [...x.h]); }
    const p = make(false, box(4)), r = await Promise.all(Array.from({ length: 12 }, (_, i) => un(p, String(2000 + i)))); say("#1726 twelve wrong PINs at the same moment: five are looked at, no more", r.filter((x) => x.status === 403).length <= 5 && r.filter((x) => x.status === 429).length >= 7, r.map((x) => x.status));
  } finally { Date.now = real; } }
console.log(pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
