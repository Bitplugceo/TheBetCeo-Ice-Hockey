/* LOCKED #54 (owner, 2 Jan 2027): main line only. Of each market only
   the main (mid) line is served, predicted and booked — main total
   6.5, never alternate 5.5/4.5. SportyBet stays market-level only
   (#53); odds/Superbet stay deleted. */
import fs from "node:fs"; import { createRequire } from "node:module";
let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL", m, x === undefined ? "" : JSON.stringify(x))); };
const R = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, R), "utf8");
const L = await import("../worker/book-lines.js");
const T = Date.now(), M = 60000, names = { home: "Home Town", away: "Away City" };
const copy = (book, min, p, more) => Object.assign({ v: 1, book, at: T - min * M, p }, more);
/* Bangbet lists 4.5 / 5.5 / 6.5 / 7.5; the balanced pair (main) is 6.5 */
const J = L.joinLines([
  copy("sportybet", 5, { "18|5.5": [1.9, 1.9] }),
  copy("bangbet", 1, { "18|4.5": [1.4, 2.8], "18|5.5": [1.65, 2.2], "18|6.5": [1.91, 1.91], "18|7.5": [2.5, 1.5],
    "410|-2.5": [1.5, 2.5], "410|-1.5": [1.9, 1.9], "410|-0.5": [2.6, 1.45] })], names, T);
ok(!!J, "join returns lines");
const ft = J.markets.filter((m) => m.id === "18"), hcp = J.markets.filter((m) => m.id === "410");
ok(ft.length === 1 && ft[0].specifier === "total=6.5" && ft[0].cbMain === true,
  "worker serves main total 6.5 only, not alternate 5.5/4.5/7.5", ft.map((m) => m.specifier));
ok(hcp.length === 1 && /-1\.5/.test(hcp[0].specifier), "worker serves main handicap only", hcp.map((m) => m.specifier));
ok(J.catalogue.includes("18") && ft[0].sportyListed === true,
  "SportyBet market-level catalogue still carried (its 5.5 line is not served)");
ok(J.markets.every((m) => m.book === "bangbet" && m.outcomes.every((o) => !("paid" in o))),
  "Bangbet lines only; odds display only from SportyBet catalogue same main line (#56)");
/* closed box: only the middle shut line stays */
const S = L.joinLines([copy("bangbet", 1, {}, { shut: { "18|4.5": T - M, "18|5.5": T - M, "18|6.5": T - M } })], names, T);
ok(S && S.markets.length === 1 && S.markets[0].specifier === "total=5.5" && S.markets[0].suspended === true,
  "closed box keeps its middle line alone", S && S.markets.map((m) => m.specifier));
/* booking fallback: current main only, never an alternate */
const Slip = createRequire(import.meta.url)("../shared/slip-book.js");
const row = (l, x) => Object.assign({ id: "18", specifier: "total=" + l, status: 0,
  outcomes: [{ id: "12", isActive: 1 }, { id: "13", isActive: 1 }] }, x);
const bk = (l) => ({ eventId: "sr:match:7", marketId: "18", specifier: "total=" + l, outcomeId: "12" });
const ladder = [row(4.5), row(5.5), row(6.5, { cbMain: true }), row(7.5)];
ok(Slip.lines({ book: bk(5.5), markets: ladder }).map((r) => r.line).join() === "6.5",
  "refused alternate leg may move only to the main line 6.5");
ok(Slip.lines({ book: bk(6.5), markets: ladder }).length === 0,
  "refused main leg has no alternate fallback");
ok(Slip.lines({ book: bk(4.5), markets: [row(4.5), row(5.5), row(6.5)] }).map((r) => r.line).join() === "5.5",
  "unmarked ladder: middle line alone");
/* page ladder + no alternate helper */
ok(/sp !== String\(q\.specifier/.test(read("parts/05-games-and-lines/05-bookmaker-names-02.js")),
  "page ladder holds the main line alone");
ok(!/bestAlt/.test(read("parts/08-engine/11-ih-intervals.js")), "bestAlt deleted");
const notes = JSON.parse(read("tools/locked-notes.json"));
ok(notes.some((n) => n.n === 54 && /main line only/i.test(n.title + n.now)), "locked note 54 recorded");
console.log(`main-line-only ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
