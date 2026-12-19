/* LIST-LIGHT-V1 (ice hockey): while the SportyBet snapshot is partial the mixed list page is built once and then
   served as stored text; Cloudbet -> SportyBet ids are remembered in one map; a SportyBet id of a Cloudbet game reads
   that game back. Everything outside is faked. Run: node tests/list-light.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const store = new Map(), meta = new Map();
const B = { get: async (k) => store.has(k) ? { text: async () => store.get(k), customMetadata: meta.get(k) || {} } : null, put: async (k, v, o) => { store.set(k, String(v)); meta.set(k, (o && o.customMetadata) || {}); }, delete: async (k) => store.delete(k), list: async () => ({ objects: [], truncated: false }) };
const start = Date.now() + 4 * 3600e3, uts = Math.floor(start / 1000);
store.set("ih-sb-snapshot/v1/index.json", JSON.stringify({ at: Date.now() - 60e3, n: 0, pages: 1, nPages: 3, partial: true, totalNum: 200 }));
store.set("ih-sb-snapshot/v1/snap.json", JSON.stringify({ events: [] }));
const sel = (o) => ({ outcome: o, params: "total=5.5", price: 1.9, status: "SELECTION_ENABLED" });
const ev = (id, h, a) => ({ id, home: { name: h }, away: { name: a }, status: "TRADING", cutoffTime: new Date(start).toISOString(), startTime: new Date(start).toISOString(), markets: { "ice_hockey.totals": { submarkets: { "period=ft": { selections: [sel("over"), sel("under")] } } } } });
const games = [ev(37749293, "Manitoba Moose", "Rockford IceHogs"), ev(37700001, "Nowhere Kings", "Lost Bears")];
const sr = [], cb = [];
const env = { BRAIN_BUCKET: B, CLOUDBET_API_KEY: "test" };
globalThis.fetch = async (u) => { u = String(u);
  if (u.includes("stats.fn.sportradar.com")) { sr.push(u); return new Response(JSON.stringify({ doc: [{ data: { sport: { realcategories: [{ name: "USA", tournaments: [{ name: "AHL", matches: [
    { _id: 72734420, _dt: { uts }, teams: { home: { name: "Manitoba Moose", mediumname: "Manitoba Moose" }, away: { name: "Rockford IceHogs", mediumname: "Rockford IceHogs" } } }] }] }] } } }] }), { status: 200 }); }
  if (u.includes("cloudbet.com")) { cb.push(u);
    if (u.includes("/fixtures")) return new Response(JSON.stringify({ competitions: u.includes(new Date(start).toISOString().slice(0, 10)) ? [{ key: "ice-hockey-usa-ahl", name: "AHL", events: games }] : [] }), { status: 200 });
    const m = /events\/(\d+)/.exec(u), g = m && games.find((x) => String(x.id) === m[1]);
    return g ? new Response(JSON.stringify(g), { status: 200 }) : new Response("{}", { status: 404 }); }
  throw new Error("unexpected fetch " + u); };
const ctx = { waitUntil: () => {} };
const get = async (p) => { const r = await W.fetch(new Request("https://ih.local" + p), env, ctx); return { status: r.status, h: r.headers, js: await r.json() }; };
const l1 = await get("/sporty/list?page=1"), evs = l1.js.events || [];
const man = evs.find((e) => /37749293/.test(e.eventId)), nob = evs.find((e) => /37700001/.test(e.eventId));
ok(l1.status === 200 && evs.length === 2 && l1.h.get("X-List-Store") === "built", "mixed list built (" + l1.status + " " + evs.length + " " + l1.h.get("X-List-Store") + ")");
ok(man && man.sbEventId === "sr:match:72734420" && nob && !nob.sbEventId, "Cloudbet game carries its SportyBet id; unknown game none");
const map = JSON.parse(store.get("srid/v1/cbmap.json") || "{}").map || {};
ok(map["37749293"] && map["37749293"].sb === "sr:match:72734420", "SportyBet id remembered in the map");
const c0 = cb.length, s0 = sr.length, l2 = await get("/sporty/list?page=1");
ok(l2.h.get("X-List-Store") === "memory" && cb.length === c0 && sr.length === s0, "second request served as stored text, no outside call");
const e1 = await get("/sporty/event?id=sr:match:72734420");
ok(e1.status === 200 && e1.js.data && /37749293/.test(e1.js.data.eventId) && e1.js.data.sbEventId === "sr:match:72734420", "SportyBet id reads back the Cloudbet game: " + JSON.stringify(e1.js).slice(0, 140));
const e2 = await get("/sporty/events?ids=sr:match:72734420");
ok(e2.js.events && e2.js.events["sr:match:72734420"] && (e2.js.missing || []).length === 0, "batch read by SportyBet id: " + JSON.stringify(e2.js).slice(0, 140));
console.log("ice hockey list-light tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
