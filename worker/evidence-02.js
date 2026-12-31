/* Batch 2 immutable prediction evidence, server receipt validation, daily
   report, retention plan and drift/rollback foundations. A price value is
   validated here and never copied into an evidence row or a report: the
   receipt itself stays with the pick, receiptRef is identity/status only. */
import { hashOf, scopeOf, teamPidOf, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS } from "./registry.js";

export const numOrNull = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));
export const RECEIPT_WHY = ["PRICE_NOT_PUBLISHED", "LINE_MISSING", "SIDE_UNKNOWN", "MARKET_NOT_IN_STASH", "LINE_NOT_IN_LADDER", "NO_PRICE_PASS_RECEIPT", "NO_RECEIPT_RECORDED"];
const PLAYED = ["ft", "team_a", "team_b", "handicap", "p1"];

/* Server-side receipt validation: the clean() semantics of
   shared/price-receipt.js reimplemented hockey-side so the shared file is
   untouched. A phone's receipt is rebuilt field by field; an impossible
   price becomes PRICE_MISSING, never a number anyone can lean on. */
export function validateReceipt(r) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return null;
  const capturedAt = numOrNull(r.capturedAt); if (!(capturedAt > 0)) return null;
  const price = (v) => { const n = numOrNull(v); return n !== null && n > 1 && n < 1000 ? n : null; };
  const text = (v, n) => (v === null || v === undefined || String(v) === "" ? null : String(v).slice(0, n));
  const p = price(r.price), quoteAt = numOrNull(r.quoteAt);
  const marketKey = String(r.marketKey || "").toLowerCase().slice(0, 24);
  return { v: 1, status: p !== null ? "PRICED" : "PRICE_MISSING",
    reason: p !== null ? null : (RECEIPT_WHY.includes(r.reason) ? r.reason : RECEIPT_WHY[0]),
    book: /sporty/i.test(String(r.book || "")) ? "sportybet" : String(r.book || "unknown").toLowerCase().slice(0, 40) || "unknown",
    marketKey, played: PLAYED.includes(marketKey), marketId: text(r.marketId, 24),
    specifier: text(r.specifier, 80), outcomeId: text(r.outcomeId, 24),
    side: String(r.side || "").toLowerCase().slice(0, 16), line: numOrNull(r.line),
    price: p, oppositePrice: price(r.oppositePrice),
    mainLine: typeof r.mainLine === "boolean" ? r.mainLine : null,
    quoteAt: quoteAt > 0 ? quoteAt : null, capturedAt,
    snapshotAgeMs: quoteAt > 0 ? Math.max(0, capturedAt - quoteAt) : null,
    sourceRoute: text(r.sourceRoute, 40) || "line-stash", eventId: text(r.eventId, 90) || "" };
}

/* One immutable evidence row beside the mutable ledger record. Candidates,
   flag state, registry ids, settlement basis and input hash are recorded;
   price values are not. Interval fields stand null until Batch 3 fills them. */
export function predictionEvidenceRow(rec) {
  if (!rec || !rec.eventId) return null;
  const markets = (Array.isArray(rec.markets) ? rec.markets : []).map((m) => ({
    key: String(m.k || m.key || ""), line: numOrNull(m.line),
    chosenLine: numOrNull(m.chosenLine), side: m.side || null,
    q: numOrNull(m.q !== undefined ? m.q : m.s1),
    qLo: numOrNull(m.qLo), qHi: numOrNull(m.qHi), nEff: numOrNull(m.nEff),
    push: numOrNull(m.push), proj: numOrNull(m.proj),
    basis: m.basis === "ot-inclusive" ? "ot-inclusive" : "regulation",
    pick: m.pick || null, reason: m.reason || m.heldPick || null }));
  const candidates = (Array.isArray(rec.candidates) ? rec.candidates : Object.keys(rec.windows || {}))
    .map((c) => typeof c === "string" ? { key: c, c: null, d: null, sigR: null, nEff: null }
      : { key: String(c.key || ""), c: numOrNull(c.c), d: numOrNull(c.d), sigR: numOrNull(c.sigR), nEff: numOrNull(c.nEff) })
    .filter((c) => c.key).sort((a, b) => (a.key < b.key ? -1 : 1));
  const team = (name, id) => ({ name: String(name || ""), pid: teamPidOf(id, name),
    provisional: !/^sr:competitor:\d+$/.test(String(teamPidOf(id, name) || "")) });
  const teams = { home: team(rec.home, rec.hid), away: team(rec.away, rec.aid) };
  const receipt = validateReceipt(rec.priceReceipt);
  const receiptRef = receipt
    ? { status: receipt.status, book: receipt.book, marketKey: receipt.marketKey, line: receipt.line, capturedAt: receipt.capturedAt, quoteAt: receipt.quoteAt }
    : { status: "PRICE_MISSING", book: null, marketKey: null, line: null, capturedAt: Number(rec.at) || null, quoteAt: null };
  const sc = scopeOf(rec.league, rec.cat);
  const core = { fixtureId: String(rec.eventId), madeAt: Number(rec.at) || null,
    build: String(rec.build || ""), modelVersion: String(rec.model || ""),
    flagState: Object.assign({}, EVIDENCE_FLAGS), teams,
    league: { name: rec.league || null, cat: rec.cat || null, group: sc.group, playable: sc.playable },
    candidates, markets, receiptRef, startAt: Number(rec.start) || null,
    observedAt: Number(rec.at) || null, knownAt: Number(rec.at) || null,
    fetchedAt: Number(rec.rx) || null,
    qualityFlags: [rec.bg ? "background" : null,
      teams.home.provisional || teams.away.provisional ? "provisional_identity" : null,
      sc.group === "unknown" ? "unknown_league" : null].filter(Boolean) };
  core.inputsHash = hashOf([core.fixtureId, core.startAt, core.teams, core.markets, candidates.map((c) => c.key)]);
  core.predId = "pred-" + hashOf([core.fixtureId, core.madeAt, core.build, core.inputsHash]);
  return Object.assign({ v: 1 }, core);
}

