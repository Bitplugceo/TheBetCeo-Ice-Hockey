import "./no-pin-open.mjs";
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
const sel = (o, t = 5.5) => ({ outcome: o, params: "total=" + t, price: 1.9, status: "SELECTION_ENABLED" });
const ev = (id, h, a) => ({ id, home: { name: h }, away: { name: a }, status: "TRADING", cutoffTime: new Date(start).toISOString(), startTime: new Date(start).toISOString(), markets: { "ice_hockey.totals": { submarkets: { "period=ot&period=ft": { selections: [sel("over", 7.5), sel("under", 7.5)] } } }, "ice_hockey.total": { submarkets: { "period=ft": { selections: [sel("over"), sel("under")] } } } } });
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
const ctx = { ps: [], waitUntil(p) { ctx.ps.push(p); } }; const settle = async () => { while (ctx.ps.length) await ctx.ps.shift(); };
const get = async (p) => { const r = await W.fetch(new Request("https://ih.local" + p), env, ctx); return { status: r.status, h: r.headers, js: await r.json() }; };
const l0 = await get("/sporty/list?page=1&fresh=1");
ok(l0.status === 200 && l0.js.events.length === 2 && !l0.js.events.some((e) => e.sbEventId) && ctx.ps.length > 0, "a list is answered before any SportyBet id is matched");
await settle();
const l1 = await get("/sporty/list?page=1"), evs = l1.js.events || []; await settle();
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
/* a page older than its lifetime is answered at once and rebuilt after the answer */
{ const real = Date.now; Date.now = () => real() + 10 * 60e3; const c1 = cb.length, l3 = await get("/sporty/list?page=1");
  ok(l3.h.get("X-List-Store") === "memory" && cb.length === c1 + (ctx.ps.length ? cb.length - c1 : 0) && ctx.ps.length > 0, "an old page is answered at once, the rebuild runs behind it"); await settle();
  const l4 = await get("/sporty/list?page=1"); ok(Number(l4.h.get("X-List-Built-Age")) < 60, "the next request gets the rebuilt page (" + l4.h.get("X-List-Built-Age") + " s)"); await settle(); Date.now = real; }
/* Cloudbet's line stands before SportyBet's copy of any age; the copy gives the markets Cloudbet does not list, for 90 minutes */
{ const own = { eventId: "sr:match:72734420", homeTeamName: "Manitoba Moose", awayTeamName: "Rockford IceHogs", estimateStartTime: start, pg: 1, sport: { category: { id: "c", name: "USA" } }, __tn: "AHL", __tid: "t1", __tcat: "USA", markets: [{ id: "18", name: "O/U", desc: "O/U", specifier: "total=6.5", status: 0, cbMain: true, outcomes: [{ id: "12", odds: "1.9", isActive: 1 }, { id: "13", odds: "1.9", isActive: 1 }] }] };
  const put = (ageMin) => { const at = Date.now() - ageMin * 60e3; store.set("ih-sb-snapshot/v1/index.json", JSON.stringify({ at, n: 1, pages: 1, nPages: 1, partial: false, pageAt: { 1: at } })); store.set("ih-sb-snapshot/v1/ev-" + (72734420 % 1000000 % 16) + ".json", JSON.stringify({ "sr:match:72734420": own })); };
  own.markets.push({ id: "446", name: "1st period - total", desc: "1st period - total", specifier: "total=1.5|periodnr=1", status: 0, outcomes: [{ id: "12", odds: "1.9", isActive: 1 }, { id: "13", odds: "1.9", isActive: 1 }] });
  const at225 = (x) => x.js.markets.filter((m) => m.id === "225").map((m) => m.specifier).join(), p1 = (x) => x.js.markets.filter((m) => m.id === "__qx_p1").length;
  put(5); const a = await get("/sporty/event?id=sr:match:72734420"); ok(/37749293/.test(a.js.data.eventId) && /5\.5/.test(at225(a)) && !/6\.5/.test(at225(a)), "Cloudbet's line, also beside a SportyBet copy of 5 minutes: " + at225(a));
  const a2 = await get("/sporty/events?ids=sr:match:72734420"); ok(p1(a) === 1 && a2.js.events["sr:match:72734420"].markets.some((m) => m.id === "__qx_p1") && a.js.data.markets.length === a.js.markets.length, "the period total only SportyBet lists is added");
  put(100); const b = await get("/sporty/event?id=sr:match:72734420"); ok(/37749293/.test(b.js.data.eventId) && /5\.5/.test(at225(b)) && p1(b) === 0, "a copy of 100 minutes adds nothing");
  ok(!/"odds"|"price"/.test(JSON.stringify([a.js, b.js, l1.js])), "no price in any answer"); }
/* the main line is the most balanced open pair, not simply the first */
{ const P = (o, t, p) => ({ outcome: o, params: "total=" + t, price: p, status: "SELECTION_ENABLED" });
  games[0].markets["ice_hockey.total"].submarkets["period=ft"].selections = [P("over", 4.5, 1.3), P("under", 4.5, 3.4), P("over", 6, 1.95), P("under", 6, 1.88)];
  const real = Date.now; Date.now = () => real() + 3600e3; const e3 = await get("/sporty/event?id=37749293&fresh=1"); Date.now = real;
  ok(!/total=7\.5/.test(JSON.stringify(e3.js)), "the total that counts overtime is never passed on as ours");
  const mains = (e3.js.markets || []).filter((m) => m.id === "225" && m.cbMain).map((m) => m.specifier); ok(mains.join() === "total=6", "main line = most balanced: " + mains.join()); }
