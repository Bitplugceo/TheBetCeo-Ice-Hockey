/* IH-SB-SNAPSHOT-V1: the cron reads one SportyBet list page through the SHARED gate (owner ih), stores every market
   with its real id, never sends a second request in the same run, pauses on a rate limit, and does nothing while the
   gate says it is the other engine's turn. Run: node tests/snapshot.test.mjs */
const W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
globalThis.fetch = async (u) => { throw new Error("direct fetch " + u); };
function bucket() { const m = new Map(); return { m, get: async (k) => m.has(k) ? { text: async () => m.get(k) } : null, put: async (k, v) => { m.set(k, String(v)); } }; }
function gate(verdicts) { const seen = []; const stub = { fetch: async (u, init) => { const req = JSON.parse(init.body); seen.push(req); const v = verdicts.shift() || { gate: "busy" }; const text = v.text || ""; const meta = Object.assign({}, v); delete meta.text; return new Response(text, { headers: { "X-Gate": JSON.stringify(meta) } }); } };
  return { seen, ns: { idFromName: (n) => n, get: () => stub } }; }
const later = Date.now() + 86400e3;
const page = { bizCode: 10000, data: { totalNum: 2, tournaments: [{ id: "sr:tournament:1", name: "AHL", events: [
  { eventId: "sr:match:111", homeTeamName: "Manitoba Moose", awayTeamName: "Rockford Icehogs", estimateStartTime: later, status: 0, sport: { category: { id: "sr:category:37", name: "USA", tournament: { id: "sr:tournament:1", name: "AHL" } } },
    markets: [{ id: "18", desc: "Over/Under", specifier: "total=5.5", status: 0, favourite: 1, outcomes: [{ id: "12", desc: "Over 5.5", odds: "1.85", isActive: 1 }, { id: "13", desc: "Under 5.5", odds: "1.95", isActive: 1 }] },
      { id: "19", desc: "Home Team Over/Under", specifier: "total=2.5", status: 0, favourite: 1, outcomes: [{ id: "12", desc: "Over 2.5", odds: "1.7", isActive: 1 }, { id: "13", desc: "Under 2.5", odds: "2.1", isActive: 1 }] }] },
  { eventId: "sr:match:222", homeTeamName: "Sim A", awayTeamName: "Sim B", estimateStartTime: later, status: 0, sport: { category: { name: "Simulated Reality League", tournament: { name: "SRL" } } }, markets: [] }] }] } };
const ctx = { waitUntil: (p) => ctx.ps.push(p), ps: [] };
{ const B = bucket(), g = gate([{ gate: "ok", status: 200, at: Date.now(), text: JSON.stringify(page) }]); const env = { BRAIN_BUCKET: B, SB_SHARED_GATE: g.ns, IH_GATE: null };
  ctx.ps = []; await W.scheduled({}, env, ctx); await Promise.all(ctx.ps);
  ok(g.seen.length === 1 && g.seen[0].owner === "ih" && g.seen[0].kind === "read" && /^factsCenter\/pcUpcomingEvents\?sportId=sr%3Asport%3A4&marketId=/.test(g.seen[0].path), "one read through the shared gate as ice hockey: " + JSON.stringify(g.seen[0] && g.seen[0].path));
  const idx = JSON.parse(B.m.get("ih-sb-snapshot/v1/index.json"));
  ok(idx.n === 1 && !idx.partial, "one real match stored, simulated skipped: " + JSON.stringify({ n: idx.n, partial: idx.partial }));
  ok(idx.marketIds.map((m) => m.id).join(",") === "18,19", "SportyBet's own market ids kept: " + JSON.stringify(idx.marketIds.map((m) => m.id)));
  ctx.ps = []; await W.scheduled({}, env, ctx); await Promise.all(ctx.ps);
  ok(g.seen.length === 1, "no second request inside the 10-min gap (" + g.seen.length + ")");
  const r = await W.fetch(new Request("https://ih.local/sporty/snapshot-status?id=sr:match:111"), Object.assign({}, env), ctx); const b = await r.json();
  ok(r.status === 200 && b.snapshot && b.snapshot.n === 1 && b.event && b.event.markets.length === 2, "status route shows the snapshot and one match (" + r.status + ")");
}
{ const B = bucket(), g = gate([{ gate: "ok", status: 200, at: Date.now(), text: JSON.stringify({ bizCode: 19411, message: "rate limit exceeded" }) }]); const env = { BRAIN_BUCKET: B, SB_SHARED_GATE: g.ns };
  ctx.ps = []; await W.scheduled({}, env, ctx); await Promise.all(ctx.ps);
  const meta = JSON.parse(B.m.get("ih-sb-snapshot/v1/meta.json"));
  ok(meta.pausedUntil > Date.now() + 9 * 60e3 && meta.lastErr === "rate_limited", "a rate limit pauses the snapshot 10 min");
}
{ const B = bucket(), g = gate([{ gate: "busy", reason: "turn" }]); const env = { BRAIN_BUCKET: B, SB_SHARED_GATE: g.ns };
  ctx.ps = []; await W.scheduled({}, env, ctx); await Promise.all(ctx.ps);
  const meta = JSON.parse(B.m.get("ih-sb-snapshot/v1/meta.json"));
  ok(!meta.lastAt && !meta.dayCount && meta.lastGateWait && meta.lastGateWait.gate === "busy", "gate busy (table tennis's turn): nothing counted, retried next cron");
}
console.log("ice hockey snapshot tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
