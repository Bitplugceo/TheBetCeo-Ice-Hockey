/* LOCKED #56 (owner, 2 Jan 2027): book SportyBet directly. Bangbet
   picks are translated to SportyBet catalogue ids, main line/market
   only, one SportyBet code of at most 50; odds display only. */
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL", m, x === undefined ? "" : JSON.stringify(x))); };
const R = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, R), "utf8");
const L = await import("../worker/book-lines.js");
const T = Date.now(), M = 60000, names = { home: "Home Town", away: "Away City" };
const copy = (book, min, p, more) => Object.assign({ v: 1, book, at: T - min * M, p, shut: {}, own: {} }, more);
/* Bangbet main total 6.5; SportyBet catalogue holds that same main
   line (odds 2.01/1.79) and a handicap main the catalogue prices too */
const J = L.joinLines([
  copy("sportybet", 5, { "18|6.5": [2.01, 1.79], "410|-1.5": [1.95, 1.85] }),
  copy("bangbet", 1, { "18|5.5": [1.65, 2.2], "18|6.5": [1.91, 1.91], "18|7.5": [2.5, 1.5],
    "410|-2.5": [1.5, 2.5], "410|-1.5": [1.9, 1.9], "410|-0.5": [2.6, 1.45] })], names, T);
const ft = J.markets.filter((m) => m.id === "18"), hcp = J.markets.filter((m) => m.id === "410");
ok(ft.length === 1 && ft[0].specifier === "total=6.5" && ft[0].cbMain === true,
  "main line/market only: catalogue market 18, main total 6.5, no alternate", ft);
ok(ft[0].outcomes.map((o) => o.id).join() === "12,13" &&
   ft[0].outcomes.map((o) => o.odds).join() === "2.01,1.79",
  "odds display only: SportyBet catalogue odds of the same main line, not Bangbet's", ft[0].outcomes);
ok(hcp.length === 1 && hcp[0].outcomes.map((o) => o.id).join() === "1714,1715" &&
   hcp[0].outcomes.map((o) => o.odds).join() === "1.95,1.85",
  "handicap catalogue outcome ids 1714/1715 with display odds", hcp);
/* catalogue on another line: no odds shown, line still served/booked */
const J2 = L.joinLines([
  copy("sportybet", 5, { "18|5.5": [1.9, 1.9] }),
  copy("bangbet", 1, { "18|6.5": [1.91, 1.91] })], names, T);
ok(J2.markets.length === 1 && J2.markets[0].specifier === "total=6.5" &&
   J2.markets[0].outcomes.every((o) => !("odds" in o)),
  "no catalogue odds for this line: none invented, main line still stands", J2.markets);
/* page: direct SportyBet booking, translation, no Bangbet code */
const page = read("parts/14-auto-parlay/05-book-slip-now-02.js");
ok(page.includes("LOCKED NOTE #56") && page.includes("SlipBook.run") &&
   page.includes('"/sporty/book"') && page.includes("BangBook.make"),
  "page books SportyBet directly through the worker; Bangbet only via bangCode (#57 double tap)");
ok(/"225": "18"/.test(page) && /"223": "410"/.test(page) && /1714/.test(page) &&
   /display only/.test(page),
  "Bangbet picks translated to SportyBet catalogue ids; odds display only");
ok(read("parts/ORDER-index.html").includes("@@ shared/slip-bangbet.js") &&
   fs.existsSync(new URL("shared/slip-bangbet.js", R)),
  "Bangbet booking module back in the page for the double tap (#57)");
const worker = read("parts/19-server/16-book-translated.js");
ok(worker.includes("IH_BOOK_CATALOGUE") && !/"406": 1/.test(worker),
  "worker drops winner/non-catalogue markets before SportyBet");
const notes = JSON.parse(read("tools/locked-notes.json"));
ok(notes.some((n) => n.n === 56 && /SportyBet directly/i.test(n.title + n.now)),
  "locked note 56 recorded");
console.log(`sportybet-direct-book ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
