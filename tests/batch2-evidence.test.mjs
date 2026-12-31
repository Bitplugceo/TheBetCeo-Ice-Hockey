/* Batch 2 evidence (owner approved all 22, 2026-12-31): coverage/field inventory
   presence-only, season drop counters, identity + tournament registries with
   quarantine/unknown, immutable prediction evidence + server receipt validation
   + append-only CAS, closing T-60/15/last three books, daily report, retention
   730/730/400, drift/rollback foundations. Recording only, zero added requests,
   no price shown. Fail-first. */
import fs from "node:fs";
const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
let fail = 0, pass = 0;
const ok = (n, c) => { if (c) pass++; else { fail++; console.log("  FAIL " + n); } };
const NOW = Date.UTC(2026, 11, 31, 12, 0, 0);

let R = null, E = null, C = null, P = null;
try { R = await import("../worker/registry.js"); } catch (e) { console.log("  registry missing: " + e.message); }
try { E = await import("../worker/evidence.js"); } catch (e) { console.log("  evidence missing: " + e.message); }
try { C = await import("../worker/closing.js"); } catch (e) { console.log("  closing missing: " + e.message); }
try { P = await import("../worker/evidence-pass.js"); } catch (e) { console.log("  evidence-pass missing: " + e.message); }
ok("modules load", !!(R && E && C && P));

if (R) {
  ok("retention 730/730/400", R.EVIDENCE_RETENTION_DAYS.predictions === 730 && R.EVIDENCE_RETENTION_DAYS.closing === 730 && R.EVIDENCE_RETENTION_DAYS.coverage === 400);
  ok("flags live (owner live-immediately)", Object.values(R.EVIDENCE_FLAGS).every((v) => v === "live"));
  /* identity: canonical id, alias merge, quarantine never merge */
  const reg = R.buildIdentityRegistry([
    { id: "sr:competitor:123", name: "Boston Bruins", source: "gismo", at: NOW },
    { id: 123, name: "Bruins", source: "bangbet", at: NOW },
    { id: "sr:competitor:999", name: "Boston Bruins", source: "gismo", at: NOW },
    { name: "Mystery HC", source: "superbet", at: NOW },
  ], null, NOW);
  ok("canonical pid", !!reg.teams["sr:competitor:123"]);
  ok("alias merged same id", reg.teams["sr:competitor:123"].names.length === 2);
  ok("same name different ids quarantined", reg.teams["sr:competitor:123"].status === "quarantined" && reg.teams["sr:competitor:999"].status === "quarantined" && reg.quarantine.length >= 1);
  ok("name-only provisional", Object.values(reg.teams).some((t) => t.provisional && t.names[0].name === "Mystery HC"));
  const counts = R.identityCounts(reg);
  ok("identity counts", counts.teams === 3 && counts.resolved === 2 && counts.quarantined === 2);
  /* tournament registry: 13 scoped + explicit unknown */
  ok("13 scoped groups", R.SCOPE_GROUPS.length === 13);
  ok("scope NHL", R.scopeOf("NHL", "USA").group === "NHL" && R.scopeOf("NHL", "USA").playable);
  ok("scope Slovak Extraliga unknown", R.scopeOf("Extraliga", "Slovakia").group === "unknown" && !R.scopeOf("Extraliga", "Slovakia").playable);
  ok("scope empty unknown", R.scopeOf("", "").group === "unknown");
  const tn = R.buildTournamentRegistry([
    { tid: "sr:tournament:1", name: "NHL", cat: "USA", source: "gismo", at: NOW },
    { tid: "sr:tournament:2", name: "Mystery League", cat: "Nowhere", source: "gismo", at: NOW },
  ], null, NOW);
  ok("tournament scoped edition", tn.editions["sr:tournament:1"].group === "NHL" && tn.editions["sr:tournament:1"].playable === true);
  ok("tournament unknown explicit", tn.editions["sr:tournament:2"].group === "unknown" && tn.editions["sr:tournament:2"].playable === false);
  ok("format unknown stays unknown", tn.editions["sr:tournament:1"].periods === "unknown");
  const tc = R.tournamentCounts(tn);
  ok("tournament counts", tc.editions === 2 && tc.scoped === 1 && tc.unknown === 1);
}

