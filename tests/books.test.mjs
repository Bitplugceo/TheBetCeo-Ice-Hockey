/* LOCKED NOTE #47 (LOCKED #47): chosen by the owner, see LOCKED-NOTES.md. */
/* The two extra bookmakers (Bangbet, Superbet): prices are read rightly, games are asked soonest first, a refusal is respected, nothing old is handed out, and they come after all other work of the timer.
   Made-up games only. The markets come from worker/books-sport.js, so the same text stands in the engines that have this reader. */
import fs from "node:fs"; import * as K from "../worker/books.js"; import * as N from "../worker/books-sport.js";
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d !== undefined ? " | " + JSON.stringify(d).slice(0, 500) : "")); } };
const T0 = Date.UTC(2026, 11, 30, 18), M = 60e3, H = 36e5, ID = Object.keys(N.MARKETS);
/* one market as Bangbet writes it, with prices 1.8, 1.9, 2 ... */
const mk = (id, l, q, more) => { const [ids, ln, part] = N.MARKETS[id]; return Object.assign({ id, specifiers: (ln ? ln + "=" + l + "&" : "") + (part ? part + "=" + q + "&" : ""), active: true, outcomes: ids.map((o, i) => ({ id: o, odds: 1.8 + i / 10, active: true })).reverse() }, more); };
const bang = (id, list) => ({ data: { id: "sr:match:" + id, betradarId: "sr:match:" + id, marketList: [{ markets: list }] } }), key = (id, l, q) => id + (N.MARKETS[id][2] ? ":" + q : "") + "|" + (N.MARKETS[id][1] ? l : "");
{
  const p = K.bangbetPrices(bang(7, ID.map((id) => mk(id, 2.5, 1)))); ok("Bangbet: every market of this engine is read, sides in their own order whatever order they come in", ID.every((id) => JSON.stringify(p[key(id, 2.5, 1)]) === JSON.stringify(N.MARKETS[id][0].map((_o, i) => 1.8 + i / 10))) && Object.keys(p).length === ID.length, p);
  const lined = ID.filter((id) => N.MARKETS[id][1]), id = lined[0], shut = mk(id, 3.5, 1), one = mk(id, 4.5, 1), odd = mk(id, 5.5, 1), other = mk(id, 6.5, 1); shut.active = false; one.outcomes[0].active = false; odd.outcomes[0].odds = 1; other.specifiers += "variant=x&";
  ok("a closed market, a closed side, a price of 1, a market with another condition and one without its line are left out", !Object.keys(K.bangbetPrices(bang(7, [shut, one, odd, other, mk(id, "", 1), { id: "999999", active: true, specifiers: "", outcomes: [] }]))).length);
  const part = ID.filter((x) => N.MARKETS[x][2])[0]; if (part) ok("a part of the game without its number is left out", !Object.keys(K.bangbetPrices(bang(7, [Object.assign(mk(part, 1.5, 1), { specifiers: N.MARKETS[part][1] ? N.MARKETS[part][1] + "=1.5&" : "" })]))).length);
  ok("broken answers give nothing and never throw", [null, {}, { data: null }, { data: [] }, { data: { marketList: [null, 3, { outcomes: null }] } }].every((x) => !Object.keys(K.bangbetPrices(x)).length && !Object.keys(K.superbetPrices(x)).length));
}
if (N.SUPER) {
  const of = (no) => { const [id, where] = N.SUPER.markets[no], [ids, ln] = N.MARKETS[id], sp = where === "first" ? "2" + (ln ? "-2.5" : "") : where === "last" ? "2.5-2" : ln ? "2.5" : null, team = ids[0] !== "12"; return { id, team, k: id + (where ? ":2" : "") + "|" + (ln ? "2.5" : ""), odds: (names) => [1, 0].map((side) => ({ marketId: Number(no), specialBetValue: sp, status: "active", price: 1.7 + side / 10, code: names ? null : team ? String(side + 1) : side ? "-" : "+", name: team ? (side ? "Guests (-2.5)" : "Hosts (2.5)") : side ? "Poniżej 2.5" : "Powyżej 2.5" })) }; };
  const all = Object.keys(N.SUPER.markets).map(of), game = (odds) => ({ data: [{ betradarId: "7", matchName: "Hosts·Guests", odds }] });
  const a = K.superbetPrices(game(all.flatMap((x) => x.odds(false)))); ok("Superbet: every market of this engine, over and home first although it lists them last", all.every((x) => JSON.stringify(a[x.k]) === "[1.7,1.8]") && Object.keys(a).length === all.length, a);
  const named = all.filter((x) => N.MARKETS[x.id][1]), b = K.superbetPrices(game(named.flatMap((x) => x.odds(true)))); ok("Superbet: the side by its name where it sends no code", named.every((x) => JSON.stringify(b[x.k]) === "[1.7,1.8]"), b);
  ok("Superbet: half a line, a closed side, or a side it can not name is no price", !Object.keys(K.superbetPrices(game([all[0].odds(false)[0]]))).length && !Object.keys(K.superbetPrices(game(all[0].odds(false).map((o, i) => (i ? { ...o, status: "blocked" } : o))))).length && !Object.keys(K.superbetPrices(game(named[0].odds(true).map((o) => ({ ...o, name: "?" }))))).length);
}
const store = () => { const m = new Map(); return { m, B: { get: async (k) => (m.has(k) ? { text: async () => m.get(k) } : null), put: async (k, v) => { m.set(k, String(v)); }, delete: async (k) => { for (const x of [].concat(k)) m.delete(x); } } }; };
const listOf = (games, total) => ({ data: { total: total || games.length, data: [{ matchVoList: games.map(([id, at, l]) => ({ id: "sr:match:" + id, betradarId: "sr:match:" + id, scheduledTime: at, homeTeamName: "H" + id, awayTeamName: "A" + id, tournamentName: l || "Some league" })) }] } });
const full = ID.flatMap((id) => (N.MARKETS[id][2] ? [1, 2] : [1]).map((q) => mk(id, 2.5, q))), firstLine = key(ID[0], 2.5, 1);
const web = (games, over = {}) => { const calls = []; return { calls, fetch: async (url, init) => { calls.push([url, init && init.body ? JSON.parse(init.body) : null]); const r = over.any ? over.any(url, init) : null; if (r) return r; const j = (x) => ({ status: 200, text: async () => JSON.stringify(x) });
  if (url === K.BOOKS.bangbet.list) return j(listOf(games)); if (url === K.BOOKS.bangbet.event) return j(bang(JSON.parse(init.body).matchId.split(":")[2], full)); return j({ data: [] }); } }; };
