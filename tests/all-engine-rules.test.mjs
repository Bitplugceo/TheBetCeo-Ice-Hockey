/* Owner 2 Jan 2027, LOCKED #58 all-engine rules in ice hockey: slip header exact with
   display-only odds before booking, code once, Forget clears codes, NO PLAY
   grade NaN and hidden from Tracked Picks, leagues only with matches that
   day, notifications batched with 🏒 and no pause/reopen flap. */
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL " + m); } };
const R = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, R), "utf8");
const book = read("parts/14-auto-parlay/05-book-slip-now.js");
const book2 = read("parts/14-auto-parlay/05-book-slip-now-02.js");
const book3 = read("parts/14-auto-parlay/05-book-slip-now-03.js");
const bind = read("parts/14-auto-parlay/07-bind-02.js");
const tracked = read("parts/10-tracked-picks/25-render-tracked-picks.js");
const tracked2 = read("parts/10-tracked-picks/25-render-tracked-picks-02.js");
const leagues = read("parts/04-data-sources/04-load-league-options-03.js");
const notify = read("parts/17-phone-app/06-app-notify.js");
const edge = read("parts/12-learner/39-edge-lab-two-1-w.js");
const push = read("parts/19-server/19-push-route-03.js");
/* 5 slip header exact, odds before booking display-only, omitted if missing */
ok(book.includes('"Slip · " + snapshot.length + " Leg"'), "slip header Slip · N Legs exact case");
ok(book.includes('" · Odds "') && book.includes("slipOddsOf"), "odds in header before booking");
ok(/display only/.test(book) && !book.includes("b.paid"), "header odds display only, no price in slip stats");
/* code once: booking output does not repeat the code that Booked codes shows */
ok(!book3.includes("SportyBet code ' + esc(code)"), "SportyBet code not duplicated in booking output");
ok(!book2.includes('"Bangbet code " + r.code'), "Bangbet code not duplicated in booking output");
/* Forget all predictions clears codes too */
ok(/forgetAll[\s\S]*bkReset\(\)/.test(bind) && /forgetAll[\s\S]*rndReset\(\)/.test(bind), "Forget clears booked + random codes");
ok(!bind.includes("booking codes stay"), "Forget no longer says codes stay");
/* 3 NO PLAY hidden from Tracked Picks, grade NaN, winner never shown */
ok(tracked.includes("ihTrackedNoPlay"), "tracked filter hides NO PLAY rows");
ok(!tracked.includes('p.marketKey === "winner" ||'), "winner rows not shown in Tracked Picks");
ok(tracked2.includes("ihTrackedNoPlay(p)") && tracked2.includes('"NaN"'), "NO PLAY grade is NaN in tracked row");
/* 7 leagues only with matches selected day: no full-catalogue fallback */
ok(!leagues.includes("full league catalogue instead"), "no full league catalogue fallback");
/* 10 notifications: own emoji, batched settled, pause/reopen flap guard */
ok(notify.includes("🏒") && push.includes("🏒 Ice Hockey"), "notifications carry 🏒");
ok(notify.includes("settledBatch"), "app settled notifications batched, not flood");
ok(edge.includes("IH_EL_PAUSE_NOTIFIED") && edge.includes("12 * 36e5"), "pause/reopen flap cooldown");
ok(edge.includes("🏒"), "pause/reopen notifications carry 🏒");
console.log(`all-engine-rules ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
