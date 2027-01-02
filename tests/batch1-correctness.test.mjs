/* Batch 1 correctness (owner approved all 22, 2026-12-31): scope, quarter lines,
   absolute bounds, verified, freshness/push EV, settlement basis/void, booking price,
   this-engine-only rule, keep-fields. Fail-first. */
import fs from "node:fs";
const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
let fail = 0, pass = 0;
const ok = (n, c) => { if (c) pass++; else { fail++; console.log("  FAIL " + n); } };

/* --- page scope module, evaluated standalone --- */
let S = null;
try {
  const src = read("parts/03-leagues-and-teams/08-ih-scope.js");
  const fn = new Function("window", src + "\nreturn window.IHBatch1;");
  S = fn({});
} catch (e) { console.log("  scope module missing/broken: " + e.message); }
ok("scope module loads", !!S);
if (S) {
  for (const [name, cat] of [["NHL", "USA"], ["AHL", "USA"], ["KHL", "Russia"], ["SHL", "Sweden"],
    ["Liiga", "Finland"], ["DEL", "Germany"], ["Extraliga", "Czech Republic"], ["National League", "Switzerland"],
    ["ICE Hockey League", "Austria"], ["HockeyAllsvenskan", "Sweden"], ["Mestis", "Finland"], ["ECHL", "USA"],
    ["PWHL", "USA"], ["National Hockey League", "USA"], ["American Hockey League", "USA"]])
    ok("in scope " + cat + " " + name, S.scope(name, cat).playable === true && !!S.scope(name, cat).group);
  for (const [name, cat, why] of [["OHL", "Canada", "junior"], ["U20 World Championship", "International", "junior"],
    ["Friendly International", "International", "exhibition"], ["Simulated Reality League", "Simulated", "simulated"],
    ["SRL", "Simulated", "simulated"], ["Mystery League", "Nowhere", "unknown"], ["", "", "unknown"],
    ["Extraliga", "Slovakia", "unknown"], ["National League", "France", "unknown"], ["DEL2", "Germany", "unknown"]])
    ok("out of scope " + name, S.scope(name, cat).playable === false);
  ok("league groups filled, no G?", Object.keys(S.groups).length >= 13 && !Object.values(S.groups).includes("G?"));

  /* absolute bounds + quarter steps */
  ok("ft 5.5 sane", S.lineSane("ft", 5.5));
  ok("ft 5.25 quarter sane", S.lineSane("ft", 5.25));
  ok("ft 15.5 insane", !S.lineSane("ft", 15.5));
  ok("ft 0.5 insane", !S.lineSane("ft", 0.5));
  ok("p1 5.5 insane", !S.lineSane("p1", 5.5));
  ok("p1 1.5 sane", S.lineSane("p1", 1.5));
  ok("team 9.5 insane", !S.lineSane("team_a", 9.5));
  ok("handicap -6.5 sane", S.lineSane("handicap", -6.5));
  ok("handicap -12.5 insane", !S.lineSane("handicap", -12.5));
  ok("handicap 0 sane (push possible)", S.lineSane("handicap", 0));
  ok("5.3 not a quarter step", !S.lineSane("ft", 5.3));
  ok("winner never sane/playable", !S.lineSane("winner", 0) && !S.lineSane("winner_total", 5.5));

  /* verified: earned, extreme disagreement blocks */
  ok("alone verified", S.verified(null, 5.5).ok === true);
  ok("same verified", S.verified({ bangbet: 5.5 }, 5.5).ok === true);
  ok("near widened not blocked", S.verified({ bangbet: 7 }, 5.5).ok === true && S.verified({ bangbet: 7 }, 5.5).widen > 0);
  ok("extreme disagreement blocked", S.verified({ bangbet: 8.5, other: 9.5 }, 5.5).ok === false);
  ok("one extreme one same not blocked", S.verified({ bangbet: 8.5, other: 5.5 }, 5.5).ok === true);

  ok("no price gate stands (1 Jan 2027)", !S.priceGate && !S.ev);
  /* settlement basis + void distinct */
  ok("ft regulation", S.basis("ft") === "regulation" && S.basis("team_b") === "regulation" && S.basis("p1") === "regulation");
  ok("handicap ot-inclusive", S.basis("handicap") === "ot-inclusive");
  ok("void is void not push", S.voidStatus() === "void");
}

/* --- wiring in page/worker text --- */
const htmlParts = fs.readdirSync(new URL("../parts/08-engine", import.meta.url)).join(" ");
ok("scope part in ORDER", read("parts/ORDER-index.html").includes("08-ih-scope.js"));
ok("eligibility uses scope", read("parts/08-engine/07-get-league-market-eligibility.js").includes("IHBatch1"));
ok("readInputs quarter step", /0\.25|quarter/i.test(read("parts/08-engine/09-run-model-03.js")));
ok("decision pass, no price gate", read("parts/08-engine/03-last5-apply-gate-02.js").includes("ihDecisionPass"));
ok("decision pass settlement basis stored", read("parts/08-engine/03-last5-apply-gate-02.js").includes("settlementBasis"));
ok("void distinct in settle", read("parts/11-settle-picks/08-period-scoreline-for-pick.js").includes('"void"'));
ok("manual handicap validated", read("parts/11-settle-picks/03-prompt-manual-settle-value-03.js").includes("handicap"));
ok("booking SportyBet direct, Bangbet double-tap only sport 4 (#56/#57)", read("parts/14-auto-parlay/05-book-slip-now-02.js").includes("SlipBook.run") && read("parts/14-auto-parlay/05-book-slip-now-02.js").includes("sport: 4"));
ok("worker sanity before join", read("worker/book-lines.js").includes("lineSane"));
ok("worker verified on market", read("worker/book-lines.js").includes("verified"));
ok("worker quoteAt kept", read("worker/books-02.js").includes("quoteAt"));
ok("winner_total note fixed", !read("tools/locked-notes.json").includes("Winner & Total stay"));
ok("rule 1 this engine only", read("AGENTS.md").includes("this engine only") && read("CLAUDE.md").includes("this engine only"));
ok("no fix-for-all rule", !/^## Rule 1: a fix for one/m.test(read("AGENTS.md")));
ok("audit prompt no other engines", !read("AUDIT-PROMPT.md").includes("other five engines"));
void htmlParts;
console.log("batch1-correctness: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