if (E) {
  /* field inventory: paths counted, values never stored */
  const inv = E.fieldInventory([{ a: 1, b: { c: "secret-value", d: [{ e: 2 }] } }]);
  ok("inventory paths", inv.seen["a"] === 1 && inv.seen["b.c"] === 1 && inv.seen["b.d[].e"] === 1);
  ok("inventory stores no values", !JSON.stringify(inv).includes("secret-value"));
  /* coverage from book copies: counts only, no price value out */
  const copies = [
    { book: "bangbet", id: "42", at: NOW - 10 * 60e3, quoteAt: NOW - 12 * 60e3, start: NOW + 3600e3, home: "A", away: "B", league: "NHL", p: { "18|5.5": [1.9, 1.9], "406|": [1.5, 2.5] }, shut: { "19|2.5": NOW } },
    { book: "superbet", id: "42", at: NOW - 100 * 60e3, quoteAt: null, start: NOW + 3600e3, home: "A", away: "B", league: "NHL", p: { "410|-1.5": [2.1, 1.7] } },
  ];
  const cov = E.coverageCounters(copies, NOW);
  ok("coverage fixtures/books", cov.fixtures === 1 && cov.copies === 2 && cov.byBook.bangbet.copies === 1);
  ok("coverage lines/prices counted", cov.lines === 3 && cov.pricesPresent === 6 && cov.shut === 1);
  ok("coverage quote age buckets", cov.quoteAge.fresh30 === 1 && cov.quoteAge.unknown === 1);
  ok("coverage by league group", cov.byLeague.NHL.fixtures === 1);
  ok("coverage carries no price value", !JSON.stringify(cov).includes("1.9") && !JSON.stringify(cov).includes("2.1"));
  const merged = E.mergeCounters(cov, cov);
  ok("merge doubles", merged.lines === 6 && merged.byBook.bangbet.copies === 2);
  /* season drop counters */
  const drops = E.seasonDropCounters([
    { _id: 1, teams: { home: { uid: 1 }, away: { uid: 2 } }, status: { _id: 100 }, time: { uts: NOW / 1000 - 86400 }, result: { home: 3, away: 2 }, periods: { p1: { home: 1, away: 0 }, p2: { home: 1, away: 1 }, p3: { home: 1, away: 1 } } },
    { _id: 2, walkover: true, teams: { home: { uid: 1 }, away: { uid: 2 } } },
    { _id: 3, postponed: true, teams: { home: { uid: 1 }, away: { uid: 2 } } },
    { _id: 4, teams: { home: { uid: 1 }, away: { uid: 2 } }, status: { _id: 50 }, time: { uts: NOW / 1000 + 86400 } },
    { _id: 5, teams: { home: { uid: 1 }, away: { uid: 2 } }, status: { _id: 100 }, time: { uts: NOW / 1000 - 86400 }, result: { home: 2, away: 2, period: "ot" }, periods: {} },
    null,
  ], NOW);
  ok("drops listed/kept", drops.listed === 6 && drops.kept === 1);
  ok("drops reasons", drops.walkover === 1 && drops.postponed === 1 && drops.not_finished === 1 && drops.no_regulation === 1 && drops.malformed === 1);
  /* receipt validation server-side */
  const good = E.validateReceipt({ capturedAt: NOW, price: 1.9, oppositePrice: 1.9, book: "SportyBet", marketKey: "ft", marketId: "18", side: "over", line: 5.5, quoteAt: NOW - 60e3, eventId: "42" });
  ok("receipt priced rebuilt", good.status === "PRICED" && good.book === "sportybet" && good.snapshotAgeMs === 60e3);
  const bad = E.validateReceipt({ capturedAt: NOW, price: 0.5, book: "x".repeat(90), marketKey: "ft", side: "over", line: 5.5, reason: "nonsense" });
  ok("receipt impossible price missing", bad.status === "PRICE_MISSING" && bad.price === null && bad.reason === "PRICE_NOT_PUBLISHED" && bad.book.length <= 40);
  ok("receipt no capturedAt rejected", E.validateReceipt({ price: 1.9 }) === null);
  /* prediction evidence row: content-addressed, no price value, replay */
  const rec = { eventId: "42", at: NOW, start: NOW + 3600e3, build: "b1", model: "m1", league: "NHL", cat: "USA",
    home: "Boston Bruins", away: "Toronto Maple Leafs", hid: "sr:competitor:123", aid: "sr:competitor:456",
    markets: [{ k: "ft", line: 5.5, side: "over", q: 0.61, push: 0, pick: "over", basis: "regulation" },
              { k: "handicap", line: -1.5, side: "home", q: 0.55, push: 0.02, pick: null, reason: "ev", basis: "ot-inclusive" }],
    candidates: ["rated", "last5"], priceReceipt: { capturedAt: NOW, price: 1.91, book: "bangbet", marketKey: "ft", side: "over", line: 5.5, quoteAt: NOW - 60e3, eventId: "42" } };
  const row = E.predictionEvidenceRow(rec);
  ok("row ids content-addressed", /^pred-/.test(row.predId) && !!row.inputsHash);
  ok("row same input same id", E.predictionEvidenceRow(rec).predId === row.predId);
  ok("row league group + teams pid", row.league.group === "NHL" && row.teams.home.pid === "sr:competitor:123");
  ok("row receipt ref no price", row.receiptRef.status === "PRICED" && !JSON.stringify(row).includes("1.91"));
  ok("row basis stored", row.markets[1].basis === "ot-inclusive");
  ok("replay ok", E.replayEvidence(row).ok === true);
  const tampered = JSON.parse(JSON.stringify(row)); tampered.markets[0].q = 0.99;
  ok("replay tamper caught", E.replayEvidence(tampered).ok === false);
  ok("row without eventId null", E.predictionEvidenceRow({}) === null);
  /* daily report counts only */
  const rep = E.dailyCoverageReport({ day: "2026-12-31", coverage: cov, identity: { teams: 3, resolved: 2 }, tournaments: { editions: 2, scoped: 1, unknown: 1 }, predictions: { rows: 1 }, closing: { rows: 2, bySlot: { "T-60": 1, "T-15": 1, last: 0, missed: 1 } } });
  ok("report shape", rep.day === "2026-12-31" && rep.retentionDays.predictions === 730 && rep.closeCapturedPct === 67);
  ok("report no price", !JSON.stringify(rep).includes("1.9"));
  /* retention plan */
  const plan = E.retentionPlan([
    "ih-evidence2/predictions/2024-01-01.json", "ih-evidence2/predictions/2026-12-30.json",
    "ih-evidence2/closing/2024-01-01.json", "ih-evidence2/coverage/2025-01-01.json",
    "ih-evidence2/coverage/2026-12-30.json", "ih-evidence2/registry/teams.json", "other/2020-01-01.json",
  ], NOW);
  ok("retention deletes old only", plan.length === 3 && plan.every((k) => !k.includes("2026-12-30") && !k.includes("registry")));
  /* drift + rollback foundations */
  const drift = E.driftCheck({ fixtures: 10, lines: 20, closeCapturedPct: 40 }, { fixtures: 100, lines: 200, closeCapturedPct: 90 });
  ok("drift alarms on collapse", drift.alarms.length >= 2);
  ok("drift quiet when steady", E.driftCheck({ fixtures: 100, lines: 200, closeCapturedPct: 90 }, { fixtures: 100, lines: 200, closeCapturedPct: 90 }).alarms.length === 0);
  const rb = E.rollbackState(R ? R.EVIDENCE_FLAGS : {}, drift);
  ok("rollback demotes, deletes nothing", rb.actions.length >= 1 && rb.deletesRows === false);
}

