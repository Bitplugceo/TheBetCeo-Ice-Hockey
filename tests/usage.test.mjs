import "./no-pin-open.mjs";
/* LOCKED NOTE #934 (LOCKED #934): issue 642, LOCKED NOTE #935 (LOCKED #935): issue 823, LOCKED NOTE #936 (LOCKED #936): issue 824, LOCKED NOTE #937 (LOCKED #937): issue 1303, LOCKED NOTE #938 (LOCKED #938): issue 1815, LOCKED NOTE #939 (LOCKED #939): issue 1917, LOCKED NOTE #940 (LOCKED #940): issue 1918, LOCKED NOTE #941 (LOCKED #941): issue 2233. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1176 (LOCKED #1176): issue 253. Fixed for good, see LOCKED-NOTES.md. */
/* /usage/v1: today's Cloudflare worker requests for the debug page's "N/100k" badge (tennis parity).
   Run: node tests/usage.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
const call = async (env) => { const r = await W.fetch(new Request("https://ih.local/usage/v1"), env, { waitUntil() {} }); return { status: r.status, body: await r.json() }; };
const realFetch = globalThis.fetch;
{ const r = await call({}); ok(r.status === 503 && r.body.error === "usage_token_not_set", "no token: " + JSON.stringify(r.body)); }
{
  let sent = null;
  globalThis.fetch = async (u, init) => { sent = { u: String(u), init }; return new Response(JSON.stringify({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [{ sum: { requests: 1200 } }, { sum: { requests: 34 } }] }] } } }), { headers: { "Content-Type": "application/json" } }); };
  const r = await call({ CF_USAGE_TOKEN: "t0k", CF_USAGE_ACCOUNT: "a".repeat(32) });
  ok(r.status === 200 && r.body.ok && r.body.used === 1234 && r.body.cap === 100000, "sums the requests: " + JSON.stringify(r.body));
  ok(sent && /api\.cloudflare\.com\/client\/v4\/graphql$/.test(sent.u) && sent.init.headers.Authorization === "Bearer t0k", "asks Cloudflare GraphQL with the token");
  ok(!JSON.stringify(r.body).includes("t0k"), "token never in the answer");
  globalThis.fetch = async () => new Response(JSON.stringify({ errors: [{ message: "bad" }] }), { status: 403 });
  const r2 = await call({ CF_USAGE_TOKEN: "t0k", CF_USAGE_ACCOUNT: "a".repeat(32) });
  ok(r2.status === 503 && r2.body.error === "analytics_unreadable", "unreadable analytics: " + JSON.stringify(r2.body));
}
globalThis.fetch = realFetch;
/* weak tests of the list, part 3 */
{ const E = { CF_USAGE_TOKEN: " t\n", CF_USAGE_ACCOUNT: " acc " }, sent = [], good = JSON.stringify({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [{ sum: { requests: 7 } }] }] } } }); globalThis.fetch = async (u, o) => { sent.push({ u: String(u), o }); return new Response(good); };
  await call({}); await call({ CF_USAGE_TOKEN: "t" }); await call({ CF_USAGE_ACCOUNT: "acc" }); ok(sent.length === 0, "#642 #1303 #1815 without a key or without an account nothing is asked"); const day = new Date().toISOString().slice(0, 10), r = await call(E), o = (sent[0] || { o: {} }).o, b = JSON.parse(o.body || "{}"), v = b.variables || {};
  ok(o.method === "POST" && /json/.test(new Headers(o.headers).get("content-type")) && new Headers(o.headers).get("authorization") === "Bearer t" && v.a === "acc", "#1918 #2233 a POST with JSON, and no space around the key"); ok(String(v.s).startsWith(day + "T00:00:00") && /workersInvocationsAdaptive/.test(b.query) && /requests/.test(b.query) && Math.abs(Date.now() - Date.parse(v.u)) < 60e3, "#253 #642 #823 the requests from today 00:00 UTC until now (" + JSON.stringify(v) + ")"); ok(r.body.ok === true && r.body.used === 7 && r.body.cap === 100000 && r.body.day === day, "#824 the whole answer (" + JSON.stringify(r.body) + ")");
  globalThis.fetch = async () => { throw new Error("no network"); }; const x = await call(E); ok(x.status === 503 && x.body.ok === false, "#1917 no network: 503"); globalThis.fetch = async () => new Response(good, { status: 500 }); ok((await call(E)).status === 503, "an answer with an error status is no count"); globalThis.fetch = realFetch; }
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