const games = [[1, T0 + 5 * H], [2, T0 + 30 * M], [3, T0 + 2 * H], [4, T0 + 1 * H], [8, T0 + 60 * H], [9, T0 + H, "Simulated Reality League"], [10, T0 - H]], asked = (w, from = 0) => w.calls.slice(from).filter((c) => c[0] === K.BOOKS.bangbet.event).map((c) => c[1].matchId.split(":")[2]).join();
{
  const { m, B } = store(), env = { BRAIN_BUCKET: B }, w = web(games); await K.booksTick(env, w, T0);
  ok("first run: the list, then the soonest games first; no started game, no simulated one, none that is days away", asked(w) === "2,4,3,1" && w.calls[0][0] === K.BOOKS.bangbet.list && w.calls[0][1].sportId === "sr:sport:" + N.SPORT, w.calls);
  let n = w.calls.length; await K.booksTick(env, w, T0 + 5 * M); ok("5 minutes later nothing is new", asked(w, n) === ""); n = w.calls.length; await K.booksTick(env, w, T0 + 26 * M); ok("after 25 minutes the games close to the start are read again", asked(w, n) === "2,4", w.calls.slice(n));
  const r = await K.booksRead(env, "sr:match:4", T0 + 40 * M); ok("the kept prices come back with bookmaker and time", r.length === 1 && r[0].book === "bangbet" && r[0].at === T0 + 26 * M && r[0].p[firstLine][0] === 1.8, r);
  ok("prices older than 90 minutes, of a started game or of an unknown one are never handed out", !(await K.booksRead(env, 1, T0 + 91 * M)).length && (await K.booksRead(env, 1, T0 + 89 * M)).length === 1 && !(await K.booksRead(env, 4, T0 + H + M)).length && !(await K.booksRead(env, 99, T0)).length && !(await K.booksRead(env, "x/../y", T0)).length);
  const h = K.booksHealth(JSON.parse(m.get(K.BOOKS_PREFIX + "meta.json")), T0 + 26 * M).join("\n"); ok("the hourly report counts and shows no price", /bangbet: last answer 0 min ago/.test(h) && !/1\.8/.test(h) && K.booksHealth(null, T0).length === Object.keys(K.BOOKS).length, h);
  await K.booksTick(env, web(games.filter((g) => g[0] !== 2)), T0 + 5 * H - M); ok("a game that is long over is thrown away", !m.has(K.BOOKS_PREFIX + "bangbet/2.json") && m.has(K.BOOKS_PREFIX + "bangbet/3.json"), [...m.keys()]);
}
for (const [name, status, wait] of [["429", 429, 15 * M], ["403", 403, 6 * H]]) {
  const { m, B } = store(), env = { BRAIN_BUCKET: B }, w = web(games, { any: (u) => (u.includes("bangbet") ? { status, text: async () => "no" } : null) }), c = () => w.calls.filter((x) => x[0].includes("bangbet")).length; await K.booksTick(env, w, T0);
  ok("refused with " + name + ": one request, then a long wait", c() === 1 && JSON.parse(m.get(K.BOOKS_PREFIX + "meta.json")).bangbet.pausedUntil === T0 + wait); await K.booksTick(env, w, T0 + wait - M); const still = c(); await K.booksTick(env, w, T0 + wait + M); ok("nothing is asked during the wait, one request after it (" + name + ")", still === 1 && c() === 2, [still, c()]);
}
{
  const { m, B } = store(), env = { BRAIN_BUCKET: B }, big = Array.from({ length: 640 }, (_x, i) => [2000 + i, T0 + 2 * H + i * M]), pages = []; let list = big;
  const w = web(big, { any: (u, i) => { if (u !== K.BOOKS.bangbet.list) return null; const q = JSON.parse(i.body).pageNo; pages.push(q); return { status: 200, text: async () => JSON.stringify(listOf(list.slice((q - 1) * 300, q * 300), list.length)) }; } });
  for (let t = 0; t < 40; t += 5) await K.booksTick(env, w, T0 + t * M); const g = () => Object.keys(JSON.parse(m.get(K.BOOKS_PREFIX + "meta.json")).bangbet.games).length, bangs = w.calls.filter((c) => c[0].includes("bangbet")).length;
  ok("a list of more than 300 games is read page by page, then rests", pages.join() === "1,2,3" && g() === 640, [pages, g()]); ok("never more than a few games in a run", bangs <= 8 * N.PER_RUN + 3, bangs); list = big.slice(0, 100); await K.booksTick(env, w, T0 + 41 * M); ok("games that are no longer listed go", g() === 100, g());
}
{
  const w = web(games); let threw = false; try { await K.booksTick({ BRAIN_BUCKET: { get: async () => { throw new Error("storage"); } } }, w, T0); } catch (_e) { threw = true; } ok("a memory that can not be read: nobody is asked", threw && !w.calls.length);
  const { m, B } = store(), w2 = web(games, { any: (u) => (u === K.BOOKS.bangbet.event ? { status: 200, text: async () => JSON.stringify(bang(555, full)) } : null) }); await K.booksTick({ BRAIN_BUCKET: B }, w2, T0); ok("an answer about another game is not kept", ![...m.keys()].some((k) => k.includes("/bangbet/")), [...m.keys()]);
}
{ /* the price of another bookmaker at exactly the same market, line and side */
  const id = ID.find((x) => N.MARKETS[x][1] && !N.MARKETS[x][2]), kb = (over) => Object.assign({ v: 1, book: "bangbet", id: "7", at: T0 - 10 * M, start: T0 + H, home: "Red Lions", away: "Blue Tigers", p: { [id + "|2.5"]: [1.8, 2.05], [id + "|3.5"]: [2.4, 1] } }, over), q = { id: 7, at: T0, market: id, line: 2.5, side: 1, home: "Red Lions", away: "Blue Tigers" }, P = (l, o) => K.shadowPrice(l, Object.assign({}, q, o), T0);
  const a = P([kb()]); ok("the price, its other side, the bookmaker and the age are noted", a.status === "PRICED" && a.price === 2.05 && a.oppositePrice === 1.8 && a.book === "bangbet" && a.line === 2.5 && a.quoteAt === T0 - 10 * M && a.ageMs === 10 * M, a);
  ok("another line, a price of 1, no line, an unknown market or side give no price and say why", ["LINE_NOT_LISTED", "LINE_NOT_LISTED", "NO_LINE", "NO_LINE", "MARKET_NOT_LISTED", "MARKET_NOT_LISTED"].join() === [P([kb()], { line: 3 }), P([kb()], { line: 3.5 }), P([kb()], { line: null }), P([kb()], { line: "x" }), P([kb()], { market: "0" }), P([kb()], { side: 5 })].map((x) => (x.price ? "PRICE" : x.reason)).join());
  ok("too old, teams the other way round, or no bookmaker: no price", P([kb({ at: T0 - 91 * M })]).reason === "TOO_OLD" && P([kb({ home: "Blue Tigers", away: "Red Lions" })]).reason === "TEAM_ORDER_UNKNOWN" && P([]).reason === "NO_OTHER_BOOK" && P(null).reason === "NO_OTHER_BOOK");
  const second = P([kb({ p: {} }), kb({ book: "superbet", at: T0 - 20 * M })]); ok("the second bookmaker counts where the first has not this line", second.book === "superbet" && second.price === 2.05, second);
  const { m, B } = store(), got = []; m.set(K.BOOKS_PREFIX + "bangbet/7.json", JSON.stringify(kb())); const w = web(games), put = (n) => (v) => { got[n] = v; };
  await K.shadowPrices(B, [Object.assign({}, q, { put: put(0) }), Object.assign({}, q, { id: "sr:match:7", side: 0, put: put(1) }), Object.assign({}, q, { at: T0 - 31 * M, put: put(2) }), Object.assign({}, q, { id: 8, put: put(3) })], T0);
  ok("read from the storage only; a prediction saved half an hour late gets no price of another moment", got[0].price === 2.05 && got[1].price === 1.8 && got[2].reason === "SAVED_LATE" && got[3].reason === "NO_OTHER_BOOK" && !w.calls.length, got);
  let threw = false; try { await K.shadowPrices(null, [Object.assign({}, q, { put: () => { throw new Error("x"); } })], T0); } catch (_e) { threw = true; } ok("a fault here never stops the saving", !threw);
  const t = K.shadowTell([{ paid: 1.9 }, { shadowPrice: got[0] }, { shadowPrice: got[2] }, { }, null]); ok("the report counts and shows no price", /of 3 predictions 1 had .*, 1 got one .*bangbet 1; middle age 10 min.*, 1 have none \(SAVED_LATE 1\)/.test(t) && !/2\.05|1\.8/.test(t), t);
}
{ /* the timer: everything else first */
  const { B } = store(), order = [], all = [], real = { waitUntil: (p) => all.push(p) }, last = K.booksLast(real, async (u) => { order.push("book"); return { status: 503, text: async () => "" }; });
  last.ctx.waitUntil(new Promise((f) => setTimeout(() => { order.push("lines"); f(); }, 20))); last.ctx.waitUntil(Promise.reject(new Error("a part that fails"))); last.run(B, T0); await Promise.all(all); ok("the other work is done first, and a part of it that fails stops nothing", order[0] === "lines" && order.includes("book"), order);
  const src = fs.readFileSync(new URL("../parts/19-server/18-worker-v3-default.js", import.meta.url), "utf8"), a = src.indexOf("async scheduled("), b = src.slice(a, src.indexOf("\n};", a) < 0 ? undefined : src.indexOf("\n};", a)); ok("the timer of this engine calls it", /booksLast\(ctx\)/.test(b) && /last\.run\(env\.[A-Z_]+, /.test(b), b.slice(0, 200));
}
console.log(`extra bookmaker tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