if (C) {
  ok("slots", C.slotFor(60) === "T-60" && C.slotFor(15) === "T-15" && C.slotFor(3) === "last" && C.slotFor(90) === null && C.slotFor(-1) === null);
  const fixture = { id: "42", start: NOW + 14 * 60e3, league: "NHL", cat: "USA" };
  const copies = [
    { book: "bangbet", id: "42", at: NOW - 5 * 60e3, quoteAt: NOW - 6 * 60e3, start: fixture.start, p: { "18|5.5": [1.9, 1.9], "406|": [1.5, 2.5], "446:1|1.5": [1.8, 2.0], "18|99.5": [1.9, 1.9] }, shut: { "19|2.5": NOW } },
    { book: "sportybet", id: "42", at: NOW - 8 * 60e3, quoteAt: null, start: fixture.start, p: { "18|5.5": [1.85, 1.95] } },
    { book: "superbet", id: "42", at: NOW - 20 * 60e3, quoteAt: null, start: fixture.start, p: { "410|-1.5": [2.1, 1.7] } },
  ];
  const rows = C.closingRowsFor(fixture, copies, NOW);
  const live = rows.filter((r) => !r.missed);
  ok("closing three books", new Set(live.map((r) => r.book)).size === 3);
  ok("closing slot T-15 measured", live.every((r) => r.slot === "T-15" && r.minutesBeforeStart === 14));
  ok("closing insane line excluded", !live.some((r) => r.line === 99.5));
  ok("closing winner recorded never played", live.some((r) => r.marketKey === "winner" && r.played === false));
  ok("closing p1 basis regulation, handicap ot", live.find((r) => r.marketKey === "p1").basis === "regulation" && live.find((r) => r.marketKey === "handicap").basis === "ot-inclusive");
  ok("closing shut recorded suspended", live.some((r) => r.suspended === true && r.priceSide === null));
  ok("missed T-60 recorded not backfilled", rows.some((r) => r.missed && r.slot === "T-60"));
  ok("closeOf fresh only", !!C.closeOf(live.filter((r) => r.marketKey === "ft"), NOW + 9 * 60e3) && C.closeOf(live, fixture.start + 3600e3) === null);
  const cc = C.closingCounts(rows);
  ok("closing counts", cc.bySlot["T-15"] === live.length && cc.bySlot.missed === 1 && cc.fixtures === 1);
}