/* replay proof: a stored row verifies its own hash and reproduces its markets */
export function replayEvidence(row) {
  if (!row || !row.predId) return { ok: false, reason: "no_row", markets: [] };
  const inputsHash = hashOf([row.fixtureId, row.startAt, row.teams, row.markets, (row.candidates || []).map((c) => c.key)]);
  const predId = "pred-" + hashOf([row.fixtureId, row.madeAt, row.build, inputsHash]);
  const ok = inputsHash === row.inputsHash && predId === row.predId;
  return { ok, reason: ok ? null : "hash_mismatch", markets: JSON.parse(JSON.stringify(row.markets || [])), predId: row.predId };
}

export const pct = (a, b) => (b > 0 ? Math.round((100 * a) / b) : null);
/* daily coverage report: counts and percents only, never a price value */
export function dailyCoverageReport(input) {
  const cov = (input && input.coverage) || {}, id = (input && input.identity) || {},
    tn = (input && input.tournaments) || {}, pr = (input && input.predictions) || {},
    cl = (input && input.closing) || {};
  const slots = cl.bySlot || {};
  const captured = (slots["T-60"] || 0) + (slots["T-15"] || 0) + (slots.last || 0);
  return { v: 1, day: (input && input.day) || null, flags: Object.assign({}, EVIDENCE_FLAGS),
    retentionDays: Object.assign({}, EVIDENCE_RETENTION_DAYS),
    fixtures: cov.fixtures || 0, copies: cov.copies || 0, lines: cov.lines || 0, shut: cov.shut || 0,
    pricesPresent: cov.pricesPresent || 0, pricesMissing: cov.pricesMissing || 0,
    quoteAtPresent: cov.quoteAtPresent || 0, quoteAtMissing: cov.quoteAtMissing || 0,
    quoteAge: cov.quoteAge || {}, byBook: cov.byBook || {}, byMarket: cov.byMarket || {},
    byLeague: cov.byLeague || {},
    identity: id, identityResolvedPct: pct(id.resolved || 0, id.teams || 0),
    tournaments: tn, predictions: pr, closing: cl,
    closeCapturedPct: pct(captured, captured + (slots.missed || 0)),
    inventoryPaths: (input && input.inventoryPaths) || 0,
    seasonDrops: (input && input.seasonDrops) || null,
    drift: (input && input.drift) || null };
}

/* retention: day shards older than their kind's limit are deletable;
   registries and anything unrecognised are never in the plan */
export function retentionPlan(keys, now) {
  const dayMs = 864e5, out = [];
  for (const k of Array.isArray(keys) ? keys : []) {
    const m = /^ih-evidence2\/(predictions|closing|coverage|reports)\/(\d{4}-\d{2}-\d{2})\.json$/.exec(String(k));
    if (!m) continue;
    const keep = m[1] === "coverage" || m[1] === "reports" ? EVIDENCE_RETENTION_DAYS.coverage : EVIDENCE_RETENTION_DAYS[m[1]];
    if (Date.parse(m[2] + "T00:00:00Z") < (Number(now) || Date.now()) - keep * dayMs) out.push(k);
  }
  return out.sort();
}

/* drift foundations (placeholder thresholds, labelled): a collapse in
   coverage or closing capture against the previous day raises an alarm;
   rollback demotes consumers to recording-only and deletes no rows. The
   proof bar in later batches governs restoration. */
export function driftCheck(today, prev) {
  const alarms = [];
  if (!today || !prev) return { v: 1, alarms, placeholder: true };
  const drop = (key, label) => {
    const a = Number(today[key]) || 0, b = Number(prev[key]) || 0;
    if (b >= 20 && a < b * 0.5) alarms.push(label + "_collapse");
  };
  drop("fixtures", "fixtures"); drop("lines", "lines");
  if (Number(prev.closeCapturedPct) >= 50 && Number(today.closeCapturedPct) < Number(prev.closeCapturedPct) - 25)
    alarms.push("closing_capture_drop");
  return { v: 1, alarms, placeholder: true };
}
export function rollbackState(flags, drift) {
  const alarms = (drift && drift.alarms) || [];
  const next = Object.assign({}, flags || EVIDENCE_FLAGS);
  const actions = [];
  if (alarms.length) {
    for (const k of Object.keys(next)) if (next[k] === "live") { next[k] = "recording"; actions.push("demote_" + k); }
  }
  return { v: 1, flags: next, actions, deletesRows: false, alarms };
}
