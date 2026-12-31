/* PART of new-worker.js. */
function sbRepRepairBatch(batch, shard) {
  let dirty = false, repaired = 0, mismatches = 0, insufficient = 0, skipped = 0;
  const lg = sbRepNormLg(batch.league);
  const shardLg = shard && typeof shard === "object" ? shard[lg] : null;
  const teams = shardLg && typeof shardLg === "object" && shardLg.t && typeof shardLg.t === "object" ? shardLg.t : null;
  const mkts = Array.isArray(batch.markets) ? batch.markets : [];
  for (const m of mkts) {
    try {
      if (!m || typeof m !== "object") continue;
      if (m.repairedInputs && Number(m.repairedInputs.version) >= SB_REPAIR_VERSION) continue;
      const mk = String(m.marketKey || "").toLowerCase();
      if (!SB_REPAIR_MARKETS.includes(mk)) { skipped++; continue; }
      const capturedAtMs = Number(batch.capturedAtMs), eventDateMs = Number(batch.eventDateMs);
      if (!Number.isFinite(capturedAtMs) || !Number.isFinite(eventDateMs) || capturedAtMs >= eventDateMs) { skipped++; continue; }
      const excludeEventId = lg + "|" + String(batch.eventId || batch.eventKey || "");
      const keyA = sbRepTeamKey(batch.league, batch.teamAId, batch.teamAName);
      const keyB = sbRepTeamKey(batch.league, batch.teamBId, batch.teamBName);
      if (!keyA || !keyB || keyA === keyB) { skipped++; continue; }
      if (!teams) { skipped++; continue; }
      const fA = sbRepRecomputeForm(teams, keyA, capturedAtMs, excludeEventId, SB_REPAIR_WINDOW);
      const fB = sbRepRecomputeForm(teams, keyB, capturedAtMs, excludeEventId, SB_REPAIR_WINDOW);
      if (fA.n < SB_REPAIR_MIN_GAMES || fB.n < SB_REPAIR_MIN_GAMES) { insufficient++; continue; }
      /* the page saves the scores it saw in omegaCtx.series: team A scored is aS, team B scored is bS */
      const kept = batch.omegaCtx && batch.omegaCtx.series ? batch.omegaCtx.series[mk] : null;
      const dA = kept ? sbRepDelta(kept.aS, fA.games.map(function (g) { return g.scored; })) : null;
      const dB = kept ? sbRepDelta(kept.bS, fB.games.map(function (g) { return g.scored; })) : null;
      const delta = dA === null ? dB : dB === null ? dA : Math.max(dA, dB);
      let status = "NO_STORED_SERIES";
      if (delta !== null) status = delta <= SB_REPAIR_TOLERANCE_PTS ? "OK" : "MISMATCH_CORRECTED";
      repaired++;
      if (status === "MISMATCH_CORRECTED") mismatches++;
      m.repairedInputs = {
        version: SB_REPAIR_VERSION,
        at: new Date().toISOString(),
        asOfMs: capturedAtMs,
        window: SB_REPAIR_WINDOW,
        teamA: { key: keyA, scored: fA.games.map(function (g) { return g.scored; }), allowed: fA.games.map(function (g) { return g.allowed; }) },
        teamB: { key: keyB, scored: fB.games.map(function (g) { return g.scored; }), allowed: fB.games.map(function (g) { return g.allowed; }) },
        complete: fA.n >= SB_REPAIR_WINDOW && fB.n >= SB_REPAIR_WINDOW,
        storedComparison: delta !== null ? { path: "omegaCtx.series." + mk, delta: +delta.toFixed(2) } : null,
        status: status,
        source: "worker_game_index"
      };
      dirty = true;
    } catch (_e) { skipped++; }
  }
  return { dirty: dirty, repaired: repaired, mismatches: mismatches, insufficient: insufficient, skipped: skipped };
}
async function sbRepListIds(bucket, prefix) {
  const ids = []; Object.defineProperty(ids, "up", { value: new Map(), enumerable: false });
  let cursor;
  for (let page = 0; ; page++) {
    if (page >= 200) throw new Error("the list of records is longer than can be read"); /* a part of it is never taken for the whole */
    const cur = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const k = String(o.key || "");
      if (!k.startsWith(prefix)) continue;
      const id = k.slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) { if (!ids.up.has(id)) ids.push(id); ids.up.set(id, Math.max(ids.up.get(id) || 0, Date.parse(o.uploaded) || Number(o.uploaded) || 0)); }
    }
    if (!cur || !cur.truncated) break;
    if (!cur.cursor || cur.cursor === cursor) throw new Error("the list of records is longer than can be read");
    cursor = cur.cursor;
  }
  return ids;
}
/* LOCKED INPUT sbGateStub: owner order, do not change. */
function sbGateStub(env) {
  if (!env || !env.IH_GATE) return null;
  return env.IH_GATE.get(env.IH_GATE.idFromName(SB_GATE_NAME));
}
/* END LOCKED INPUT */

/* LOCKED INPUT sbGateCall: owner order, do not change. */
async function sbGateCall(env, payload) {
  const stub = sbGateStub(env);
  if (!stub) throw new Error("SB_GATE binding unavailable");
  const r = await stub.fetch("https://sb-gate.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  let j;
  try { j = await r.json(); } catch (e) { throw new Error("SB_GATE returned invalid JSON: " + String(e && e.message || e)); }
  if (!r.ok) throw new Error("SB_GATE HTTP " + r.status + (j && j.error ? ": " + j.error : ""));
  if (!j || typeof j !== "object") throw new Error("SB_GATE returned an invalid response");
  if (j.error) throw new Error("SB_GATE " + String(j.error));
  return j;
}
/* END LOCKED INPUT */


/* Design: SportyBet requests of hockey and football share one gate, one queue and one daily ceiling. */
var SB_SHARED_PLACE = "weur";