if (P) {
  /* in-memory R2 with CAS onlyIf semantics */
  const mem = new Map();
  const bucket = {
    get: async (k) => mem.has(k) ? { etag: mem.get(k).etag, text: async () => mem.get(k).text } : null,
    put: async (k, text, opt) => {
      const cur = mem.get(k);
      if (opt && opt.onlyIf && opt.onlyIf.etagDoesNotMatch === "*" && cur) return null;
      if (opt && opt.onlyIf && opt.onlyIf.etagMatches && (!cur || cur.etag !== opt.onlyIf.etagMatches)) return null;
      const etag = "e" + Math.random(); mem.set(k, { text: String(text), etag }); return { etag };
    },
    list: async ({ prefix }) => ({ objects: [...mem.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })), truncated: false }),
    delete: async (keys) => { (Array.isArray(keys) ? keys : [keys]).forEach((k) => mem.delete(k)); },
  };
  const env = { BRAIN_BUCKET: bucket };
  const start = NOW + 14 * 60e3;
  const input = {
    copies: [{ book: "bangbet", id: "42", at: NOW - 5 * 60e3, quoteAt: NOW - 6 * 60e3, start, home: "Boston Bruins", away: "Toronto Maple Leafs", league: "NHL", p: { "18|5.5": [1.9, 1.9] } }],
    fixtures: [{ id: "42", start, league: "NHL", cat: "USA", home: "Boston Bruins", away: "Toronto Maple Leafs", hid: "sr:competitor:123", aid: "sr:competitor:456" }],
    payloads: [{ data: { tournaments: [{ name: "NHL", events: [{ eventId: "42" }] }] } }],
    records: [{ eventId: "42", at: NOW, start, league: "NHL", cat: "USA", home: "Boston Bruins", away: "Toronto Maple Leafs", hid: "sr:competitor:123", aid: "sr:competitor:456",
      markets: [{ k: "ft", line: 5.5, side: "over", q: 0.61, pick: "over", basis: "regulation" }],
      priceReceipt: { capturedAt: NOW, price: 1.9, book: "bangbet", marketKey: "ft", side: "over", line: 5.5, quoteAt: NOW - 60e3, eventId: "42" } }],
  };
  const out1 = await P.evidencePass(env, input, NOW);
  ok("pass ok counts only", out1.ok === true && out1.predictions.written === 1 && out1.closing.written >= 1);
  ok("pass report no price", !JSON.stringify(out1).includes("1.9"));
  const out2 = await P.evidencePass(env, input, NOW + 60e3);
  ok("append-only: same prediction refused", out2.predictions.written === 0 && out2.predictions.refused === 1);
  const keys = [...mem.keys()];
  ok("day shards written", keys.some((k) => k.startsWith("ih-evidence2/predictions/2026-12-31")) && keys.some((k) => k.startsWith("ih-evidence2/closing/")) && keys.some((k) => k.startsWith("ih-evidence2/coverage/")) && keys.some((k) => k.startsWith("ih-evidence2/reports/")));
  ok("registries written", keys.includes("ih-evidence2/registry/teams.json") && keys.includes("ih-evidence2/registry/tournaments.json"));
  const covDay = JSON.parse(mem.get(keys.find((k) => k.startsWith("ih-evidence2/coverage/"))).text);
  ok("coverage passes summed + inventory", covDay.passes === 2 && covDay.inventory && covDay.inventory.seen["data.tournaments[].name"] >= 1);
  ok("stored prediction no price value", !mem.get(keys.find((k) => k.startsWith("ih-evidence2/predictions/"))).text.includes("1.9"));
  const rep = await P.evidenceReport(env, "2026-12-31");
  ok("report route data", rep && rep.day === "2026-12-31" && rep.predictions.rows === 1);
}

/* wiring: scheduled tick + route + season drops, no workflow edit */
const worker = read("parts/ORDER-new-worker.js");
ok("route part in ORDER", worker.includes("20-evidence2-route.js"));
const dispatch = read("parts/19-server/18-worker-v3-default.js");
ok("dispatch evidence v2", dispatch.includes("/evidence/v2/"));
ok("scheduled evidence pass wired", dispatch.includes("ihEvidence2Tick") && dispatch.includes("ihEvidence2SportyInput"));
const season = read("tools/season-store.mjs");
ok("season drops wired", season.includes("seasonDropCounters"));

console.log("batch2-evidence: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
