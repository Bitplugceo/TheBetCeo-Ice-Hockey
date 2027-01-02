import "./no-pin-open.mjs";
/* A slip is booked under SportyBet's own number of the game and SportyBet's market numbers (225->18, 227->19, 228->20). A pick from before 30 December 2026 carries another number: it is changed by the
   list that was kept of them, else found by its teams and start in Sportradar's list; one that is not found is left out, so SportyBet never refuses the whole slip for it. Nothing outside is asked. Run: node tests/srid.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
/* GFX-43: the game time is pinned, so the test gives the same answer at any hour. A game at 12:00 UTC needs one day's
   fixture list; a game at 22:00 UTC is looked up on that day's and the next day's list, on purpose. */
async function runCase(start, expectSr, label, OLD, NM) { /* OLD: an earlier number of a game that is found, NM: of one that is not */
const uts = Math.floor(start / 1000);
  const store = new Map(); const B = { get: async (k) => store.has(k) ? { text: async () => store.get(k) } : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => store.delete(k) };
  const sent = [], sr = [];
  const gate = { fetch: async (u, init) => { const q = JSON.parse(init.body); sent.push(q); return new Response(JSON.stringify({ bizCode: 10000, data: { shareCode: "IHTEST" } }), { headers: { "X-Gate": JSON.stringify({ gate: "ok", status: 200, at: Date.now() }) } }); } };
  const env = { BRAIN_BUCKET: B, SB_SHARED_GATE: { idFromName: (n) => n, get: () => gate } };
  globalThis.fetch = async (u) => { u = String(u);
    if (u.includes("stats.fn.sportradar.com")) { sr.push(u); return new Response(JSON.stringify({ doc: [{ data: { sport: { realcategories: [{ name: "USA", tournaments: [{ name: "AHL", matches: [
      { _id: 72734420, _dt: { uts }, teams: { home: { name: "Manitoba Moose", mediumname: "Manitoba Moose", abbr: "MAN" }, away: { name: "Rockford IceHogs", mediumname: "Rockford IceHogs", abbr: "ROC" } } }] }] }] } } }] }), { status: 200 }); }
    throw new Error("unexpected fetch " + u); };
  const ctx = { waitUntil: () => {} }, team = { home: "Manitoba Moose", away: "Rockford Icehogs", start };
  const r = await W.fetch(new Request("https://ih.local/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: [
    { eventId: "sr:match:" + OLD, ...team, marketId: "225", specifier: "total=5.5", outcomeId: "13" },
    { eventId: "sr:match:" + OLD, ...team, marketId: "227", specifier: "total=3.5", outcomeId: "13" },
    { eventId: "sr:match:" + OLD, ...team, marketId: "228", specifier: "total=2.5", outcomeId: "12" },
    { eventId: "sr:match:" + NM, home: "Nowhere Kings", away: "Lost Bears", start, marketId: "225", specifier: "total=6.5", outcomeId: "12" }] }) }), env, ctx);
  const js = await r.json();
  const b = sent.length ? JSON.parse(sent[0].body) : null;
  ok(r.status === 200 && b && b.selections.length === 3, "three legs sent, one left out (" + r.status + " " + JSON.stringify(js).slice(0, 200) + ")");
  ok(b && b.selections[0].eventId === "sr:match:72734420" && b.selections[0].marketId === "18" && b.selections[1].marketId === "19" && b.selections[2].marketId === "20", "booked as SportyBet 72734420, markets 18, 19 and 20: " + JSON.stringify(b && b.selections));
  ok(b && JSON.stringify(b.selections.map((x) => [x.eventId, x.marketId, x.specifier, x.outcomeId])) === '[["sr:match:72734420","18","total=5.5","13"],["sr:match:72734420","19","total=3.5","13"],["sr:match:72734420","20","total=2.5","12"]]', "#252 each bet goes out with its own line and its own side: " + JSON.stringify(b && b.selections)); { const days = new Set([start - 3 * 36e5, start, start + 3 * 36e5].map((t) => new Date(t).toISOString().slice(0, 10))); ok(sr.length > 0 && new Set(sr).size === sr.length && sr.every((u) => { const m = /\/sport_matches\/4\/(\d{4}-\d\d-\d\d)\//.exec(u); return m && days.has(m[1]); }), "#252 Sportradar is asked for ice hockey, on the days of the game: " + sr); } ok(js.dropped && js.dropped.length === 1 && js.dropped[0].eventId.indexOf(NM) >= 0, "unmatched Cloudbet game listed as dropped");
  ok(sent.length === 1 && sent[0].kind === "book", "one SportyBet request, on the booking lane"); ok(b && b.selections.every((x) => !("home" in x) && !("start" in x)) && js.dropped.length === 1 && js.dropped[0].eventId === "sr:match:" + NM, "the names are not sent on, and what is left out is told: " + JSON.stringify(js.dropped));
  ok(sr.length === expectSr, label + ": " + expectSr + " Sportradar fixture-list read(s) (" + sr.length + ")");
}
/* legs that already carry the game's own id are booked at once; handicap sides get SportyBet's outcome ids; winner never books (#56 catalogue main markets only) */
{
  let sent = null, asked = 0;
  const real = globalThis.fetch;
  globalThis.fetch = async () => { asked++; return new Response("{}", { status: 404 }); };
  const gate = { fetch: async (u, init) => { sent = JSON.parse(JSON.parse(init.body).body); return new Response(JSON.stringify({ bizCode: 10000, data: { shareCode: "IHTEST" } }), { headers: { "X-Gate": JSON.stringify({ gate: "ok", status: 200, at: Date.now() }) } }); } };
  const env = { BRAIN_BUCKET: { get: async () => null, put: async () => {}, delete: async () => {} }, SB_SHARED_GATE: { idFromName: (n) => n, get: () => gate } };
  await W.fetch(new Request("https://ih.local/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: [
    { eventId: "sr:match:72734499", marketId: "223", specifier: "hcp=-1.5", outcomeId: "1", sr: true },
    { eventId: "sr:match:72734498", marketId: "219", specifier: "", outcomeId: "2", sr: true },
    { eventId: "sr:match:72734497", marketId: "18", specifier: "total=5.5", outcomeId: "12", sr: true }] }) }), env, { waitUntil: () => {} });
  globalThis.fetch = real;
  const s = sent && sent.selections || [];
  ok(s.length === 2 && asked === 0, "two catalogue legs booked without looking anything up, winner dropped: " + asked + " " + JSON.stringify(s));
  ok(s[0] && s[0].marketId === "410" && s[0].outcomeId === "1714" && s[1].marketId === "18" && s[1].outcomeId === "12" && !s.some((x) => x.marketId === "406"), "SportyBet catalogue market and outcome ids, no winner: " + JSON.stringify(s));
  ok(s.every((x) => !("sr" in x)), "the mark itself is not sent on");
}
/* an earlier number that stands in the kept list is changed without a question; one without names and without a place in the list is left out; a number of today goes as it is */
{ let sent = null; const real = globalThis.fetch; globalThis.fetch = async (u) => { throw new Error("asked " + u); }; const store = new Map([["srid/v1/cbmap.json", JSON.stringify({ map: { 37740001: { sb: "sr:match:72734555", at: 1 } } })]]);
  const gate = { fetch: async (u, init) => { sent = JSON.parse(JSON.parse(init.body).body); return new Response(JSON.stringify({ bizCode: 10000, data: { shareCode: "IHTEST" } }), { headers: { "X-Gate": JSON.stringify({ gate: "ok", status: 200, at: Date.now() }) } }); } }, env = { BRAIN_BUCKET: { get: async (k) => (store.has(k) ? { etag: "1", text: async () => store.get(k) } : null), put: async () => ({}) }, SB_SHARED_GATE: { idFromName: (n) => n, get: () => gate } };
  const W2 = (await import("../new-worker.js?kept")).default, leg = (n) => ({ eventId: "sr:match:" + n, marketId: "225", specifier: "total=5.5", outcomeId: "12" }), r = await W2.fetch(new Request("https://ih.local/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: [leg(37740001), leg(37740002), leg(73238720)] }) }), env, { waitUntil: () => {} }), js = await r.json(); globalThis.fetch = real;
  ok(sent && sent.selections.map((x) => x.eventId).join() === "sr:match:72734555,sr:match:73238720" && js.dropped.length === 1, "by the kept list, left out, as it is: " + JSON.stringify([sent && sent.selections.map((x) => x.eventId), js.dropped])); }
const day = (n, h) => { const d = new Date(Date.now() + n * 86400e3); d.setUTCHours(h, 0, 0, 0); return d.getTime(); };
await runCase(day(1, 12), 1, "game tomorrow 12:00 UTC", "37749293", "37700001");
await runCase(day(2, 22), 2, "game at 22:00 UTC", "37749294", "37700002");
console.log("ice hockey sportybet-id tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
