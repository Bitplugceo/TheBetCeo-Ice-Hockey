/* Batch 2 evidence pass: registries, coverage, closing and prediction rows
   from copies/fixtures/payloads already read in this cron pass. Zero added
   upstream requests, recording only, counts only in every return/report.
   Storage is append-only day shards under ih-evidence2/ with CAS writes
   (etagMatches / etagDoesNotMatch): an existing predId/closeId is refused,
   never replaced. Retention prunes day shards past 730/730/400 days once a
   day. A failure here changes no pick: callers catch and carry on. */
import { buildIdentityRegistry, buildTournamentRegistry, identityCounts, tournamentCounts, hashOf, EVIDENCE_FLAGS } from "./registry.js";
import { closingRowsFor, closingCounts } from "./closing.js";
import { coverageCounters, fieldInventory, mergeCounters, mergeInventory, predictionEvidenceRow, dailyCoverageReport, retentionPlan, driftCheck, rollbackState } from "./evidence.js";

export const EVIDENCE_PREFIX = "ih-evidence2/";
const JSON_TYPE = { httpMetadata: { contentType: "application/json" } };
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);

async function getJson(B, key) {
  try {
    const o = await B.get(key);
    if (!o) return { value: null, etag: null };
    return { value: JSON.parse(await o.text()), etag: o.etag || null };
  } catch (_e) { return { value: null, etag: null, unreadable: true }; }
}
/* CAS update: read, mutate, write only if the etag still matches; retry a
   bounded number of times. fn returns false to skip the write. */
async function updateJson(B, key, seed, fn) {
  for (let i = 0; i < 6; i++) {
    const { value, etag, unreadable } = await getJson(B, key);
    if (unreadable) return { ok: false, error: "unreadable" };
    const next = value && typeof value === "object" ? value : JSON.parse(JSON.stringify(seed));
    if (fn(next) === false) return { ok: true, skipped: true, value: next };
    const put = await B.put(key, JSON.stringify(next),
      Object.assign({}, JSON_TYPE, { onlyIf: etag ? { etagMatches: etag } : { etagDoesNotMatch: "*" } }));
    if (put !== null) return { ok: true, value: next };
  }
  return { ok: false, error: "cas_contended" };
}
/* append-only rows into day shards: existing id refused, never replaced */
export async function appendEvidenceRows(B, kind, rows, idOf, timeOf) {
  const list = (Array.isArray(rows) ? rows : []).filter(Boolean);
  let written = 0, refused = 0;
  const byDay = new Map();
  for (const r of list) {
    const k = EVIDENCE_PREFIX + kind + "/" + dayOf(Number(timeOf(r)) || Date.now()) + ".json";
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(r);
  }
  for (const [key, dayRows] of byDay) {
    let dayWritten = 0, dayRefused = 0;
    const res = await updateJson(B, key, { v: 1, rows: {} }, (v) => {
      dayWritten = 0; dayRefused = 0;
      v.rows = v.rows && typeof v.rows === "object" ? v.rows : {};
      let changed = false;
      for (const r of dayRows) {
        const id = idOf(r);
        if (!id || id === "__proto__") { dayRefused++; continue; }
        if (Object.prototype.hasOwnProperty.call(v.rows, id)) { dayRefused++; continue; }
        v.rows[id] = r; dayWritten++; changed = true;
      }
      if (!changed) return false;
    });
    /* a CAS/store failure writes nothing: never count it as written */
    if (res && res.ok) { written += dayWritten; refused += dayRefused; }
    else refused += dayWritten + dayRefused;
  }
  return { written, refused };
}

async function registryStep(B, fixtures, copies, now) {
  const idObs = [], tnObs = [];
  for (const f of fixtures) {
    if (f.home) idObs.push({ id: f.hid, name: f.home, source: "fixture", at: now });
    if (f.away) idObs.push({ id: f.aid, name: f.away, source: "fixture", at: now });
    if (f.league || f.tid) tnObs.push({ tid: f.tid, name: f.league, cat: f.cat, source: "fixture", at: now });
  }
  for (const c of copies) {
    if (c.home) idObs.push({ name: c.home, source: c.book, at: now });
    if (c.away) idObs.push({ name: c.away, source: c.book, at: now });
    if (c.league) tnObs.push({ name: c.league, cat: c.cat, source: c.book, at: now });
  }
  const out = {};
  for (const [key, build, obs, counts, name] of [
    ["registry/teams.json", buildIdentityRegistry, idObs, identityCounts, "identity"],
    ["registry/tournaments.json", buildTournamentRegistry, tnObs, tournamentCounts, "tournaments"],
  ]) {
    let next = null;
    await updateJson(B, EVIDENCE_PREFIX + key, {}, (v) => {
      next = build(obs, v && (v.teams || v.editions) ? v : null, now);
      const strip = (x) => { const c = JSON.parse(JSON.stringify(x || {})); delete c.at; return hashOf(c); };
      if (v && (v.teams || v.editions) && strip(v) === strip(next)) return false;
      Object.keys(v).forEach((k) => delete v[k]);
      Object.assign(v, next);
    });
    out[name] = counts(next);
  }
  return out;
}

