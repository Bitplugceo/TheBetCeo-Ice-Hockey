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
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
