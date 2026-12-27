/* The tracker asks only for games that can be over and the live clock follows only games that are on. */
/* LOCKED NOTE #1179 (LOCKED #1179): issue 256. Fixed for good, see LOCKED-NOTES.md. */
import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"); let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error("page part missing: " + a); return html.slice(i, j); };
const now = Date.now(), iso = (h) => new Date(now + h * 36e5).toISOString(), sd = (v) => Date.parse(v) || 0;
const d = new Function("safeParseDate", cut("const IH_GAME_CAN_END_MS", "async function refreshTrackedPickResults") + "\nreturn { due: ihTrackerResultDue, asked: g_ihResultAskedAt };")(sd);
ok(!d.due({ eventId: "1", eventDate: iso(4) }, now), "a game that has not started is not asked for"); ok(d.due({ eventId: "1", eventDate: iso(-2.5) }, now), "a game that can be over is");
d.asked.set("1", now - 6e4); ok(!d.due({ eventId: "1", eventDate: iso(-2.5) }, now), "and not again a minute later");
{ const due = (mins, asked) => { d.asked.set("1", now - asked * 6e4); return d.due({ eventId: "1", eventDate: iso(-mins / 60) }, now); }; ok([due(150, 5), due(150, 1), due(150, 60), due(60, 60), due(600, 60)].join() === "true,false,true,false,true", "#256 a result that is still missing is asked for again after five minutes, and only for a game that can be over: " + [due(150, 5), due(150, 1), due(150, 60), due(60, 60), due(600, 60)]); }
const m = new Function("g_trackerState", "safeParseDate", cut("function pendingTrackedEventIdsByLeague", "function ihLivePollDelayMs") + "\nreturn pendingTrackedEventIdsByLeague();")({ activePicks: [["1", 20], ["2", -1], ["3", -30]].map(([e, h]) => ({ eventId: e, league: "nhl", resultStatus: "pending", eventDate: iso(h) })) }, sd);
ok(JSON.stringify([...m].map(([k, v]) => [k, [...v]])) === '[["nhl",["2"]]]', "the live clock follows only the game that is on");
console.log(`ice hockey tracker light tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