/* NHL: Cloudbet writes "FLA Panthers", SportyBet "Florida Panthers"; the matched game number must bring the lines into the list */
{
  const st2 = Date.now() + 5 * 3600e3, g2 = Object.assign(ev(37800001, "FLA Panthers", "CHI Blackhawks"), { startTime: new Date(st2).toISOString(), cutoffTime: new Date(st2).toISOString() });
  games.push(g2);
  store.set("ih-sb-snapshot/v1/snap.json", JSON.stringify({ at: Date.now() - 60e3, events: [{ eventId: "sr:match:900001", homeTeamName: "Florida Panthers", awayTeamName: "Chicago Blackhawks", estimateStartTime: st2, readAt: Date.now() - 60e3, sport: { category: { id: "sr:category:37", name: "USA" } }, __tid: "sr:tournament:234", __tn: "NHL", __tcat: "USA", markets: [{ id: "18", specifier: "total=5.5", status: 0, outcomes: [{ id: "12", desc: "Over 5.5", isActive: 1 }, { id: "13", desc: "Under 5.5", isActive: 1 }] }] }] }));
  store.set("ih-sb-snapshot/v1/index.json", JSON.stringify({ at: Date.now() - 50e3, n: 1, pages: 1, nPages: 3, partial: true, totalNum: 200 }));
  const mapKey = [...store.keys()].find((k) => /srid/i.test(k) && !/day-/.test(k)), m = JSON.parse(store.get(mapKey)); (m.map || m)["37800001"] = { sb: "sr:match:900001", at: Date.now() }; store.set(mapKey, JSON.stringify(m)); meta.set(mapKey, {});
  [...store.keys()].filter((k) => k !== mapKey && !/^ih-sb-snapshot/.test(k)).forEach((k) => store.delete(k));
  const W2 = (await import("../new-worker.js?names=1")).default, r = await W2.fetch(new Request("https://ih.local/sporty/list?page=1&fresh=1"), env, ctx), js = await r.json(); await settle();
  const fl = js.events.filter((e) => /Panthers/.test(e.homeTeamName));
  ok(fl.length === 1 && /37800001/.test(fl[0].eventId) && fl[0].sbEventId === "sr:match:900001" && fl[0].markets.length > 0, "an NHL game with another spelling stands once, with Cloudbet's line and its SportyBet number: " + JSON.stringify(js.events.map((e) => [e.eventId, e.homeTeamName, e.cloudbetEventId])));
}
/* a market only SportyBet lists comes into the list while its copy is at most 90 minutes old; Cloudbet's own line and the SportyBet number of the game stand at any age */
for (const [min, want] of [[5, true], [80, true], [100, false], [240, false]]) {
  const at = Date.now() - min * 60e3, s = JSON.parse(store.get("ih-sb-snapshot/v1/snap.json")); s.at = at; delete s.pageAt; s.events[0].markets = s.events[0].markets.filter((m) => m.id !== "446").concat([{ id: "446", specifier: "total=1.5|periodnr=2", status: 0, outcomes: [{ id: "12", isActive: 1 }, { id: "13", isActive: 1 }] }]); store.set("ih-sb-snapshot/v1/snap.json", JSON.stringify(s));
  store.set("ih-sb-snapshot/v1/index.json", JSON.stringify({ at, n: 1, pages: 1, nPages: 1, partial: false, totalNum: 1 }));
  const W3 = (await import("../new-worker.js?age=" + min)).default, r = await W3.fetch(new Request("https://ih.local/sporty/list?page=1&fresh=1"), env, ctx), js = await r.json(); await settle();
  const g = js.events.find((e) => /Panthers/.test(e.homeTeamName));
  ok(!!g && g.sbEventId === "sr:match:900001" && g.provider !== "sportybet-snapshot" && g.markets.length > 0 && g.markets.some((m) => m.id === "__qx_p2") === want, "lines read " + min + " minutes ago: Cloudbet's stand, the extra market is " + (want ? "added" : "left out"));
}
{ const h = (await import("node:fs")).readFileSync(new URL("../index.html", import.meta.url), "utf8"), i = h.indexOf("const fromList = (list, hit, maxAgeMs) => {"), src = h.slice(i, h.indexOf("};", i) + 2), now = Date.now();
  const f = new Function("now", "verify", "ihSportyPageEvent", "IH_SP_LIST_TTL", src + "\nreturn fromList;")(now, (r) => ({ q: r.quoteAgeMs, stale: r.stale }), (x) => x, 6e5);
  const hit = (min) => ({ event: { markets: [1], linesAt: now - min * 6e4 } }), L = { at: now };
  ok(f(L, hit(10), 6e5) && f(L, hit(100), 6e5) === null, "a prediction does not take old list lines first"); ok(f(L, hit(100), 6e6).stale === true && f(L, hit(100), 6e6).q === 6e6, "as a last resort they carry their true age"); }
console.log("ice hockey list-light tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
