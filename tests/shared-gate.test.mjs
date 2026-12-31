import "./no-pin-open.mjs";
/* Every SportyBet request of the ice hockey worker goes through the table tennis worker's gate (binding
   SB_SHARED_GATE), named as the ice hockey engine; nothing reaches SportyBet any other way.
   Run: node tests/shared-gate.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("FAIL:", msg); } };
const direct = [];
globalThis.fetch = async (u) => { direct.push(String(u)); return new Response("{}", { status: 200 }); };
function fakeGate(verdict) {
  const seen = [];
  const stub = { fetch: async (u, init) => {
    if (String(u).endsWith("/status")) return Response.json({ count: 3, cap: 400, turn: { read: { last: "tt" } } });
    const req = JSON.parse(init.body); seen.push(req);
    const v = typeof verdict === "function" ? verdict(req) : verdict;
    const text = v.text || ""; const meta = Object.assign({}, v); delete meta.text;
    return new Response(text, { headers: { "X-Gate": JSON.stringify(meta) } });
  } };
  return { seen, ns: { idFromName: (n) => { seen.name = n; return n; }, get: (id, opt) => { seen.hint = opt && opt.locationHint; return stub; } } };
}
const call = async (env, path, init) => { const r = await W.fetch(new Request("https://ih.local" + path, init), env, { waitUntil() {} }); let b = null; try { b = await r.clone().json(); } catch (_e) {} return { status: r.status, body: b }; };

{ /* booking-code lookup */
  const g = fakeGate({ gate: "ok", status: 200, at: Date.now(), text: JSON.stringify({ bizCode: 10000, data: { outcomes: [] } }) });
  const r = await call({ SB_SHARED_GATE: g.ns }, "/sporty/booking?code=ABC123");
  ok(r.status === 200 && r.body.bizCode === 10000, "booking lookup answered through the shared gate (" + r.status + ")");
  ok(g.seen.length === 1 && g.seen[0].owner === "ih" && g.seen[0].kind === "book" && g.seen[0].path === "orders/share/ABC123" && g.seen[0].method === "GET", "sent as the ice hockey engine, book lane: " + JSON.stringify(g.seen[0]));
  ok(g.seen.name === "tabletennis-weur" && g.seen.hint === "weur", "same gate object as the table tennis worker (" + g.seen.name + ")");
}
{ /* what SportyBet answered is kept for the report, without the games (worker/book-log.js) */
  const g = fakeGate({ gate: "ok", status: 200, at: Date.now(), text: JSON.stringify({ bizCode: 19000, message: "invalid event data 73238720" }) }), st = new Map();
  await call({ SB_SHARED_GATE: g.ns, BRAIN_BUCKET: { get: async (k) => st.has(k) ? { text: async () => st.get(k), json: async () => JSON.parse(st.get(k)) } : null, put: async (k, v) => { st.set(k, String(v)); return {}; }, delete: async () => {}, list: async () => ({ objects: [] }), head: async () => null } }, "/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: [{ eventId: "sr:match:73238720", marketId: "18", outcomeId: "12", specifier: "total=5.5" }] }) });
  const L = JSON.parse(st.get("ih-books/v1/book-log.json") || "{}").list || []; ok(L.length === 1 && L[0].biz === 19000 && L[0].say === "invalid event data #" && L[0].legs.join() === "18", "SportyBet's answer is kept with the market numbers only: " + JSON.stringify(L));
}
{ /* booking */
  const g = fakeGate({ gate: "ok", status: 200, at: Date.now(), text: JSON.stringify({ bizCode: 10000, data: { shareCode: "XYZ9", shareURL: "u" } }) });
  const r = await call({ SB_SHARED_GATE: g.ns }, "/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: [{ eventId: "sr:match:73238720", marketId: "18", outcomeId: "12", specifier: "total=5.5" }] }) });
  ok(r.status === 200 && r.body.data && r.body.data.shareCode === "XYZ9", "booking answered with the share code (" + r.status + " " + JSON.stringify(r.body).slice(0, 160) + ")");
  ok(g.seen[0].method === "POST" && g.seen[0].path === "orders/share" && JSON.parse(g.seen[0].body).selections.length === 1 && g.seen[0].owner === "ih", "POST body handed to the gate unchanged");
}
{ /* the other engine's turn */
  const g = fakeGate({ gate: "busy", turn: "tt", retryAt: Date.now() + 20000, reason: "the table tennis engine's turn at SportyBet" });
  const r = await call({ SB_SHARED_GATE: g.ns }, "/sporty/booking?code=ABC123");
  ok(r.status === 429 && r.body.error === "rate_limited" && r.body.retryAfter >= 19, "busy: rate_limited with a retry time, no request (" + r.status + " " + JSON.stringify(r.body).slice(0, 200) + ")");
}
{ /* SportyBet refused (19411) */
  const g = fakeGate({ gate: "limited", status: 200, retryAt: Date.now() + 600000, text: JSON.stringify({ bizCode: 19411, message: "rate limit exceeded" }) });
  const r = await call({ SB_SHARED_GATE: g.ns }, "/sporty/booking?code=ABC123");
  ok(r.status === 429 && r.body && r.body.retryAfter >= 590, "#251 a refusal of SportyBet is a 429 with the time to wait (" + r.status + " " + JSON.stringify(r.body).slice(0, 160) + ")"); ok(r.body && r.body.error === "rate_limited" && r.body.bizCode === 19411, "a 19411 from SportyBet is reported as rate limited");
}
{ /* an answer that is no refusal of the gate but says "rate limit" in its text: a wait is always told */
  const g = fakeGate({ gate: "ok", status: 200, at: Date.now(), text: JSON.stringify({ bizCode: 19411, message: "rate limit exceeded" }) });
  const r = await call({ SB_SHARED_GATE: g.ns }, "/sporty/booking?code=ABC123"), b = await call({ SB_SHARED_GATE: g.ns }, "/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: [{ eventId: "sr:match:73238720", marketId: "18", outcomeId: "12", specifier: "total=5.5" }] }) });
  ok(r.status === 429 && b.status === 429 && r.body.error === "rate_limited" && b.body.error === "rate_limited", "a refusal written in the text is a 429 too (" + r.status + " " + b.status + ")");
}
{ /* no binding: fail closed, nothing sent */
  const r = await call({}, "/sporty/booking?code=ABC123");
  ok(r.status === 503 && r.body.error === "gate_unavailable", "without the shared gate the route answers gate_unavailable (" + r.status + ")");
}
{ /* live feed off, /bb/ gone, gate status */
  const g = fakeGate({ gate: "ok" });
  const l = await call({ SB_SHARED_GATE: g.ns }, "/sporty/live");
  ok(l.status === 410 && l.body.error === "disabled" && Array.isArray(l.body.games) && g.seen.length === 0, "live feed off, no gate request");
  const b = await call({}, "/bb/anything");
  ok(b.status === 410, "/bb/ proxy gone");
  const s = await call({ SB_SHARED_GATE: g.ns }, "/ih/gate");
  ok(s.status === 200 && s.body.ok && s.body.shared && s.body.turn.read.last === "tt", "/ih/gate shows the shared gate");
}
ok(direct.filter((u) => /sportybet/.test(u)).length === 0, "the worker never called SportyBet directly: " + direct.join(" "));
console.log("ice hockey shared gate tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
