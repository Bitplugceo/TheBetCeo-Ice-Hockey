/* LOCKED #57 (owner, 2 Jan 2027): single tap on Book on SportyBet books
   SportyBet only; double-tapping the same button within 350ms books
   Bangbet only instead. One gesture never makes both codes, no Bangbet
   backup is made automatically (Split/Random stay SportyBet only), and
   a booking code shows once, never duplicated. */
import fs from "node:fs";
import { createRequire } from "node:module";
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL", m, x === undefined ? "" : JSON.stringify(x))); };
const R = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, R), "utf8");

const bar = read("parts/14-auto-parlay/05-book-slip-now.js");
ok(bar.includes("🎫 Book on SportyBet"), "button is Book on SportyBet");
ok(/bookTapTimer[\s\S]*?350\)/.test(bar) && bar.includes('bookSlip(snapshot, bk, $("apBookOut"), key, "bangbet")') &&
   bar.includes('key, "sportybet")') && bar.includes("clearTimeout(ctx.bookTapTimer)"),
  "first tap waits 350ms for SportyBet; second tap inside it cancels that and books Bangbet only");
ok(bar.includes("ctx.bookBusy || ctx.multiBusy"), "taps while a booking runs make no second code");

const book = read("parts/14-auto-parlay/05-book-slip-now-02.js");
ok(book.includes("async function bangCode(legs, label, batch)") &&
   book.includes("root.BangBook.make(legs, { sport: 4,"),
  "bangCode books Bangbet with ice hockey sport id 4 (from this repo's history)");
ok(book.includes('worth: function () { return ""; }'),
  "odds decide nothing: the shared module's worth gate is handed in empty (#53)");

const slip = read("parts/14-auto-parlay/05-book-slip-now-03.js");
ok(slip.includes("async function bookSlip(sel, btn, out, expectedKey, mode)") &&
   slip.includes('var bangbetOnly = mode === "bangbet"') &&
   slip.includes("single tap SportyBet only, double tap Bangbet only"),
  "bookSlip takes a mode: sportybet by default, bangbet only on the double tap");
const bangBranch = slip.slice(slip.indexOf("if (bangbetOnly) {"), slip.indexOf("var booked = await bookSafe"));
ok(bangBranch.includes("await bangCode(accepted") && !bangBranch.includes("bookSafe") && bangBranch.includes("return;"),
  "bangbet mode makes the Bangbet code and returns before any SportyBet booking");

for (const f of ["parts/14-auto-parlay/06-run-split-02.js", "parts/14-auto-parlay/06-run-split-03.js"])
  ok(!read(f).includes("bangCode"), f + ": Split/Random make no Bangbet backup");
ok(read("parts/14-auto-parlay/06-run-split.js").includes("c.code !== String(code)"),
  "bkAdd drops an older card with the same code: a code shows once, never duplicated");
ok(read("parts/ORDER-index.html").includes("@@ shared/slip-bangbet.js"),
  "shared/slip-bangbet.js is joined into the page");

/* the restored module itself: a fake Bangbet, sport id 4 on the wire */
const BangBook = createRequire(import.meta.url)("../shared/slip-bangbet.js");
const seen = [];
const fakeFetch = async (url, opts) => {
  const body = String(opts.body).startsWith("{") ? JSON.parse(opts.body) : opts.body; seen.push([url, body]);
  const js = url.endsWith("match/odds")
    ? { result: 1, data: { betradarId: "9001", producer: 3, marketList: [{ markets: [{ id: "225", specifiers: "total=5.5&", active: true, outcomes: [{ id: "12", odds: 1.91, active: true }, { id: "13", odds: 1.83, active: true }] }] }] } }
    : url.endsWith("share") ? { result: 1, data: "BANG01" }
    : { result: 1, data: { items: seen.find(([u]) => u.endsWith("share"))[1].items } };
  return { status: 200, json: async () => js };
};
const leg = { game: { home: "Bears", away: "Wolves", best: { marketKey: "ft", pick: "OVER 5.5", line: 5.5, projection: 7.2, win: 0.75 } },
  book: { eventId: "sr:match:9001", marketId: "225", specifier: "total=5.5", outcomeId: "12" } };
const made = await BangBook.make([leg], { sport: 4, fetch: fakeFetch,
  slip: { worth: () => "", others: () => [], moved: () => [] }, name: (v) => v.game.home });
ok(made.code === "BANG01" && made.legs.length === 1 && made.checked, "Bangbet code made and checked open again", made);
ok(seen[0][1].sportId === "sr:sport:4" && seen.find(([u]) => u.endsWith("share"))[1].items[0].sportId === "sr:sport:4",
  "Bangbet is asked for ice hockey, sport id 4", seen);

const notes = JSON.parse(read("tools/locked-notes.json"));
ok(notes.some((n) => n.n === 57 && /double tap Bangbet/i.test(n.title + n.now)), "locked note 57 recorded");
console.log(`double-tap-book ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
