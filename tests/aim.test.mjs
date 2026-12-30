import "./no-pin-open.mjs";
/* LOCKED #1: when SportyBet's list fills two pages or more, reads are aimed at the games of the next hours, so that their lines are young; no read is added, the later games are read too, and nothing is
   taken off by an odd answer. Made-up games and made-up refusals: the ages below show that the plan works, they are no measurement of SportyBet.
   Run: node tests/aim.test.mjs */
import fs from "fs"; import * as K from "../worker/aim.js";
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d !== undefined ? " | " + JSON.stringify(d).slice(0, 600) : "")); } };
{ /* the plan by itself */
  const N = 1e12, H = 36e5, text = (...h) => h.map((x) => '{"estimateStartTime":' + (N + x * H) + "}").join(), A = (soon, t, total, known = 0) => { const m = { soon }; const a = K.soonAnswer(m, t, total, 100, known, N); return [a.kind, a.whole, m.soon]; };
  ok("the ordinary address with the hours", K.soonPath((p) => "x?pageNum=" + p, {}) === "x?pageNum=1&timeline=6" && K.soonPath((p) => "x?pageNum=" + p, { soon: { h: 1.5, p: 2 } }) === "x?pageNum=2&timeline=1.5");
  ok("one page is never aimed at; two are; not for a day after an answer that did not fit", !K.soonMay(1, {}, N) && K.soonMay(2, {}, N) && !K.soonMay(2, { soon: { unknown: true, at: N - 23 * H } }, N) && K.soonMay(2, { soon: { unknown: true, at: N - 25 * H } }, N));
  ok("a page of an hour goes first, at every second read", K.soonNext(2, {}, N - 2 * H, N) && !K.soonNext(2, { soonLast: true }, N - H, N) && K.soonNext(2, { soonLast: true }, N - H / 2, N));
  const a = A(undefined, text(1, 2), 2); ok("the games of the next hours", a[0] === "soon" && a[1] === true && a[2].h === 6, a); const b = A(undefined, text(1, 30), 170); ok("the first page instead: noted, asked again after a day", b[0] === "page" && b[2].unknown === true, b);
  const c = A(undefined, text(1, 2), 140), d = A({ h: 1.5 }, text(1, 1), 250), e = A({ h: 1.5, p: 3 }, text(1, 1), 250); ok("more than fit: fewer hours, and at the fewest the next page", c[2].h === 3 && !c[1] && d[2].h === 1.5 && d[2].p === 2 && !e[2].p, [c, d, e]);
  const f = A(undefined, "", 0, 9), g = A(undefined, "", 0, 0), h = A(undefined, text(1), 1, 9); ok("nothing came although games are known: noted; nothing is known: more hours; too few came: nothing is taken off", f[2].unknown === true && f[0] === "none" && g[2].h === 12 && h[0] === "soon" && h[1] === false, [f, g, h]);
  ok("a copy of five hours counts for a later game only", !K.soonYoung(N - 5 * H, N + H, N) && K.soonYoung(N - 5 * H, N + 20 * H, N) && !K.soonYoung(N - 9 * H, N + 20 * H, N));
  ok("the report says it", /none yet\.$/.test(K.soonTell({}, N)) && /none yet; asked 2 min ago without an answer/.test(K.soonTell({ soonAsked: N - 12e4 }, N)) && !/without/.test(K.soonTell({ soonAsked: N, soon: { h: 6, n: 2, at: N } }, N)) && /window 6 h, 2 games, 1 min ago/.test(K.soonTell({ soon: { h: 6, n: 2, at: N - 6e4 } }, N)) && /NOT understood/.test(K.soonTell({ soon: { unknown: true, at: N } }, N)));
}
const T0 = Date.UTC(2026, 11, 30, 6), M = 6e4; let NOW = T0; Date.now = () => NOW;
const list = Array.from({ length: 700 }, (_, i) => ({ i, t: T0 + i * 15 * M })), order = (i) => (i * 7919) % 1009;
/* the reader out of the joined file */
const src = fs.readFileSync(new URL("../new-worker.js", import.meta.url), "utf8"), cut = src.slice(src.indexOf("var IHS_SPORT ="), src.indexOf("/* LOCKED INPUT ihsRead:")), read = /function ihsReadAt\(.*\n/.exec(src)[0], names = Object.keys(K);
const make = (deps) => new Function(...names, ...Object.keys(deps), cut + read + "; return { ihsRefresh, ihsReadAt };")(...names.map((n) => K[n]), ...Object.values(deps));
const mk = [["18", "Over/Under", "total=5.5"]].map(([id, desc, specifier]) => ({ id, desc, specifier, status: 0, outcomes: [{ id: "12", desc: "Over 5.5", odds: "1.9", isActive: 1 }, { id: "13", desc: "Under 5.5", odds: "1.9", isActive: 1 }] }));
const ev = (g) => ({ eventId: "sr:match:" + (100 + g.i), estimateStartTime: g.t, status: 0, matchStatus: "Not start", homeTeamName: "Home " + g.i, awayTeamName: "Away " + g.i, sport: { id: "sr:sport:4", name: "Ice Hockey", category: { id: "sr:category:1", name: "Sweden", tournament: { id: "sr:tournament:1", name: "League" } } }, markets: mk });
async function day(o) { const m = new Map(), asked = {}, ages = []; let sent = 0; const world = (n) => list.filter((g) => g.t > n && g.t < n + o.keep * 36e5).sort((a, b) => order(a.i) - order(b.i));
  const answer = (url) => { const u = new URL(url), page = Number(u.searchParams.get("pageNum")), tl = Number(u.searchParams.get("timeline")), size = Number(u.searchParams.get("pageSize")); sent++; asked[tl ? "soon" : page] = (asked[tl ? "soon" : page] || 0) + 1; if (o.half && (sent * 7919 + 13) % 101 < 50) return '{"bizCode":19411,"message":"Rate limit exceeded"}'; let l = world(NOW); if (tl && o.knows) l = l.filter((g) => g.t <= NOW + tl * 36e5); return JSON.stringify({ bizCode: 10000, data: { totalNum: l.length, tournaments: [{ id: "sr:tournament:1", name: "League", categoryName: "Sweden", events: l.slice((page - 1) * size, page * size).map(ev) }] } }); };
  const X = make({ ihReadJson: async (_b, k) => (m.has(k) ? JSON.parse(m.get(k)) : null), sbSharedGateFetch: async (_e, url) => ({ status: 200, text: answer(url) }), SB_SHARED_BASE: "https://x/", bbSportyJson: null, BB_SPORTY_CORS: null }), P = "ih-sb-snapshot/v1/", get = (k) => JSON.parse(m.get(P + k)); if (o.off) m.set(P + "meta.json", JSON.stringify({ soon: { unknown: true, at: T0 + 9e9 } }));
  for (NOW = T0; NOW < T0 + o.hours * 36e5; NOW += 5 * M) { await X.ihsRefresh({ BRAIN_BUCKET: { put: async (k, v) => { m.set(k, String(v)); } } }, NOW); if (NOW > T0 + 120 * M) { const g = list.find((x) => x.t > NOW + 20 * M), s = get("snap.json"), e = s.events.find((x) => x.eventId === "sr:match:" + (100 + g.i)); ages.push(e ? (NOW - X.ihsReadAt(get("index.json"), e)) / M : 999); } }
  const s = get("snap.json"); return { asked, sent, ages, snap: s, left: s.events.length, all: world(NOW).length }; }
{ /* a day with this engine's own reader */
  const run = async (o) => { const r = await day(Object.assign({ knows: true, half: false, keep: 56, hours: 26 }, o)); r.ages.sort((x, y) => x - y); return Object.assign(r, { mid: r.ages[r.ages.length >> 1], most: r.ages[Math.floor(r.ages.length * 0.9)] }); };
  const [good, half, was, wasHalf, no] = [await run({}), await run({ half: true }), await run({ off: true }), await run({ half: true, off: true }), await run({ knows: false })], few = (r) => Object.assign({}, r, { ages: undefined, snap: undefined });
  ok("no read is added", good.sent <= was.sent + 1 && half.sent <= wasHalf.sent * 1.03 + 1, [good.sent, was.sent, half.sent, wasHalf.sent]);
  ok("a game about to start has younger lines, above all when every second read is refused", good.mid < was.mid && half.mid < wasHalf.mid && half.most < wasHalf.most, [good, was, half, wasHalf].map((r) => [r.mid, r.most]));
  ok("every page is still read, and the later games stay", [1, 2, 3].every((p) => good.asked[p] >= 12) && good.asked.soon > good.sent * 0.4 && good.left >= good.all - 8, few(good));
  ok("SportyBet does not know the question: its answer is kept as page 1, and it is asked once more after a day at the earliest", no.asked.soon <= 2 && no.left >= no.all - 8, few(no));
  console.log("  simulated: middle age " + was.mid + " -> " + good.mid + " min; half refused " + wasHalf.mid + " -> " + half.mid + ", nine of ten within " + wasHalf.most + " -> " + half.most + "; reads " + wasHalf.sent + " -> " + half.sent);
}
console.log(`aimed read tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
