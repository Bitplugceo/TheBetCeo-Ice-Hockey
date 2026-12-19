/* SR-ID-V1 (ice hockey): a slip built from a Cloudbet game is booked under the game's SportyBet id (from Sportradar's
   fixture list) and SportyBet's ice hockey market ids (225->18, 227->19, 228->20); a game with no match is left out.
   Everything outside is faked. Run: node tests/srid.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const store = new Map(); const B = { get: async (k) => store.has(k) ? { text: async () => store.get(k) } : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => store.delete(k) };
const start = Date.now() + 4 * 3600e3, uts = Math.floor(start / 1000);
const sent = [], sr = [];
const gate = { fetch: async (u, init) => { const q = JSON.parse(init.body); sent.push(q); return new Response(JSON.stringify({ bizCode: 10000, data: { shareCode: "IHTEST" } }), { headers: { "X-Gate": JSON.stringify({ gate: "ok", status: 200, at: Date.now() }) } }); } };
const env = { BRAIN_BUCKET: B, CLOUDBET_API_KEY: "test", SB_SHARED_GATE: { idFromName: (n) => n, get: () => gate } };
globalThis.fetch = async (u) => { u = String(u);
  if (u.includes("stats.fn.sportradar.com")) { sr.push(u); return new Response(JSON.stringify({ doc: [{ data: { sport: { realcategories: [{ name: "USA", tournaments: [{ name: "AHL", matches: [
    { _id: 72734420, _dt: { uts }, teams: { home: { name: "Manitoba Moose", mediumname: "Manitoba Moose", abbr: "MAN" }, away: { name: "Rockford IceHogs", mediumname: "Rockford IceHogs", abbr: "ROC" } } }] }] }] } } }] }), { status: 200 }); }
  if (u.includes("cloudbet.com")) { const id = /events\/(\d+)/.exec(u)[1];
    if (id === "37749293") return new Response(JSON.stringify({ id: 37749293, home: { name: "Manitoba Moose" }, away: { name: "Rockford Icehogs" }, cutoffTime: new Date(start).toISOString(), markets: {} }), { status: 200 });
    if (id === "37700001") return new Response(JSON.stringify({ id: 37700001, home: { name: "Nowhere Kings" }, away: { name: "Lost Bears" }, cutoffTime: new Date(start).toISOString(), markets: {} }), { status: 200 });
    return new Response("{}", { status: 404 }); }
  throw new Error("unexpected fetch " + u); };
const ctx = { waitUntil: () => {} };
const r = await W.fetch(new Request("https://ih.local/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: [
  { eventId: "sr:match:37749293", marketId: "225", specifier: "total=5.5", outcomeId: "13" },
  { eventId: "sr:match:37749293", marketId: "227", specifier: "total=3.5", outcomeId: "13" },
  { eventId: "sr:match:37700001", marketId: "225", specifier: "total=6.5", outcomeId: "12" }] }) }), env, ctx);
const js = await r.json();
const b = sent.length ? JSON.parse(sent[0].body) : null;
ok(r.status === 200 && b && b.selections.length === 2, "two legs sent, one left out (" + r.status + " " + JSON.stringify(js).slice(0, 200) + ")");
ok(b && b.selections[0].eventId === "sr:match:72734420" && b.selections[0].marketId === "18" && b.selections[1].marketId === "19", "booked as SportyBet 72734420, markets 18 and 19: " + JSON.stringify(b && b.selections));
ok(js.dropped && js.dropped.length === 1 && /37700001/.test(js.dropped[0].eventId), "unmatched Cloudbet game listed as dropped");
ok(sent.length === 1 && sent[0].kind === "book", "one SportyBet request, on the booking lane");
ok(sr.length === 1, "one Sportradar fixture-list read (" + sr.length + ")");
console.log("ice hockey sportybet-id tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