async function pruneStep(B, now) {
  if (!B.list || !B.delete) return { pruned: 0 };
  const keys = [];
  let cursor;
  do {
    const l = await B.list(cursor ? { prefix: EVIDENCE_PREFIX, cursor, limit: 1000 } : { prefix: EVIDENCE_PREFIX, limit: 1000 });
    for (const o of (l && l.objects) || []) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
  } while (cursor && keys.length < 20000);
  const plan = retentionPlan(keys, now);
  if (plan.length) await B.delete(plan);
  return { pruned: plan.length };
}

/* input: {copies, fixtures, payloads, records, seasonDrops} — all already
   read. Returns counts only. */
export async function evidencePass(env, input, now) {
  const B = env && env.BRAIN_BUCKET;
  if (!B) return { ok: false, error: "no_store" };
  now = Number(now) || Date.now();
  const copies = (input && input.copies) || [], fixtures = (input && input.fixtures) || [];
  const out = { ok: true, flags: Object.assign({}, EVIDENCE_FLAGS) };
  out.registry = await registryStep(B, fixtures, copies, now);

  /* closing from copies grouped by fixture; fixtures known from copies too */
  const byFixture = new Map();
  for (const f of fixtures) if (f.id) byFixture.set(String(f.id), f);
  for (const c of copies) {
    if (!c.id) continue;
    const id = String(c.id);
    if (!byFixture.has(id)) byFixture.set(id, { id, start: c.start, league: c.league, cat: c.cat, home: c.home, away: c.away });
  }
  const closeRows = [];
  for (const f of byFixture.values()) {
    /* closing scheduling: capture slots before start, and for 2h after
       start record any uncaptured slot as missed (never backfilled) */
    if (!(Number(f.start) > 0) || Number(f.start) - now > 75 * 60e3 || now - Number(f.start) > 120 * 60e3) continue;
    closeRows.push(...closingRowsFor(f, copies.filter((c) => String(c.id) === String(f.id)), now));
  }
  out.closing = Object.assign(closingCounts(closeRows),
    await appendEvidenceRows(B, "closing", closeRows, (r) => r.closeId, (r) => r.capturedAt));

  out.predictions = await appendEvidenceRows(B, "predictions",
    ((input && input.records) || []).map(predictionEvidenceRow).filter(Boolean),
    (r) => r.predId, (r) => r.madeAt);

  /* coverage + inventory summed into the day file; daily report beside it */
  const day = dayOf(now), cov = coverageCounters(copies, now);
  const inv = input && input.payloads && input.payloads.length ? fieldInventory(input.payloads) : null;
  let dayCov = null, dayInv = null;
  await updateJson(B, EVIDENCE_PREFIX + "coverage/" + day + ".json",
    { v: 1, day, passes: 0, counters: null, inventory: null }, (v) => {
      v.passes = (Number(v.passes) || 0) + 1;
      const c = Object.assign({}, cov); delete c.at;
      v.counters = v.counters ? mergeCounters(v.counters, c) : c;
      if (inv) v.inventory = v.inventory ? mergeInventory(v.inventory, inv) : inv;
      v.registry = out.registry; v.closing = out.closing; v.at = now;
      dayCov = v.counters; dayInv = v.inventory;
    });
  const prev = (await getJson(B, EVIDENCE_PREFIX + "reports/" + dayOf(now - 864e5) + ".json")).value;
  const report = dailyCoverageReport({ day, coverage: dayCov, identity: out.registry.identity,
    tournaments: out.registry.tournaments,
    predictions: { rows: out.predictions.written, refused: out.predictions.refused },
    closing: out.closing, inventoryPaths: dayInv ? Object.keys(dayInv.seen).length : 0,
    seasonDrops: (input && input.seasonDrops) || null });
  report.drift = driftCheck(report, prev);
  report.rollback = rollbackState(EVIDENCE_FLAGS, report.drift);
  await updateJson(B, EVIDENCE_PREFIX + "reports/" + day + ".json", {}, (v) => {
    Object.keys(v).forEach((k) => delete v[k]); Object.assign(v, report);
  });
  out.coverageDay = day;
  out.drift = report.drift;

  const d = new Date(now);
  if (d.getUTCHours() === 0 && d.getUTCMinutes() < 5) out.retention = await pruneStep(B, now);
  return out;
}

export async function evidenceReport(env, day) {
  const B = env && env.BRAIN_BUCKET;
  if (!B) return null;
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(String(day || "")) ? day : dayOf(Date.now());
  const report = (await getJson(B, EVIDENCE_PREFIX + "reports/" + safe + ".json")).value;
  const preds = (await getJson(B, EVIDENCE_PREFIX + "predictions/" + safe + ".json")).value;
  const closing = (await getJson(B, EVIDENCE_PREFIX + "closing/" + safe + ".json")).value;
  if (!report && !preds && !closing) return null;
  const out = report || { v: 1, day: safe };
  out.predictions = { rows: preds && preds.rows ? Object.keys(preds.rows).length : 0 };
  out.closing = closingCounts(closing && closing.rows ? Object.values(closing.rows) : []);
  return out;
}
export async function recordPredictionEvidence(env, records) {
  const B = env && env.BRAIN_BUCKET;
  if (!B) return { written: 0, refused: 0, error: "no_store" };
  return appendEvidenceRows(B, "predictions",
    (Array.isArray(records) ? records : []).slice(0, 200).map(predictionEvidenceRow).filter(Boolean),
    (r) => r.predId, (r) => r.madeAt);
}
