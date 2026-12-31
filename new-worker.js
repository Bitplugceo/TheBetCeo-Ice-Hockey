/* LOCKED INPUT: every part of this file between a LOCKED INPUT note and its END note is locked.
   Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */
import { SOON, SOON_PIECE, FAR_KEEP_MS, soonPath, soonMay, soonNext, soonYoung, soonAnswer, soonGone } from "./worker/aim.js";
import { linesPage, linesBooks } from "./worker/lines.js";
import { booksLast, shadowPrices, booksMeta, booksNow, booksRead } from "./worker/books.js";
import { joinGames, joinLines, sportyCopy } from "./worker/book-lines.js"; import { bookNote } from "./worker/book-log.js"; import { BLOCKED as BOOKS_BLOCKED } from "./worker/books-sport.js";

var SB_GATE_NAME = "icehockey-provider";
var SB_USER_MAX_WAIT_MS = 25000;
var SB_REPAIR_VERSION = 1;
var SB_REPAIR_GAP_MS = 30000;
var SB_REPAIR_MIN_GAP_MS = 30000;
var SB_REPAIR_HEARTBEAT_MS = 300000;
var SB_REPAIR_RESCAN_MS = 1800000;
var SB_REPAIR_CPU_BUDGET_MS = 8;
var SB_REPAIR_BYTES_PER_TICK = 786432;
var SB_REPAIR_HEAVY_BATCH_BYTES = 262144;
var SB_REPAIR_MAX_BATCHES_PER_TICK = 16;
var SB_REPAIR_SHARD_KEEP = 60;
var SB_REPAIR_WINDOW = 5;
var SB_REPAIR_MIN_GAMES = 5;
var SB_REPAIR_TOLERANCE_PTS = 1;
var SB_REPAIR_CUTOFF_MS = 2 * 3600000;
/* the game list holds full-game scores only, so first-half markets cannot be repaired from it */
var SB_REPAIR_MARKETS = ["ft", "team_a", "team_b", "winner", "handicap"];
var SB_REPAIR_USER_RE = /^[a-zA-Z0-9_-]{8,120}$/;
var SB_REPAIR_DEFAULT = { enabled: false, userKey: null, gapMs: SB_REPAIR_GAP_MS };
var SB_SETTLE_VERSION = 1;
var SB_SETTLE_GAP_MS = 20000;
var SB_SETTLE_HEARTBEAT_MS = 300000;
var SB_SETTLE_MAX_EVENTS_PER_TICK = 3;
var SB_SETTLE_ATTEMPT_MAX = 8;
var SB_SETTLE_GRACE_MS = 7200000; // Design: 2h after face-off, the same moment the app starts looking for a result
var SB_SETTLE_PAYLOAD_MAX_BYTES = 524288;
var SB_SETTLE_QUEUE_CAP = 600;
var SB_SETTLE_RESCAN_MS = 3600000;
var SB_ALARM_MIN_GAP_MS = 10000;
var SB_SETTLE_SCAN_MAX_BATCHES = 16;
var SB_SETTLE_SCAN_BYTES_PER_TICK = 786432;
var SB_SETTLE_SCAN_CPU_BUDGET_MS = 8;
var SB_SETTLE_DEAD_COOLDOWN_MS = 6 * 3600000;
/* Design: a pass reads only records written since the last pass plus the ones still open, so every finished game is
   reached within minutes; the first pass takes the newest records. The id lists stay under one storage value (128 KB). */
var SB_SETTLE_SCAN_MAX_IDS = 2000;
var SB_SETTLE_OPEN_MAX_IDS = 1500;
var SB_SETTLE_LEFT_MAX_IDS = 2500;
var SB_SETTLE_NOT_FINAL_WAIT_MS = 15 * 60000;
var SB_SETTLE_RETRY_BASE_MS = 5 * 60000;
var SB_SETTLE_RETRY_MAX_MS = 2 * 3600000;
var SB_SETTLE_USER_RE = SB_REPAIR_USER_RE;
var SB_SETTLE_DEFAULT = { enabled: false, userKey: null, gapMs: SB_SETTLE_GAP_MS };
var SB_SR_GISMO_BASE = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
function sbSettleNewState() {
  return {
    phase: "idle",
    scanIds: [],
    scanCursor: 0,
    queue: [],
    dead: {},
    counts: {},
    startedAt: null,
    finishedAt: null,
    lastScanAt: 0,
    lastTickAt: 0,
    lastTickOutcome: null,
    lastError: null,
    nextAlarmAt: 0
  };
}
/* the game in the answer: its number, its teams and its start */
function sbSettleGame(source, p) {
  if (!p || typeof p !== "object") return null;
  if (source === "sportradar") { const t = p.teams || {}, nm = (x) => [x && x.name, x && x.mediumname].filter(Boolean).join(" "); return { id: p._id, names: [nm(t.home), nm(t.away)], at: 1000 * Number(p._dt && p._dt.uts) || 0, scores: p.result ? [p.result.home, p.result.away] : [] }; }
  const cs = Array.isArray(p.competitors) ? p.competitors.slice(0, 2) : [];
  return { id: p.id, names: cs.map((c) => { const t = c && c.team || {}; return [t.displayName, t.location, t.name, t.shortDisplayName].filter(Boolean).join(" "); }), at: Date.parse(p.date || "") || 0, scores: cs.map((c) => c && c.score) };
}
function sbSettleWholeScore(v) { return (typeof v === "number" || typeof v === "string" && /^\d+$/.test(v.trim())) && Number.isInteger(Number(v)) && Number(v) >= 0; }
function sbSettleSameGame(q, source, payload) {
  const g = sbSettleGame(source, payload);
  if (!g || g.id != null && g.id !== "" && String(g.id) !== String(q.i)) return false;
  const words = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(hockey|ice|club|women|team|the)$/.test(w));
  const theirs = g.names.map(words), hit = [q.h, q.w].map(words).map((mine) => mine.some((a) => theirs.some((t) => t.some((b) => a === b || a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a))))));
  const known = q.h && q.w && words(q.h).length && words(q.w).length && theirs.length === 2 && theirs.every((t) => t.length);
  if (known && !hit[0] && !hit[1]) return false;
  /* a game that was put off keeps its number and its teams */
  return !(g.at > 0 && Number(q.k) > 0 && Math.abs(g.at - Number(q.k)) > 36 * 3600000 && !(known && hit[0] && hit[1]));
}
function sbSettleStillOpen(batch, now) {
  const ko = Number(batch && batch.eventDateMs);
  if (!(ko > 0) || ko < now - 10 * 86400000) return false;
  return (Array.isArray(batch.markets) ? batch.markets : []).some(function (m) { return m && typeof m === "object" && !m.result; });
}
async function sbSettleListRecent(bucket, prefix) {
  const out = [], seen = new Map();
  let cursor;
  for (let page = 0; ; page++) {
    if (page >= 200) throw new Error("the list of records is longer than can be read"); /* a part of it is never taken for the whole */
    const cur = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const id = String(o.key || "").slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) { const at = o.uploaded && o.uploaded.getTime ? o.uploaded.getTime() : 0, had = seen.get(id); if (had) had.at = Math.max(had.at, at); else { const row = { id: id, at: at }; seen.set(id, row); out.push(row); } }
    }
    if (!cur || !cur.truncated) break;
    if (!cur.cursor || cur.cursor === cursor) throw new Error("the list of records is longer than can be read");
    cursor = cur.cursor;
  }
  return out;
}
function sbSettlePickScanIds(listed, openIds, scannedThrough, leftIds) {
  const left = new Set((Array.isArray(leftIds) ? leftIds : []).map(String)), rank = function (x) { return left.has(x.id) ? 2 : open.has(x.id) ? 1 : 0; };
  const seen = new Set(), open = new Set((Array.isArray(openIds) ? openIds : []).map(String));
  const since = scannedThrough > 0 ? scannedThrough - 10 * 60000 : 0;
  return listed.filter(function (x) { return rank(x) > 0 || !x.at || x.at >= since; })
    .sort(function (a, b) { return rank(b) - rank(a) || b.at - a.at; })
    .map(function (x) { return x.id; }).filter(function (id) { return seen.has(id) ? false : !!seen.add(id); });
}
function sbSettleRetryLater(q, reason, now) {
  if (/not_final/.test(String(reason || "")) && now - (Number(q.k) || 0) < 12 * 3600000) { q.n = now + SB_SETTLE_NOT_FINAL_WAIT_MS; return; }
  q.a = (Number(q.a) || 0) + 1;
  q.n = now + Math.min(SB_SETTLE_RETRY_MAX_MS, SB_SETTLE_RETRY_BASE_MS * Math.pow(2, q.a - 1));
}
/* the notes of a running job, put right where they are broken */
function sbSoundState(st, lists, cursors, phases) {
  if (!st || typeof st !== "object") return st;
  const plain = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  st.counts = plain(st.counts);
  for (const k of Object.keys(lists)) if (st[k] !== undefined || k === "queue") st[k] = (Array.isArray(st[k]) ? st[k] : []).filter(lists[k]);
  for (const k of Object.keys(cursors)) { const n = Math.floor(Number(st[k])), len = (st[cursors[k]] || []).length; st[k] = Number.isFinite(n) ? Math.min(Math.max(0, n), len) : 0; }
  if (st.dead !== undefined) st.dead = plain(st.dead);
  if (phases.indexOf(st.phase) < 0) st.phase = "idle";
  return st;
}
function sbRepSoundState(st) { const word = (x) => typeof x === "string" && x; return sbSoundState(st, { queue: word }, { idxCursor: "queue", repCursor: "queue" }, ["idle", "index", "repair", "done"]); }
function sbSettleSoundState(st) { const word = (x) => typeof x === "string" && x; return sbSoundState(st, { queue: (x) => x && typeof x === "object" && x.i, scanIds: word, openNext: word, openIds: word }, { scanCursor: "scanIds" }, ["idle", "scan", "fetch", "done"]); }
function sbSettleBatchCandidate(batch, now) {
  try {
    const eid = batch && batch.eventId != null ? String(batch.eventId) : "";
    if (!/^\d{1,14}$/.test(eid)) return null;
    const lg = String((batch && batch.league) || "").toLowerCase().trim();
    if (!lg) return null;
    const ko = Number(batch && batch.eventDateMs);
    if (!Number.isFinite(ko) || ko >= now - SB_SETTLE_GRACE_MS) return null;
    const mkts = Array.isArray(batch && batch.markets) ? batch.markets : [];
    let unresolved = 0, manual = 0;
    for (const m of mkts) {
      if (!m || typeof m !== "object" || m.result) continue;
      unresolved++;
      if (m.manualSettlement || String(m.settlementSource || "").toLowerCase() === "manual") manual++;
    }
    if (!unresolved) return null;
    if (manual >= unresolved) return null;
    return { i: eid, l: lg, k: ko, a: 0, h: String(batch.teamAName || "").slice(0, 40), w: String(batch.teamBName || "").slice(0, 40), b: String(batch.id || "") };
  } catch (_e) {
    return null;
  }
}


function sbClassifyUpstream(httpStatus, text) {
  let appCode = null;
  try { const j = text ? JSON.parse(text) : null; if (j && typeof j === "object" && j.bizCode != null) appCode = Number(j.bizCode); } catch (_e) {}
  return { appCode: appCode, rateLimited: httpStatus === 429 || appCode === 19411 || /rate limit exceeded/i.test(String(text || "")) };
}

export class IceHockeyGate {
  constructor(state, env) {
    this.state = state; this.env = env;
    this.repCfg = null; this.repSt = null;
    this.settleCfg = null; this.settleSt = null;
    this.serial = Promise.resolve();
    this.ready = this.state.blockConcurrencyWhile(async () => {
      try {
        const rp = await this.state.storage.get("rep_state");
        if (rp && typeof rp === "object") {
          this.repCfg = rp.cfg && typeof rp.cfg === "object" ? Object.assign({}, SB_REPAIR_DEFAULT, rp.cfg) : null;
          this.repSt = rp.st && typeof rp.st === "object" ? rp.st : null;
        }
      } catch (_eRep) {}
      try {
        const sp = await this.state.storage.get("settle_state");
        if (sp && typeof sp === "object") {
          this.settleCfg = sp.cfg && typeof sp.cfg === "object" ? Object.assign({}, SB_SETTLE_DEFAULT, sp.cfg) : null;
          this.settleSt = sp.st && typeof sp.st === "object" ? sp.st : null;
        }
      } catch (_eSettle) {}
    });
  }
  json(o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }); }
  async fetch(request) {
    await this.ready;
    let look = null; try { look = await request.clone().json(); } catch (_e) { look = null; }
    if (look && look.op === "storageInventory") return this.fetchLocked(request); /* it only reads */
    const previous = this.serial;
    let release;
    this.serial = new Promise(resolve => { release = resolve; });
    await previous;
    try {
      return await this.fetchLocked(request);
    } finally {
      release();
    }
  }
  async fetchLocked(request) {
    let body = {};
    try { body = await request.json(); } catch (_e) {}
    const op = String(body.op || "");
    const now0 = Date.now();
    if (op === "lock_try") {
      const pin = String(body.pin || ""), who = "fails:" + String(body.caller || "unknown").slice(0, 80);
      const one = soundCount(await this.state.storage.get(who), now0), all0 = await this.state.storage.get("fails:all"), all = Object.assign(soundCount(all0, now0), { prevAt: soundCount({ at: all0 && all0.prevAt }, now0).at });
      const until = Math.max(Number(one.until) || 0, Number(all.until) || 0);
      if (until > now0) return this.json({ ok: false, locked: true, retryInMs: until - now0 });
      const set = !!bbPinOf(this.env);
      const good = set && /^\d{4,8}$/.test(pin) && bbLockSameHex(await bbLockSha256Hex("bb-pin|" + pin), await bbLockSha256Hex("bb-pin|" + bbPinOf(this.env)));
      if (good) { if (one.n) await this.state.storage.delete(who); return this.json({ ok: true }); }
      one.n = (Number(one.n) || 0) + 1; one.until = ihLockWait(one.n, BB_LOCK_FREE_TRIES, now0); one.at = now0;
      all.n = (Number(all.n) || 0) + 1; all.until = ihLockWait(all.n, BB_LOCK_FREE_TRIES_ALL, now0); all.at = now0;
      if (all.prevAt && now0 - Number(all.prevAt) > 86400000) { all.n = 1; all.until = 0; }
      all.prevAt = now0;
      await this.state.storage.put(who, one); await this.state.storage.put("fails:all", all);
      return this.json({ ok: false, wrong: true, triesLeft: Math.max(0, BB_LOCK_FREE_TRIES + 1 - one.n), retryInMs: Math.max(one.until, all.until) ? Math.max(one.until, all.until) - now0 : 0 });
    }
    if (op === "ensurealarm") {
      return this.ensureAlarmOp();
    }
    if (op === "repair" || op === "repaircfg") {
      return this.repairOp(Object.assign({}, body, { mode: op === "repair" ? "state" : "cfg" }));
    }
    if (op === "settlecfg") {
      return this.settleOp(Object.assign({}, body, { mode: "cfg" }));
    }
    if (op === "storageInventory") {
      const viewerUser = body && body.viewerUser ? String(body.viewerUser) : "";
      const DO_INV_CAP = 100000;
      const entries = [];
      let cursor = undefined, pages = 0, truncated = false;
      try {
        for (;;) {
          const page = await this.state.storage.list(cursor ? { startAfter: cursor, limit: 500 } : { limit: 500 });
          pages++;
          const pageKeys = page && typeof page.keys === "function" ? Array.from(page.keys()) : page instanceof Map ? Array.from(page.keys()) : Array.isArray(page) ? page.map(e => e.key) : [];
          if (!pageKeys.length) break;
          for (const k of pageKeys) {
            const v = await this.state.storage.get(k);
            let bytes = null, kind = typeof v;
            if (v !== null && typeof v === "object") {
              try { bytes = JSON.stringify(v).length; } catch (_e) { bytes = null; kind = "object"; }
            } else if (v !== undefined) { try { bytes = String(v).length; } catch (_e2) { bytes = null; } }
            entries.push({ key: k, kind: kind, bytes: bytes, dataBearing: !(k === "gate_state" || k === "cooldown") });
          }
          if (entries.length >= DO_INV_CAP) { truncated = pageKeys.length === 500; break; }
          if (pageKeys.length < 500) break;
          const nextCursor = pageKeys[pageKeys.length - 1];
          if (nextCursor === cursor) break;
          cursor = nextCursor;
        }
      } catch (_eList) {
        return this.json({ ok: false, error: "storage_list_failed", detail: String(_eList && _eList.message || _eList), note: "an enumeration error is never reported as a complete inventory" }, 500);
      }
      let alarm = null;
      try { alarm = await this.state.storage.getAlarm(); } catch (_eA) {}
      const rep = this.repairSnapshot(), settle = this.settleSnapshot();
      const _redactUser = (u) => (!u ? null : (viewerUser && u === viewerUser ? u : "<redacted>"));
      const repRed = Object.assign({}, rep, { userKey: _redactUser(rep.userKey) });
      const settleRed = Object.assign({}, settle, { userKey: _redactUser(settle.userKey) });
      return this.json({ ok: true, readOnly: true, doName: SB_GATE_NAME, entries: entries, alarm: alarm, counts: { total: entries.length, dataBearing: entries.filter(e => e.dataBearing).length, operational: entries.filter(e => !e.dataBearing).length }, pagination: { pages: pages, truncated: truncated, cap: DO_INV_CAP, complete: !truncated }, writers: { repair: { enabled: !!(this.repCfg && this.repCfg.enabled), queueDepth: Array.isArray(this.repSt && this.repSt.queue) ? this.repSt.queue.length : null, counts: (this.repSt && this.repSt.counts) || null }, settle: { enabled: !!(this.settleCfg && this.settleCfg.enabled), state: this.settleSt ? { phase: this.settleSt.phase || null } : null } }, snapshots: { repair: repRed, settle: settleRed } });
    }
    /* the waiting times of SportyBet stand in the shared gate; this one tells only of its own two jobs */
    const covered = (s) => Object.assign({}, s, { userKey: s && s.userKey ? "<redacted>" : null });
    if (op === "diag") return this.json({ ok: true, repair: covered(this.repairSnapshot()), settle: covered(this.settleSnapshot()) });
    if (op === "state" || op === "diag") return this.json({ ok: true, repair: this.repairSnapshot(), settle: this.settleSnapshot() });
    return this.json({ ok: false, error: "bad_op" }, 400);
  }
  async alarm() {
    await this.ready;
    const previous = this.tickSerial || Promise.resolve();
    let release;
    this.tickSerial = new Promise(resolve => { release = resolve; });
    await previous;
    const now0 = Date.now();
    try {
      try { await this.repairTick(); } catch (_eRep) {}
      try { await this.settleTick(); } catch (_eSettle) {}
    } finally {
      const nowEnd = Date.now();
      let next = nowEnd + SB_REPAIR_HEARTBEAT_MS;
      const rNext = Number(this.repSt && this.repSt.nextAlarmAt) || 0;
      const sNext = Number(this.settleSt && this.settleSt.nextAlarmAt) || 0;
      if (rNext > nowEnd) next = Math.min(next, rNext);
      if (sNext > nowEnd) next = Math.min(next, sNext);
      next = Math.max(next, nowEnd + SB_ALARM_MIN_GAP_MS);
      /* with both jobs off nothing has to wake up; switching one on sets the clock again */
      const on = [this.repCfg, this.settleCfg].some((c) => c && c.enabled && c.userKey);
      try { if (on) await this.state.storage.setAlarm(next); else await this.state.storage.deleteAlarm(); } catch (_e) {}
      release();
    }
  }
  async ensureAlarmOp() {
    await this.ready;
    const rep = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    let next = null;
    try { next = await this.state.storage.getAlarm(); } catch (_e) {}
    const at = Date.now();
    const set = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT, on = !!(rep.enabled && rep.userKey || set.enabled && set.userKey);
    if (on && (next == null || next > at + 600000)) { await this.state.storage.setAlarm(at + 1000); next = at + 1000; }
    return this.json({ ok: true, nextAlarmAt: next, enabled: on });
  }
  async repairPersist() {
    await this.state.storage.put("rep_state", { cfg: this.repCfg, st: this.repSt });
  }
  repairSnapshot() {
    const cfg = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    const st = this.repSt && typeof this.repSt === "object" ? this.repSt : null;
    const now = Date.now();
    return {
      enabled: !!cfg.enabled, userKey: cfg.userKey || null, gapMs: cfg.gapMs || SB_REPAIR_GAP_MS,
      phase: st ? st.phase || "idle" : "idle",
      queueDepth: st && Array.isArray(st.queue) ? st.queue.length : 0,
      batchesTotal: st ? Number(st.batchesTotal) || 0 : 0,
      repairedTotal: st ? Number(st.repairedTotal) || 0 : 0,
      idxCursor: st ? Number(st.idxCursor) || 0 : 0,
      repCursor: st ? Number(st.repCursor) || 0 : 0,
      counts: st && st.counts && typeof st.counts === "object" ? st.counts : {},
      startedAt: st ? st.startedAt || null : null,
      finishedAt: st ? st.finishedAt || null : null,
      lastScanAt: st ? Number(st.lastScanAt) || 0 : 0,
      lastTickAt: st ? Number(st.lastTickAt) || 0 : 0,
      lastTickOutcome: st ? st.lastTickOutcome || null : null,
      lastError: st ? st.lastError || null : null,
      nextAlarmAt: st ? Number(st.nextAlarmAt) || 0 : 0,
      nextTickInMs: st && st.nextAlarmAt ? Math.max(0, (Number(st.nextAlarmAt) || 0) - now) : null,
      version: SB_REPAIR_VERSION
    };
  }
  async repairOp(body) {
    await this.ready;
    const mode = String(body.mode || "state");
    if (mode === "cfg") {
      const c = Object.assign({}, SB_REPAIR_DEFAULT, this.repCfg && typeof this.repCfg === "object" ? this.repCfg : {});
      if (body.enabled != null) c.enabled = !!body.enabled;
      if (body.userKey != null) {
        const uk = String(body.userKey);
        c.userKey = SB_REPAIR_USER_RE.test(uk) ? uk : null;
        if (this.repCfg && c.userKey !== (this.repCfg.userKey || null)) this.repSt = sbRepNewState();
        this.repTurn = (this.repTurn || 0) + 1;
      }
      if (body.gapMs != null) c.gapMs = Math.min(120000, Math.max(SB_REPAIR_MIN_GAP_MS, Math.round(Number(body.gapMs) || SB_REPAIR_GAP_MS)));
      this.repCfg = c;
      await this.repairPersist();
      let cur = null;
      try { cur = await this.state.storage.getAlarm(); } catch (_e) {}
      if (c.enabled && c.userKey && (cur == null || cur > Date.now() + 600000)) await this.state.storage.setAlarm(Date.now() + 1000);
      return this.json({ ok: true, repair: this.repairSnapshot() });
    }
    return this.json({ ok: true, repair: this.repairSnapshot() });
  }
  async repShardGet(lg) {
    const v = await this.state.storage.get("rep:idx/" + lg);
    if (v && typeof v === "object" && v.t && typeof v.t === "object") return v;
    return { t: {} };
  }
  async repairRescan(now0) {
    const cfg = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const prefixR = LEARN_V1_PREFIX + cfg.userKey + "/r/";
    const turn = this.repTurn;
    const bIds = await sbRepListIds(this.env.BRAIN_BUCKET, prefixB);
    const rIds = await sbRepListIds(this.env.BRAIN_BUCKET, prefixR);
    if (turn !== this.repTurn) return; /* another user was set while the list was read: these are not their records */
    const done = new Set(rIds);
    let queue = bIds.filter(function (id) { return !done.has(id); });
    const st = this.repSt && typeof this.repSt === "object" ? this.repSt : sbRepNewState();
    if (st.failed && typeof st.failed === "object") {
      const here = new Set(bIds); Object.keys(st.failed).forEach(function (id) { if (!here.has(id)) delete st.failed[id]; });
      queue = queue.filter(function (id) { return !(Number(st.failed[id]) > 0 && Number(st.failed[id]) >= (bIds.up.get(id) || 0)); });
    }
    st.queue = queue;
    st.idxCursor = 0;
    st.repCursor = 0;
    st.phase = queue.length ? "index" : "done";
    st.lastScanAt = now0;
    st.batchesTotal = bIds.length;
    st.repairedTotal = rIds.length;
    st.startedAt = new Date(now0).toISOString();
    st.finishedAt = queue.length ? null : new Date().toISOString(); /* a new round is not finished */
    st.lastError = null;
    this.repSt = st;
  }
  async repairTick() {
    const now0 = Date.now();
    const cfg = Object.assign({}, SB_REPAIR_DEFAULT, this.repCfg && typeof this.repCfg === "object" ? this.repCfg : {});
    this.repCfg = cfg;
    let _mm = null;
    try { _mm = await bbMaintRead(this.env); } catch (_mfE) { _mm = { state: "unavailable", reason: "flag_read_failed" }; }
    if (!_mm || _mm.state !== "disabled") { bbMaintNoteFrozenTick("repair", _mm && _mm.state || "unavailable"); if (this.repSt && typeof this.repSt === "object") this.repSt.nextAlarmAt = now0 + SB_REPAIR_HEARTBEAT_MS; return; }
    if (cfg.enabled && cfg.userKey && this.env && this.env.BRAIN_BUCKET) {
      const sc = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : null;
      if (!sc || !sc.userKey && (sc.enabled || !sc.set)) {
        this.settleCfg = Object.assign({}, SB_SETTLE_DEFAULT, sc || {}, { enabled: true, userKey: cfg.userKey });
        try { await this.settlePersist(); } catch (_eArm) {}
      }
    }
    let nextAt = now0 + (cfg.enabled && cfg.userKey ? Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS) : SB_REPAIR_HEARTBEAT_MS);
    let outcome = "ok";
    let st = this.repSt && typeof this.repSt === "object" ? this.repSt : null;
    if (typeof sbRepSoundState === "function") sbRepSoundState(st);
    const touchedShards = new Map(), turn = this.repTurn; let from = null, failed = false, counted = null;
    const shardCache = new Map();
    try {
      if (!cfg.enabled || !cfg.userKey || !this.env || !this.env.BRAIN_BUCKET) { outcome = "disabled"; return; }
      if (!st) { st = this.repSt = sbRepNewState(); }
      /* the settle job rings the same clock: the rest between two rounds is kept */
      const rest = Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS), since = now0 - (Number(st.lastTickAt) || 0);
      if (Number(st.lastTickAt) > 0 && since >= 0 && since < rest) { outcome = "paced"; st.nextAlarmAt = Math.max(Number(st.nextAlarmAt) || 0, Number(st.lastTickAt) + rest); return; }
      const bucket = this.env.BRAIN_BUCKET;
      const scanDue = (st.phase === "idle" || st.phase === "done") && now0 - (Number(st.lastScanAt) || 0) >= (st.phase === "idle" ? 0 : SB_REPAIR_RESCAN_MS);
      if (scanDue || !Array.isArray(st.queue)) {
        await this.repairRescan(now0);
        outcome = "scanned";
        return;
      }
      if (st.phase !== "index" && st.phase !== "repair") { outcome = "done"; return; }
      const isIndex = st.phase === "index";
      const cursorKey = isIndex ? "idxCursor" : "repCursor";
      const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
      const prefixR = LEARN_V1_PREFIX + cfg.userKey + "/r/";
      let processed = 0, cpuUsed = 0, bytesLoaded = 0, heavyHit = false; from = [st.phase, cursorKey, Number(st[cursorKey]) || 0]; counted = Object.assign({}, st.counts);
      while (processed < SB_REPAIR_MAX_BATCHES_PER_TICK && st[cursorKey] < st.queue.length && cpuUsed < SB_REPAIR_CPU_BUDGET_MS && bytesLoaded < SB_REPAIR_BYTES_PER_TICK) {
        const id = String(st.queue[st[cursorKey]] || "");
        st[cursorKey] = (Number(st[cursorKey]) || 0) + 1;
        processed++;
        if (!id) continue;
        st.counts.scanned = (Number(st.counts.scanned) || 0) + 1;
        let text = null, upAt = 0;
        try { const obj = await bucket.get(prefixB + id); upAt = obj && obj.uploaded && obj.uploaded.getTime ? obj.uploaded.getTime() : 0; text = obj ? await obj.text() : null; }
        catch (_eGet) { text = null; }
        const never = function () { if (!(upAt > 0)) return; if (!st.failed || typeof st.failed !== "object") st.failed = {}; st.failed[id] = upAt; };
        if (!text) { st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; st.lastError = "read_failed:" + id; continue; }
        bytesLoaded += text.length;
        if (text.length >= SB_REPAIR_HEAVY_BATCH_BYTES) heavyHit = true;
        if (text.length > LEARN_POST_MAX_BYTES) never();
        if (text.length > LEARN_POST_MAX_BYTES) { st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; if (heavyHit) break; continue; }
        const tp0 = Date.now();
        let batch = null;
        try { batch = JSON.parse(text); } catch (_eParse) { batch = null; }
        cpuUsed += Date.now() - tp0;
        if (!batch || typeof batch !== "object" || !Array.isArray(batch.markets)) never();
        if (!batch || typeof batch !== "object" || !Array.isArray(batch.markets)) { st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; if (heavyHit) break; continue; }
        const lg = sbRepNormLg(batch.league || "unknown");
        if (isIndex) {
          let shard = touchedShards.get(lg);
          if (!shard) { shard = await this.repShardGet(lg); touchedShards.set(lg, shard); }
          const tg0 = Date.now();
          sbRepAddBatchGames(shard, batch);
          cpuUsed += Date.now() - tg0;
          st.counts.indexed = (Number(st.counts.indexed) || 0) + 1;
        } else {
          let shard = shardCache.get(lg);
          if (!shard) { shard = await this.repShardGet(lg); shardCache.set(lg, shard); }
          const ts0 = Date.now();
          sbRepAddBatchGames(shard, batch); touchedShards.set(lg, shard);
          const r = sbRepRepairBatch(batch, shard);
          st.counts.repaired = (Number(st.counts.repaired) || 0) + (r.repaired || 0);
          st.counts.mismatches = (Number(st.counts.mismatches) || 0) + (r.mismatches || 0);
          st.counts.insufficientGames = (Number(st.counts.insufficientGames) || 0) + (r.insufficient || 0);
          st.counts.marketsSkipped = (Number(st.counts.marketsSkipped) || 0) + (r.skipped || 0);
          st.counts.batchesRepaired = (Number(st.counts.batchesRepaired) || 0) + (r.dirty ? 1 : 0);
          batch._rep = { v: SB_REPAIR_VERSION, at: new Date().toISOString(), dirty: r.dirty, repaired: r.repaired, mismatches: r.mismatches, insufficient: r.insufficient, skipped: r.skipped };
          let out = null;
          try { out = JSON.stringify(batch); } catch (_eStr) { out = null; }
          cpuUsed += Date.now() - ts0;
          if (out && out.length <= LEARN_POST_MAX_BYTES) {
            try { await bucket.put(prefixR + id, out); st.counts.twinsWritten = (Number(st.counts.twinsWritten) || 0) + 1; }
            catch (_ePut) { st.counts.writeErrors = (Number(st.counts.writeErrors) || 0) + 1; st.lastError = "put_failed:" + id; }
          } else { never(); st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; }
        }
        if (heavyHit) break;
      }
      if (st[cursorKey] >= st.queue.length) {
        if (isIndex) { st.phase = "repair"; st.repCursor = 0; }
        else { st.phase = "done"; st.finishedAt = new Date().toISOString(); }
      }
      outcome = isIndex ? "indexed" : "repaired";
    } catch (e) {
      outcome = "tick_error"; failed = true;
      if (st) {
        st.lastError = String(e && e.message || e);
        st.counts.tickErrors = (Number(st.counts.tickErrors) || 0) + 1;
      }
    } finally {
      if (!failed && turn === this.repTurn) for (const pair of touchedShards) {
        try { await this.state.storage.put("rep:idx/" + pair[0], pair[1]); } catch (eIdx) { failed = true; outcome = "tick_error"; if (st) st.lastError = "shard_write:" + String(eIdx && eIdx.message || eIdx); }
      }
      /* the same records again at the next tick; after five tries they are passed over, so one broken record never stops the rest */
      if (st && from) { st.again = failed ? (Number(st.again) || 0) + 1 : 0; if (failed && st.again <= 5) { st.phase = from[0]; st[from[1]] = from[2]; st.finishedAt = null; } }
        if (st && counted && failed && st.again <= 5) st.counts = Object.assign(counted, st.counts.tickErrors ? { tickErrors: st.counts.tickErrors } : {});
      if (st && outcome !== "paced") {
        st.lastTickAt = Date.now();
        st.lastTickOutcome = outcome;
        nextAt = Math.max(nextAt, Date.now() + (cfg.enabled && cfg.userKey ? Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS) : SB_REPAIR_HEARTBEAT_MS));
        if (outcome === "done") nextAt = Math.max(nextAt, (Number(st.lastScanAt) || 0) + SB_REPAIR_RESCAN_MS);
        st.nextAlarmAt = nextAt;
        try { await this.repairPersist(); } catch (_ePersist) {}
      }
    }
  }
  async settlePersist() {
    await this.state.storage.put("settle_state", { cfg: this.settleCfg, st: this.settleSt });
  }
  settleSnapshot() {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : null;
    const now = Date.now();
    return {
      enabled: !!cfg.enabled, userKey: cfg.userKey || null, gapMs: cfg.gapMs || SB_SETTLE_GAP_MS,
      phase: st ? st.phase || "idle" : "idle",
      queueDepth: st && Array.isArray(st.queue) ? st.queue.length : 0,
      scanCursor: st ? Number(st.scanCursor) || 0 : 0,
      scanTotal: st && Array.isArray(st.scanIds) ? st.scanIds.length : 0,
      counts: st && st.counts && typeof st.counts === "object" ? st.counts : {},
      startedAt: st ? st.startedAt || null : null,
      finishedAt: st ? st.finishedAt || null : null,
      lastScanAt: st ? Number(st.lastScanAt) || 0 : 0,
      lastTickAt: st ? Number(st.lastTickAt) || 0 : 0,
      lastTickOutcome: st ? st.lastTickOutcome || null : null,
      lastError: st ? st.lastError || null : null,
      nextAlarmAt: st ? Number(st.nextAlarmAt) || 0 : 0,
      nextTickInMs: st && st.nextAlarmAt ? Math.max(0, (Number(st.nextAlarmAt) || 0) - now) : null,
      version: SB_SETTLE_VERSION
    };
  }
  async settleOp(body) {
    await this.ready;
    const mode = String(body.mode || "state");
    if (mode === "cfg") {
      const c = Object.assign({}, SB_SETTLE_DEFAULT, this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : {});
      if (body.enabled != null) { c.enabled = !!body.enabled; c.set = true; }
      if (body.userKey != null) {
        const uk = String(body.userKey);
        c.userKey = SB_SETTLE_USER_RE.test(uk) ? uk : null;
        if (this.settleCfg && c.userKey !== (this.settleCfg.userKey || null)) this.settleSt = sbSettleNewState();
        this.settleTurn = (this.settleTurn || 0) + 1;
      }
      if (body.gapMs != null) c.gapMs = Math.min(120000, Math.max(10000, Math.round(Number(body.gapMs) || SB_SETTLE_GAP_MS)));
      this.settleCfg = c;
      await this.settlePersist();
      let cur = null;
      try { cur = await this.state.storage.getAlarm(); } catch (_e) {}
      if (c.enabled && c.userKey && (cur == null || cur > Date.now() + 600000)) await this.state.storage.setAlarm(Date.now() + 1000);
      return this.json({ ok: true, settle: this.settleSnapshot() });
    }
    return this.json({ ok: true, settle: this.settleSnapshot() });
  }
  async settleScanStart(now0) {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const turn = this.settleTurn, listed = await sbSettleListRecent(this.env.BRAIN_BUCKET, prefixB);
    if (turn !== this.settleTurn) return; /* the settings were changed while the list was read */
    const st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : sbSettleNewState();
    const leftWas = await this.state.storage.get("settle_left"), all = sbSettlePickScanIds(listed, st.openIds, Number(st.scannedThrough) || 0, leftWas), ids = all.slice(0, SB_SETTLE_SCAN_MAX_IDS), rest = all.slice(SB_SETTLE_SCAN_MAX_IDS, SB_SETTLE_SCAN_MAX_IDS + SB_SETTLE_LEFT_MAX_IDS);
    if (rest.length || Array.isArray(leftWas) && leftWas.length) await this.state.storage.put("settle_left", rest);
    st.lost = [];
    st.scanIds = ids;
    st.openNext = [];
    st.scanStartedAt = now0;
    st.scanCursor = 0;
    if (!Array.isArray(st.queue)) st.queue = [];
    if (!st.dead || typeof st.dead !== "object") st.dead = {};
    Object.keys(st.dead).forEach(function (k) { if (!(Number(st.dead[k]) > now0)) delete st.dead[k]; });
    st.phase = ids.length ? "scan" : "fetch";
    st.lastScanAt = now0;
    st.startedAt = new Date(now0).toISOString();
    st.finishedAt = null; /* a new round is not finished */
    st.lastError = null;
    this.settleSt = st;
  }
  async settleScanStep(st, now0) {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const bucket = this.env.BRAIN_BUCKET;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const ids = Array.isArray(st.scanIds) ? st.scanIds : [];
    const byId = new Map((Array.isArray(st.queue) ? st.queue : []).map(function (q) { return [String(q.i), q]; }));
    let processed = 0, cpuUsed = 0, bytesLoaded = 0;
    while (processed < SB_SETTLE_SCAN_MAX_BATCHES && st.scanCursor < ids.length && cpuUsed < SB_SETTLE_SCAN_CPU_BUDGET_MS && bytesLoaded < SB_SETTLE_SCAN_BYTES_PER_TICK) {
      const id = String(ids[st.scanCursor] || "");
      st.scanCursor = (Number(st.scanCursor) || 0) + 1;
      processed++;
      if (!id) continue;
      st.counts.scanned = (Number(st.counts.scanned) || 0) + 1;
      let text = null;
      try { const obj = await bucket.get(prefixB + id); text = obj ? await obj.text() : null; }
      catch (_eGet) { text = null; }
      /* a record that could not be read now stays on the list */
      const lose = function (x) { if (!Array.isArray(st.lost)) st.lost = []; if (x && st.lost.length < 1000 && st.lost.indexOf(x) < 0) st.lost.push(x); };
      const later = function () { if (Array.isArray(st.openNext) && st.openNext.length < SB_SETTLE_OPEN_MAX_IDS) st.openNext.push(id); else lose(id); };
      if (!text) { later(); st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; continue; }
      bytesLoaded += text.length;
      if (text.length > LEARN_POST_MAX_BYTES) { later(); st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; continue; }
      const tp0 = Date.now();
      let batch = null;
      try { batch = JSON.parse(text); } catch (_eParse) { batch = null; }
      cpuUsed += Date.now() - tp0;
      if (!batch || typeof batch !== "object") { later(); st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; continue; }
      if (sbSettleStillOpen(batch, now0)) { if (Array.isArray(st.openNext) && st.openNext.length < SB_SETTLE_OPEN_MAX_IDS) st.openNext.push(id); else lose(id); }
      const c = sbSettleBatchCandidate(batch, now0);
      if (!c) continue;
      if (st.dead && Number(st.dead[c.i]) > now0) { st.counts.skippedDead = (Number(st.counts.skippedDead) || 0) + 1; continue; }
      const ex = byId.get(c.i);
      if (ex) { if (c.k && (!ex.k || c.k < ex.k)) ex.k = c.k; continue; }
      c.b = id;
      byId.set(c.i, c);
      st.queue.push(c);
      st.counts.candidates = (Number(st.counts.candidates) || 0) + 1;
    }
    st.queue.sort(function (a, b) { return ((Number(a.a) || 0) - (Number(b.a) || 0)) || ((Number(b.k) || 0) - (Number(a.k) || 0)); });
    if (st.queue.length > SB_SETTLE_QUEUE_CAP) {
      st.counts.droppedOverCap = (Number(st.counts.droppedOverCap) || 0) + (st.queue.length - SB_SETTLE_QUEUE_CAP);
      if (!Array.isArray(st.lost)) st.lost = [];
      for (const q of st.queue.slice(SB_SETTLE_QUEUE_CAP)) if (q.b && st.lost.length < 1000 && st.lost.indexOf(q.b) < 0) st.lost.push(q.b);
      st.queue.length = SB_SETTLE_QUEUE_CAP;
    }
    if (st.scanCursor >= ids.length) {
      st.phase = "fetch"; st.scanIds = [];
      if (Array.isArray(st.lost) && st.lost.length) {
        const was = await this.state.storage.get("settle_left");
        await this.state.storage.put("settle_left", [...new Set(st.lost.concat(Array.isArray(was) ? was : []))].slice(0, SB_SETTLE_LEFT_MAX_IDS));
        st.lost = [];
      }
      st.openIds = Array.isArray(st.openNext) ? st.openNext : [];
      st.openNext = [];
      st.scannedThrough = Number(st.scanStartedAt) || now0;
    }
    return "scanned";
  }
  async settleFetchStep(st, now0, cfg) {
    const bucket = this.env.BRAIN_BUCKET;
    const prefixS = LEARN_V1_PREFIX + cfg.userKey + "/settle/";
    let fetched = 0, looked = 0;
    const seenThisTick = new Set();
    /* games that need no question any more go fast, but not without end in one turn */
    while (fetched < SB_SETTLE_MAX_EVENTS_PER_TICK && looked < 40 && Array.isArray(st.queue) && st.queue.length) {
      looked++;
      const ready = st.queue.findIndex(function (x) { return !x || !x.i || !(Number(x.n) > now0); });
      if (ready < 0) break;
      if (ready > 0) st.queue.unshift(st.queue.splice(ready, 1)[0]);
      const q = st.queue[0];
      if (!q || !q.i) { st.queue.shift(); continue; }
      if (seenThisTick.has(String(q.i))) break;
      seenThisTick.add(String(q.i));
      if ((Number(q.a) || 0) >= SB_SETTLE_ATTEMPT_MAX) {
        st.counts.gaveUp = (Number(st.counts.gaveUp) || 0) + 1;
        if (!st.dead || typeof st.dead !== "object") st.dead = {};
        st.dead[String(q.i)] = now0 + SB_SETTLE_DEAD_COOLDOWN_MS;
        st.queue.shift(); continue;
      }
      try {
        const existing = await bucket.get(prefixS + q.i);
        /* only a result that can be read and is of this game counts */
        let there = null; if (existing) { try { there = JSON.parse(await existing.text()); } catch (_eOld) { there = null; } }
        if (there && String(there.eventId) === String(q.i) && there.payload && typeof there.payload === "object") { if (!there.source || sbSettleSameGame(q, there.source, there.payload) && sbSettleGame(there.source, there.payload).scores.every(sbSettleWholeScore)) { st.queue.shift(); continue; } }
      } catch (_eHead) {}
      const r = await this.settleFetchEvent(q);
      st.counts.fetchAttempts = (Number(st.counts.fetchAttempts) || 0) + 1;
      if (r && r.ok) {
        const body = { v: SB_SETTLE_VERSION, at: new Date().toISOString(), source: r.source, league: q.l, eventId: q.i, payload: r.payload };
        let text = null;
        try { text = JSON.stringify(body); } catch (_eStr) { text = null; }
        if (!text || text.length > SB_SETTLE_PAYLOAD_MAX_BYTES) {
          st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1;
          sbSettleRetryLater(q, "too_large", now0);
        } else {
          try { await bucket.put(prefixS + q.i, text); st.counts.staged = (Number(st.counts.staged) || 0) + 1; st.queue.shift(); }
          catch (_ePut) { st.counts.writeErrors = (Number(st.counts.writeErrors) || 0) + 1; st.lastError = "put_failed:" + q.i; sbSettleRetryLater(q, "put_failed", now0); }
        }
      } else {
        st.counts.fetchErrors = (Number(st.counts.fetchErrors) || 0) + 1;
        sbSettleRetryLater(q, r && r.reason, now0);
        st.queue.push(st.queue.shift());
        if (r && r.reason) st.lastError = String(r.reason).slice(0, 200);
      }
      fetched++;
    }
    if (!st.queue.length) { st.phase = "done"; st.finishedAt = new Date().toISOString(); }
    return fetched ? "fetched" : looked ? "looked" : "fetch_idle";
  }
  settleOnlyThis(q, r) { return r && r.ok && !sbSettleSameGame(q, r.source, r.payload) ? { ok: false, reason: "other_game" } : r; }
  async settleFetchEvent(q) {
    const id = String(q.i);
    const rSrOnly = this.settleOnlyThis(q, await this.settleFetchSr(id));
    if (rSrOnly && rSrOnly.ok) return rSrOnly;
    return rSrOnly || { ok: false, reason: "no_source" };
  }
  async settleFetchSr(id) {
    if (!/^\d+$/.test(id)) return { ok: false, reason: "sr_non_numeric" };
    let res = null, text = "";
    try {
      const ctl = new AbortController();
      const to = setTimeout(function () { try { ctl.abort(); } catch (_e) {} }, 10000);
      try { res = await fetch(SB_SR_GISMO_BASE + "match_info/" + encodeURIComponent(id), { headers: { "Accept": "application/json" }, signal: ctl.signal }); }
      finally { clearTimeout(to); }
      if (!res || !res.ok) return { ok: false, reason: "sr_http_" + (res ? res.status : 0) };
      text = await res.text();
    } catch (e) {
      return { ok: false, reason: "sr_error:" + String(e && e.message || e).slice(0, 120) };
    }
    let j = null;
    try { j = text ? JSON.parse(text) : null; } catch (_e) { return { ok: false, reason: "sr_parse" }; }
    const data = j && j.doc && j.doc[0] && j.doc[0].data || null;
    const m = data && (data.match || data) || null;
    if (!m || !m.teams || !m.teams.home || !m.teams.away) return { ok: false, reason: "sr_no_match" };
    const ms = String(m.matchstatus || "");
    const sid = Number(m.status && m.status._id);
    if (!(ms === "result" || sid === 100 || sid === 110 || sid === 120)) return { ok: false, reason: "sr_not_final" };
    const r = m.result || {};
    if (![r.home, r.away].every(sbSettleWholeScore)) return { ok: false, reason: "sr_no_score" };
    return { ok: true, source: "sportradar", payload: await this.settlePeriods(m, id) };
  }
  /* a finished game whose own page has the score but no quarters (seen on 27 December 2026 after an overtime): the match card has them. Only the same game with the same score counts */
  async settlePeriods(m, id) {
    const has = (x) => ["p1", "p2", "p3"].every((k) => { const p = x && x.periods && x.periods[k]; return !!p && [p.home, p.away].every(sbSettleWholeScore); }); if (has(m)) return m;
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
    try { const res = await fetch(SB_SR_GISMO_BASE + "stats_match_get/" + encodeURIComponent(id), { headers: { "Accept": "application/json" }, signal: ctl.signal }), j = res.ok ? await res.json() : null, d = j && j.doc && j.doc[0] && j.doc[0].data, x = d && d.result || {};
      return d && String(d._id) === id && has(d) && Number(x.home) === Number(m.result.home) && Number(x.away) === Number(m.result.away) ? Object.assign({}, m, { periods: d.periods }) : m;
    } catch (_e) { return m; } finally { clearTimeout(to); }
  }
  async settleTick() {
    const now0 = Date.now();
    let _mm = null;
    try { _mm = await bbMaintRead(this.env); } catch (_mfE) { _mm = { state: "unavailable", reason: "flag_read_failed" }; }
    if (!_mm || _mm.state !== "disabled") { bbMaintNoteFrozenTick("settle", _mm && _mm.state || "unavailable"); if (this.settleSt && typeof this.settleSt === "object") this.settleSt.nextAlarmAt = now0 + SB_SETTLE_HEARTBEAT_MS; return; }
    const cfg = Object.assign({}, SB_SETTLE_DEFAULT, this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : {});
    this.settleCfg = cfg;
    const active = !!(cfg.enabled && cfg.userKey && this.env && this.env.BRAIN_BUCKET);
    const gap = active ? Math.max(10000, Math.min(cfg.gapMs || SB_SETTLE_GAP_MS, 120000)) : SB_SETTLE_HEARTBEAT_MS;
    let nextAt = now0 + gap;
    let outcome = "ok";
    let st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : null;
    sbSettleSoundState(st);
    try {
      if (!active) { outcome = "disabled"; return; }
      if (!st) st = this.settleSt = sbSettleNewState();
      if (st.phase !== "scan" && st.lastTickAt && now0 - Number(st.lastTickAt) < gap) {
        outcome = "paced";
        nextAt = Number(st.lastTickAt) + gap;
        return;
      }
      if ((st.phase === "idle" || st.phase === "done" || st.phase === "fetch") && now0 - (Number(st.lastScanAt) || 0) >= (st.phase === "idle" ? 0 : SB_SETTLE_RESCAN_MS)) {
        await this.settleScanStart(now0);
        outcome = "scanned";
        return;
      }
      if (st.phase === "scan") {
        if (Array.isArray(st.queue) && st.queue.length) { await this.settleFetchStep(st, now0, cfg); st.phase = "scan"; }
        outcome = await this.settleScanStep(st, now0);
        return;
      }
      if (st.phase === "fetch") {
        outcome = await this.settleFetchStep(st, now0, cfg);
        return;
      }
      outcome = "done";
    } catch (e) {
      outcome = "tick_error";
      if (st) {
        st.lastError = String(e && e.message || e);
        st.counts.tickErrors = (Number(st.counts.tickErrors) || 0) + 1;
      }
    } finally {
      if (st) {
        if (outcome !== "paced") st.lastTickAt = Date.now();
        st.lastTickOutcome = outcome;
        nextAt = Math.max(nextAt, Date.now() + (st.phase === "scan" ? Math.max(30000, Math.min(gap, 12000)) : gap));
        if (outcome === "done") nextAt = Math.max(nextAt, (Number(st.lastScanAt) || 0) + SB_SETTLE_RESCAN_MS);
        if (st.phase === "fetch" && Array.isArray(st.queue) && st.queue.length) {
          const soonest = st.queue.reduce(function (m, x) { return Math.min(m, Number(x && x.n) || 0); }, Infinity);
          nextAt = Math.max(nextAt, Math.min(soonest, (Number(st.lastScanAt) || 0) + SB_SETTLE_RESCAN_MS));
        }
        st.nextAlarmAt = nextAt;
        try { await this.settlePersist(); } catch (_ePersist) {}
      }
    }
  }
}

function sbRepNewState() {
  return {
    phase: "idle",
    queue: [],
    idxCursor: 0,
    repCursor: 0,
    lastScanAt: 0,
    batchesTotal: 0,
    repairedTotal: 0,
    counts: {},
    startedAt: null,
    finishedAt: null,
    lastTickAt: 0,
    lastTickOutcome: null,
    lastError: null,
    nextAlarmAt: 0
  };
}
function sbRepNormLg(lg) {
  return String(lg || "unknown").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}
function sbRepTeamKey(league, id, name) {
  const lg = sbRepNormLg(league);
  const cid = id == null ? "" : String(id).trim();
  if (/^\d+$/.test(cid)) return lg + ":id:" + cid;
  const nm = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return nm ? lg + ":n:" + nm : "";
}
function sbRepShardAddGame(teams, key, g) {
  if (!teams || !key || !Number.isFinite(g.ts) || !Number.isFinite(g.scored) || !Number.isFinite(g.allowed)) return;
  let list = teams[key];
  if (!Array.isArray(list)) list = teams[key] = [];
  const known = list.find(function (x) { return g.gid != null && x[3] != null ? String(x[3]) === String(g.gid) : Number(x[0]) === Number(g.ts); });
  if (known) { known[1] = g.scored; known[2] = g.allowed; }
  /* a game stands in as many records as it was predicted: it counts once */
  if (list.some(function (x) { return String(x[3]) === String(g.gid) || Number(x[0]) === Number(g.ts); })) return;
  list.push([g.ts, g.scored, g.allowed, g.gid]);
  list.sort(function (a, b) { return (Number(b[0]) || 0) - (Number(a[0]) || 0); });
  if (list.length > SB_REPAIR_SHARD_KEEP) list.length = SB_REPAIR_SHARD_KEEP;
}
function sbRepAddBatchGames(shard, batch) {
  if (!shard || !batch || !batch.league) return null;
  const lg = sbRepNormLg(batch.league);
  const ts = Number(batch.eventDateMs);
  if (!Number.isFinite(ts)) return lg;
  const keyA = sbRepTeamKey(batch.league, batch.teamAId, batch.teamAName);
  const keyB = sbRepTeamKey(batch.league, batch.teamBId, batch.teamBName);
  if (!keyA || !keyB || keyA === keyB) return lg;
  let actA = NaN, actB = NaN, total = NaN;
  const mkts = Array.isArray(batch.markets) ? batch.markets : [];
  for (const m of mkts) {
    const mk = String(m && m.marketKey || "").toLowerCase();
    if (!m || m.actualValue == null || typeof m.actualValue === "boolean" || String(m.actualValue).trim() === "") continue;
    const v = Number(m.actualValue);
    if (!Number.isFinite(v)) continue;
    if (mk === "team_a") actA = v;
    else if (mk === "team_b") actB = v;
    else if (mk === "ft") total = v;
  }
  if (!Number.isFinite(actA) && Number.isFinite(actB) && Number.isFinite(total)) actA = total - actB;
  if (!Number.isFinite(actB) && Number.isFinite(actA) && Number.isFinite(total)) actB = total - actA;
  if (!Number.isFinite(actA) || !Number.isFinite(actB)) return lg;
  if (![actA, actB].every((v) => Number.isInteger(v) && v >= 0 && v <= 300) || Number.isFinite(total) && total !== actA + actB) return lg;
  const gid = lg + "|" + String(batch.eventId || batch.eventKey || (keyA + "|" + keyB + "|" + ts));
  let s = shard[lg];
  if (!s || typeof s !== "object" || !s.t || typeof s.t !== "object") shard[lg] = s = { t: {} };
  sbRepShardAddGame(s.t, keyA, { ts: ts, scored: actA, allowed: actB, gid: gid });
  sbRepShardAddGame(s.t, keyB, { ts: ts, scored: actB, allowed: actA, gid: gid });
  return lg;
}
function sbRepRecomputeForm(teams, teamKey, asOfMs, excludeEventId, n) {
  const games = [];
  const list = teams ? teams[teamKey] : null;
  if (!Array.isArray(list)) return { games: games, n: 0 };
  const cutoff = Number(asOfMs) - SB_REPAIR_CUTOFF_MS;
  for (let i = 0; i < list.length && games.length < n; i++) {
    const g = list[i];
    if (!Array.isArray(g)) continue;
    const ts = Number(g[0]);
    if (!Number.isFinite(ts) || ts >= cutoff) continue;
    if (excludeEventId && String(g[3]) === String(excludeEventId)) continue;
    games.push({ ts: ts, scored: Number(g[1]), allowed: Number(g[2]) });
  }
  return { games: games, n: games.length };
}
/* how far the scores saved at capture are from the game list, over the games both hold; null when fewer than three can be compared */
function sbRepDelta(stored, recomputed) {
  const a = (Array.isArray(stored) ? stored : []).filter(function (v) { return v != null && v !== "" && typeof v !== "boolean"; }).map(Number).filter(Number.isFinite), k = Math.min(5, a.length, recomputed.length);
  if (k < 3) return null;
  const mean = function (v) { return v.slice(0, k).reduce(function (s, x) { return s + x; }, 0) / k; };
  return Math.abs(mean(a) - mean(recomputed));
}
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
var SB_SHARED_BASE = "https://www.sportybet.com/api/ng/";
/* LOCKED INPUT sbSharedGateFetch: owner order, do not change. */
async function sbSharedGateFetch(env, upstream, kind, maxWaitMs, init) {
  const t0 = Date.now();
  const fail = function (msg) { return { res: null, text: "", contentType: null, status: 0, retries: 0, error: "gate_unavailable: " + msg, timedOut: false, gate: "unavailable", gateStatus: "unavailable", gateError: msg, gateWaitMs: Date.now() - t0, source: "worker_gate", upstreamAttempts: 0, upstreamAttemptDetails: [] }; };
  if (!env || !env.SB_SHARED_GATE || typeof env.SB_SHARED_GATE.idFromName !== "function") return fail("shared SportyBet gate binding missing");
  const u = String(upstream || "");
  if (u.indexOf(SB_SHARED_BASE) !== 0) return fail("not a SportyBet address");
  const path = u.slice(SB_SHARED_BASE.length).replace(/([?&])_t=[^&]*&?/, "$1").replace(/[?&]$/, "");
  const method = (init && init.method) || "GET";
  const req = { path: path, method: method, body: (init && init.body) || undefined, kind: kind === "book" ? "book" : "read", owner: "ih", reuseMs: 0, maxWaitMs: Math.max(1000, Number(maxWaitMs) || SB_USER_MAX_WAIT_MS) };
  let meta, text = "";
  try {
    const stub = env.SB_SHARED_GATE.get(env.SB_SHARED_GATE.idFromName("tabletennis-" + SB_SHARED_PLACE), { locationHint: SB_SHARED_PLACE });
    /* the gate waits at most maxWaitMs and gives SportyBet at most 20 seconds more; one that is still silent 5 seconds later hangs */
    let timer = 0;
    try {
      await Promise.race([(async function () {
        const r = await stub.fetch("https://gate/run", { method: "POST", body: JSON.stringify(req) }), said = r.headers.get("X-Gate"), body = await r.text();
        try { meta = JSON.parse(said || "{}"); } catch (_e) { meta = null; }
        text = body;
      })(), new Promise(function (_ok, no) { timer = setTimeout(function () { no(new Error("gate_timeout")); }, req.maxWaitMs + 25000); })]);
    } finally { clearTimeout(timer); }
  } catch (e) { return fail(String(e && e.message || e)); }
  if (!meta || !meta.gate) return fail("gate reply unreadable");
  const t1 = Date.now();
  if (meta.gate === "busy" || meta.gate === "paused" || meta.gate === "cap") {
    const gate = meta.gate === "busy" ? "busy" : "cooldown";
    const retryAfterSec = Math.max(1, Math.ceil(((Number(meta.retryAt) || (t1 + 60000)) - t1) / 1000));
    return {
      res: { ok: false, status: 429, headers: { get: function (n) { return String(n).toLowerCase() === "retry-after" ? String(retryAfterSec) : null; } } },
      text: JSON.stringify({ error: "rate_limited", reason: gate, detail: meta.reason || null, source: "shared_gate_" + meta.gate }),
      contentType: "application/json", status: 429, retries: 0, error: null, timedOut: false,
      gate: gate, gateStatus: gate, gateReason: meta.reason || null, source: "shared_gate_" + meta.gate, gateWaitMs: t1 - t0, gateError: null,
      upstreamRequestStartEpochMs: null, upstreamResponseEndEpochMs: null, upstreamDurationMs: null, upstreamAttempts: 0, upstreamAttemptDetails: [], retryAfterSec: retryAfterSec
    };
  }
  if (meta.gate === "error") return { res: null, text: "", contentType: null, status: 0, retries: 0, error: meta.error || "sportybet_fetch_failed", timedOut: /abort|timeout/i.test(String(meta.error || "")), gate: "granted", gateStatus: "released", source: "sportybet", gateWaitMs: t1 - t0, upstreamAttempts: 1, upstreamAttemptDetails: [] };
  const status = Number(meta.status) || 0;
  const cls = sbClassifyUpstream(status, text);
  return {
    res: { ok: status >= 200 && status < 300, status: status, headers: { get: function () { return null; } } },
    text: text, contentType: "application/json", status: status, retries: 0, error: null, timedOut: false,
    gate: "granted", gateStatus: "released", gateWaitMs: t1 - t0, source: "sportybet", upstreamHttpStatus: status,
    appCode: cls.appCode, upstreamAppCode: cls.appCode, upstreamAttempts: 1, upstreamAttemptDetails: [],
    upstreamRequestStartEpochMs: null, upstreamResponseEndEpochMs: Number(meta.at) || t1,
    retryAfterSec: cls.rateLimited ? Math.max(1, Math.ceil(((Number(meta.retryAt) || (t1 + 600000)) - t1) / 1000)) : null,
    upstreamBodySnippet: cls.rateLimited ? String(text || "").slice(0, 400) : null
  };
}
/* END LOCKED INPUT */
/* LOCKED INPUT sbSharedGateStatus: owner order, do not change. */
async function sbSharedGateStatus(env) {
  if (!env || !env.SB_SHARED_GATE || typeof env.SB_SHARED_GATE.idFromName !== "function") return { ok: false, error: "shared SportyBet gate binding missing" };
  try {
    const stub = env.SB_SHARED_GATE.get(env.SB_SHARED_GATE.idFromName("tabletennis-" + SB_SHARED_PLACE), { locationHint: SB_SHARED_PLACE });
    const st = await (await stub.fetch("https://gate/status")).json();
    return Object.assign({ ok: true, shared: "table tennis + ice hockey", place: SB_SHARED_PLACE }, st);
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}
/* END LOCKED INPUT */

/* LOCKED INPUT sbGateFetch: owner order, do not change. */
async function sbGateFetch(env, key, upstream, timeoutMs, kind, headers, maxWaitMs, init, requestTrace) {
  return sbSharedGateFetch(env, upstream, kind, maxWaitMs, init);
}
/* END LOCKED INPUT */







var BB_SPORTY_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-Call-Site",
  "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
};
var SB_UP_TIMEOUT_MS = 8e3;
var SB_BOOK_TIMEOUT_MS = 1e4;

var SB_LIST_FRESH_MS = 9e5;
var SB_EVENT_FRESH_MS = 6e5;
var SB_STALE_MS = 216e5;
var SB_CACHE_PREFIX = "sporty/v1/";


function sbCacheHeaders(state, ageMs, extra) {
  const h = {
    "X-Sporty-Cache": state,
    "X-BB-Cache": state === "hit" ? "HIT" : "MISS",
    "X-Sporty-Cache-Age": String(Math.max(0, Math.round((ageMs || 0) / 1e3))),
    "X-Cache": state === "hit" ? "HIT" : state === "stale" ? "STALE" : "MISS",
    "X-Cache-Age": String(Math.max(0, Math.round((ageMs || 0) / 1e3)))
  };
  if (state === "stale")
    h["X-Sporty-Stale"] = "1";
  return Object.assign(h, extra || {});
}
function sbTimingHeaders(diag) {
  const d = diag || {};
  const h = {};
  const source = d.source || (d.cached ? "cache" : (d.gateStatus ? "worker_gate" : "sportybet"));
  h["X-Sporty-Upstream"] = String(source);
  if (d.reason != null) h["X-Sporty-Upstream-Reason"] = String(d.reason);
  if (d.upstreamHttpStatus != null || d.upstreamStatus != null) h["X-Sporty-Upstream-Status"] = String(d.upstreamHttpStatus != null ? d.upstreamHttpStatus : d.upstreamStatus);
  if (d.upstreamRequestStartEpochMs != null) h["X-Sporty-Upstream-Request-Start"] = String(d.upstreamRequestStartEpochMs);
  if (d.upstreamResponseEndEpochMs != null) h["X-Sporty-Upstream-Response-End"] = String(d.upstreamResponseEndEpochMs);
  if (d.upstreamDurationMs != null) h["X-Sporty-Upstream-Duration"] = String(d.upstreamDurationMs);
  if (d.upstreamAttempts != null) h["X-Sporty-Upstream-Attempts"] = String(d.upstreamAttempts);
  if (d.sincePreviousStartMs != null) h["X-Sporty-Since-Previous-Start-Ms"] = String(d.sincePreviousStartMs);
  if (d.sincePreviousResponseEndMs != null) h["X-Sporty-Since-Previous-Response-End-Ms"] = String(d.sincePreviousResponseEndMs);
  if (d.appCode != null) h["X-Sporty-Biz-Code"] = String(d.appCode);
  if (d.gateStatus != null) h["X-Sporty-Gate-Status"] = String(d.gateStatus);
  if (d.gateWaitMs != null) h["X-Sporty-Gate-Wait-Ms"] = String(d.gateWaitMs);
  if (d.cacheStatus != null) h["X-Sporty-Cache"] = String(d.cacheStatus);
  if (d.requestId) h["X-Request-Id"] = String(d.requestId);
  const timing = [];
  if (d.gateWaitMs != null && Number.isFinite(Number(d.gateWaitMs))) timing.push("gate;dur=" + Math.max(0, Number(d.gateWaitMs)));
  if (d.upstreamDurationMs != null && Number.isFinite(Number(d.upstreamDurationMs))) timing.push("sportybet;dur=" + Math.max(0, Number(d.upstreamDurationMs)));
  if (timing.length) h["Server-Timing"] = timing.join(", ");
  return h;
}
function bbSportyJson(obj, status, extra) {
  const diagHeaders = obj && obj._diag ? sbTimingHeaders(obj._diag) : {};
  return new Response(JSON.stringify(obj), { status, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, BB_SPORTY_CORS, diagHeaders, extra || {}) });
}
var SB_BOOK_URL = "https://www.sportybet.com/api/ng/orders/share";
function bbBookJson(obj, status, extra) {
  const diagHeaders = obj && obj._diag ? sbTimingHeaders(obj._diag) : {};
  return new Response(JSON.stringify(obj), { status, headers: Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
  }, diagHeaders, extra || {}) });
}
function bbBookReason(bizCode, message) {
  const m = String(message || "").toLowerCase();
  if (bizCode === 1e4)
    return "ok";
  if (bizCode === 19411 || /too many (requests|attempts)|rate.?limit|too frequent|slow down/.test(m)) /* before the word "limit" of a stake */
    return "rate_limited";
  if (/login|auth|token|session/.test(m)) /* first: "invalid token" is no wrong selection */
    return "auth_required";
  if (/\bevent\b.*\bend(s|ed)?\b|finished|result/.test(m))
    return "event_finished";
  if (/odds|price|change/.test(m))
    return "selection_changed";
  if (/suspend|closed|not open|inactive/.test(m))
    return "market_suspended";
  if (/stake|amount|limit|maximum|minimum/.test(m))
    return "stake_limit";
  if (/not exist|invalid|not found|unknown/.test(m))
    return "selection_not_found";
  return "upstream_rejected";
}
var MAX_BOOK_SELECTIONS = 50;
function bbBookField(v, max) { const s = typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : ""; return s.length <= max && /^[\w:.=|&+\-]*$/.test(s) ? s : ""; }
async function bbSportyBookRoute(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
    } });
  }
  if (request.method !== "POST") return bbBookJson({ error: "method_not_allowed" }, 405);
  if (Number(request.headers.get("Content-Length") || 0) > 65536) return bbBookJson({ error: "body_too_large" }, 413);
  let body;
  try { const t = await request.text(); if (t.length > 65536) return bbBookJson({ error: "body_too_large" }, 413); body = JSON.parse(t); } catch (_e) { return bbBookJson({ error: "invalid_json" }, 400); }
  if (!body || typeof body !== "object" || !Array.isArray(body.selections)) return bbBookJson({ error: "missing_selections" }, 400);
  const sels = body.selections;
  if (sels.length < 1 || sels.length > MAX_BOOK_SELECTIONS) return bbBookJson({ error: "selections_must_be_1_to_" + MAX_BOOK_SELECTIONS }, 400);
  const cleaned = [];
  for (let i = 0; i < sels.length; i++) {
    const s = sels[i];
    if (!s || typeof s !== "object") return bbBookJson({ error: "invalid_selection_at_index_" + i }, 400);
    let eventId = bbBookField(s.eventId, 60);
    const marketId = bbBookField(s.marketId, 40);
    const outcomeId = bbBookField(s.outcomeId, 80);
    const specifier = bbBookField(s.specifier, 200);
    if (s.specifier != null && String(s.specifier).trim() !== specifier) return bbBookJson({ error: "selection_" + i + "_bad_specifier" }, 400);
    if (!eventId || !marketId || !outcomeId) return bbBookJson({ error: "selection_" + i + "_missing_required_field" }, 400);
    if (/^\d+$/.test(eventId)) eventId = "sr:match:" + eventId;
    const sel = { eventId, marketId, outcomeId, specifier };
    if (s.productId != null && String(s.productId) !== "") { const pid = bbBookField(s.productId, 40); if (!pid || String(s.productId).trim() !== pid) return bbBookJson({ error: "selection_" + i + "_bad_product" }, 400); sel.productId = pid; }
    cleaned.push(sel);
  }
  const requestId = sbReqId();
  const payload = JSON.stringify({ selections: cleaned });
  const bookKey = "book:" + requestId;
  const out = await sbGateFetch(env, bookKey, SB_BOOK_URL, SB_BOOK_TIMEOUT_MS, "book", null, SB_USER_MAX_WAIT_MS, { method: "POST", body: payload });
  const diag = sbDiag({ route: "/sporty/book", upstream: SB_BOOK_URL, source: out.source || (out.gate === "unavailable" ? "worker_gate" : "sportybet"), upstreamStatus: out.status, upstreamHttpStatus: out.status, appCode: out.appCode, contentType: out.contentType, durationMs: out.upstreamDurationMs, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, upstreamAttempts: out.upstreamAttempts, previousUpstreamRequestStartEpochMs: out.previousUpstreamRequestStartEpochMs, previousUpstreamResponseEndEpochMs: out.previousUpstreamResponseEndEpochMs, previousUpstreamRoute: out.previousUpstreamRoute, sincePreviousStartMs: out.sincePreviousStartMs, sincePreviousResponseEndMs: out.sincePreviousResponseEndMs, upstreamAttemptDetails: out.upstreamAttemptDetails, gateStatus: out.gateStatus || out.gate, gateWaitMs: out.gateWaitMs, gateError: out.gateError, reportError: out.gateError, retryAfterSec: out.retryAfterSec, requestId: requestId, cacheStatus: "miss" });
  if (out.gate === "unavailable") { diag.reason = "gate_unavailable"; return bbBookJson({ ok: false, error: "gate_unavailable", detail: out.error, requestId: requestId, _diag: diag }, 503); }
  if (out.gate === "cooldown" || out.gate === "busy") { diag.reason = "gate_" + out.gate; return bbBookJson({ ok: false, error: "rate_limited", reason: out.gate, detail: out.gateReason || null, retryAfter: out.retryAfterSec, requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 1) }); }
  if (!out.res) { diag.reason = "upstream_fetch_failed"; return bbBookJson({ ok: false, error: "upstream_fetch_failed", detail: out.error || "no_response", requestId: requestId, _diag: diag }, 502); }
  let data = null;
  try { data = JSON.parse(out.text); } catch (_e) {}
  if (!data) { diag.reason = "invalid_json"; return bbBookJson({ ok: false, error: "upstream_not_json", bizCode: null, requestId: requestId, _diag: diag }, 502); }
  const bizCode = data.bizCode != null ? Number(data.bizCode) : null;
  const message = data.message != null ? String(data.message) : "";
  if (out.status === 429 || bizCode === 19411 || bizCode !== 10000 && bbBookReason(bizCode, message) === "rate_limited" || /rate limit exceeded/i.test(out.text || "")) {
    diag.reason = "rate_limited";
    return bbBookJson({ ok: false, error: "rate_limited", reason: "upstream_19411", bizCode: data && data.bizCode != null ? Number(data.bizCode) : null, upstreamStatus: out.status, retryAfter: out.retryAfterSec, upstreamBody: String(out.text || "").slice(0, 200), requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 60) });
  }
  if (bizCode === 10000 && data.data && typeof data.data.shareCode === "string" && data.data.shareCode.trim()) {
    return bbBookJson({ ok: true, bizCode: 10000, message: "Success", data: { shareCode: data.data.shareCode.trim(), shareURL: [data.data.shareURL, data.data.shareUrl].find((x) => typeof x === "string" && x) || "" }, requestId: requestId, _diag: diag }, 200);
  }
  const status = out.res.ok && bizCode !== 10000 ? 422 : 502;
  return bbBookJson({ ok: false, error: message || "upstream_error", reason: bizCode === 10000 ? "missing_share_code" : bbBookReason(bizCode, message), bizCode, selections: cleaned.length, requestId: requestId, _diag: diag }, status);
}
var SB_BOOKING_URL = "https://www.sportybet.com/api/ng/orders/share/";
async function bbSportyBookingRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  const code = String(url.searchParams.get("code") || "").toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return bbSportyJson({ bizCode: 50200, error: "bad_code", hint: "code must be 4-12 alphanumeric chars" }, 400);
  const requestId = sbReqId();
  const upstream = SB_BOOKING_URL + encodeURIComponent(code);
  const out = await sbGateFetch(env, "booking:" + code, upstream, SB_UP_TIMEOUT_MS, "book", null, SB_USER_MAX_WAIT_MS);
  const diag = sbDiag({ route: "/sporty/booking", upstream: upstream, source: out.source || (out.gate === "unavailable" ? "worker_gate" : "sportybet"), upstreamStatus: out.status, upstreamHttpStatus: out.status, appCode: out.appCode, contentType: out.contentType, durationMs: out.upstreamDurationMs, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, upstreamAttempts: out.upstreamAttempts, previousUpstreamRequestStartEpochMs: out.previousUpstreamRequestStartEpochMs, previousUpstreamResponseEndEpochMs: out.previousUpstreamResponseEndEpochMs, previousUpstreamRoute: out.previousUpstreamRoute, sincePreviousStartMs: out.sincePreviousStartMs, sincePreviousResponseEndMs: out.sincePreviousResponseEndMs, upstreamAttemptDetails: out.upstreamAttemptDetails, gateStatus: out.gateStatus || out.gate, gateWaitMs: out.gateWaitMs, gateError: out.gateError, reportError: out.gateError, retryAfterSec: out.retryAfterSec, requestId: requestId, cacheStatus: "miss" });
  if (out.gate === "unavailable") { diag.reason = "gate_unavailable"; return bbSportyJson({ ok: false, error: "gate_unavailable", detail: out.error, requestId: requestId, _diag: diag }, 503); }
  if (out.gate === "cooldown" || out.gate === "busy") { diag.reason = "gate_" + out.gate; return bbSportyJson({ ok: false, error: "rate_limited", reason: out.gate, retryAfter: out.retryAfterSec, requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 1) }); }
  if (!out.res) { diag.reason = "upstream_fetch_failed"; return bbSportyJson({ bizCode: 50200, error: "upstream_fetch_failed: " + String(out.error || "no_response"), requestId: requestId, _diag: diag }, 502); }
  let data = null;
  try { data = JSON.parse(out.text); } catch (_e) {}
  const isRateLimited = out.status === 429 || (data && Number(data.bizCode) === 19411) || /rate limit exceeded/i.test(out.text || "");
  if (isRateLimited) {
    diag.reason = "rate_limited";
    return bbSportyJson({ ok: false, error: "rate_limited", reason: "upstream_19411", bizCode: data && data.bizCode != null ? Number(data.bizCode) : null, upstreamStatus: out.status, retryAfter: out.retryAfterSec, upstreamBody: String(out.text || "").slice(0, 200), requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 60) });
  }
  if (!out.res.ok || !data) {
    diag.reason = !out.res.ok ? "upstream_http_" + out.status : "invalid_json";
    return bbSportyJson({ bizCode: 50200, error: "upstream " + out.status + ": " + String(out.text || "").slice(0, 300), requestId: requestId, _diag: diag }, 502);
  }
  return bbSportyJson(Object.assign({}, data, { requestId: requestId, _diag: diag }), 200);
}

function sbReqId() {
  try { return crypto.randomUUID(); }
  catch (_e) { return "req-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10); }
}
function sbDiag(o) {
  return {
    route: o.route,
    upstream: o.upstream,
    source: o.source == null ? null : o.source,
    upstreamStatus: o.upstreamStatus == null ? null : o.upstreamStatus,
    upstreamHttpStatus: o.upstreamHttpStatus == null ? (o.upstreamStatus == null ? null : o.upstreamStatus) : o.upstreamHttpStatus,
    appCode: o.appCode == null ? (o.upstreamAppCode == null ? null : o.upstreamAppCode) : o.appCode,
    contentType: o.contentType == null ? null : o.contentType,
    durationMs: o.durationMs == null ? null : o.durationMs,
    upstreamRequestStartEpochMs: o.upstreamRequestStartEpochMs == null ? null : o.upstreamRequestStartEpochMs,
    upstreamResponseEndEpochMs: o.upstreamResponseEndEpochMs == null ? null : o.upstreamResponseEndEpochMs,
    upstreamDurationMs: o.upstreamDurationMs == null ? null : o.upstreamDurationMs,
    upstreamAttempts: o.upstreamAttempts == null ? 0 : o.upstreamAttempts,
    previousUpstreamRequestStartEpochMs: o.previousUpstreamRequestStartEpochMs == null ? null : o.previousUpstreamRequestStartEpochMs,
    previousUpstreamResponseEndEpochMs: o.previousUpstreamResponseEndEpochMs == null ? null : o.previousUpstreamResponseEndEpochMs,
    previousUpstreamRoute: o.previousUpstreamRoute == null ? null : o.previousUpstreamRoute,
    sincePreviousStartMs: o.sincePreviousStartMs == null ? null : o.sincePreviousStartMs,
    sincePreviousResponseEndMs: o.sincePreviousResponseEndMs == null ? null : o.sincePreviousResponseEndMs,
    upstreamAttemptDetails: Array.isArray(o.upstreamAttemptDetails) ? o.upstreamAttemptDetails : [],
    gateStatus: o.gateStatus == null ? null : o.gateStatus,
    gateWaitMs: o.gateWaitMs == null ? null : o.gateWaitMs,
    gateError: o.gateError == null ? null : o.gateError,
    reportError: o.reportError == null ? null : o.reportError,
    cacheStatus: o.cacheStatus == null ? (o.cached ? (o.stale ? "stale" : "hit") : null) : o.cacheStatus,
    serverTiming: o.serverTiming == null ? ((o.gateWaitMs != null || o.upstreamDurationMs != null) ? [o.gateWaitMs != null ? "gate;dur=" + Math.max(0, Number(o.gateWaitMs) || 0) : null, o.upstreamDurationMs != null ? "sportybet;dur=" + Math.max(0, Number(o.upstreamDurationMs) || 0) : null].filter(Boolean).join(", ") : null) : o.serverTiming,
    retryAfterSec: o.retryAfterSec == null ? null : o.retryAfterSec,
    retries: o.retries || 0,
    requestId: o.requestId,
    requestTrace: o.requestTrace == null ? null : o.requestTrace,
    reason: o.reason == null ? null : o.reason,
    cached: !!o.cached,
    stale: !!o.stale,
    ageMs: o.ageMs == null ? 0 : o.ageMs,
    staleAgeMs: o.staleAgeMs == null ? null : o.staleAgeMs,
    upstreamBody: o.upstreamBody == null ? null : o.upstreamBody
  };
}

async function sbCacheStatusRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  let entries = 0, truncated = false, entriesError = null;
  try {
    if (env && env.BRAIN_BUCKET) {
      let cursor = undefined;
      for (let page = 0; page < 5; page++) {
        const l = await env.BRAIN_BUCKET.list({ prefix: SB_CACHE_PREFIX, limit: 1000, cursor: cursor });
        entries += ((l && l.objects) || []).length;
        truncated = !!(l && l.truncated);
        if (!truncated) break;
        cursor = l.cursor;
        if (!cursor) break;
      }
    }
  } catch (e) { entries = null; entriesError = String(e && e.message || e); }
  const shared = await sbSharedGateStatus(env);
  return bbSportyJson({
    ok: true,
    version: "ih-v1.0.0-basketball-parity-port",
    sharedGate: shared,
    entries: entries, truncated: truncated, entriesError: entriesError,
    listFreshMs: SB_LIST_FRESH_MS,
    eventFreshMs: SB_EVENT_FRESH_MS,
    staleMs: SB_STALE_MS,
    at: Date.now()
  }, 200, sbCacheHeaders("miss", 0, { "X-Request-Id": sbReqId() }));
}
/* Design (owner's orders of 30 Dec 2026): the games and their lines come from Bangbet, SportyBet and Superbet alone. The list of games is Bangbet's list and SportyBet's stored one put together, each
   game once: both use the same number for a game. The lines of a game are joined in worker/book-lines.js: for each box the copy that was read last counts, the others confirm it. */
var IH_GAMES_KEY = "ih-books/v1/list.json", IH_GAMES_TTL_MS = 4 * 60e3, IH_GAMES_MEM = null, IH_GAMES_PAGE = 100, IH_LINES_MAX_IDS = 15;
/* a game that is opened is asked for now; a copy of the last minute is good enough. Many games at once: a copy of the last five minutes */
var IH_LINES_YOUNG_MS = 60e3, IH_LINES_MANY_MS = 10 * 60e3;
function ihBookAsk() { return { fetch: function (u, o) { return fetch(u, Object.assign({ signal: AbortSignal.timeout(7000) }, o)); } }; }
async function ihGames(env) {
  const now = Date.now(), idx = await ihsRead(env, "index.json"), all = await booksMeta(env, now);
  const ver = [idx ? idx.newestAt || idx.at : 0, idx ? idx.n : 0, all.bangbet ? all.bangbet.listAt || 0 : 0].join(":");
  const fits = function (x) { return x && x.ver === ver && now - x.at >= 0 && now - x.at < IH_GAMES_TTL_MS; };
  if (fits(IH_GAMES_MEM)) return IH_GAMES_MEM;
  const kept = await ihReadJson(env.BRAIN_BUCKET, IH_GAMES_KEY).catch(function () { return null; });
  if (fits(kept)) return IH_GAMES_MEM = kept;
  const snap = idx ? await ihsRead(env, "snap.json") : null;
  const games = joinGames(all, snap && snap.events, now).filter(function (g) { return !ihsBlocked(g.cn, g.tn) && !BOOKS_BLOCKED.test(g.cn + " " + g.tn); });
  const made = { ver: ver, at: now, sbAt: idx ? Number(idx.newestAt || idx.at) || 0 : 0, bbAt: all.bangbet ? Number(all.bangbet.listAt) || 0 : 0, games: games };
  if (games.length) { IH_GAMES_MEM = made; try { await env.BRAIN_BUCKET.put(IH_GAMES_KEY, JSON.stringify(made), { httpMetadata: { contentType: "application/json" } }); } catch (_p) {} }
  return made;
}
function ihGameEvent(g) {
  const id = "sr:match:" + g.id, tid = g.t ? "sr:tournament:" + g.t : g.tn;
  return { eventId: id, sbEventId: id, homeTeamName: String(g.home || ""), awayTeamName: String(g.away || ""), homeTeamId: g.hi ? "sr:competitor:" + g.hi : "", awayTeamId: g.ai ? "sr:competitor:" + g.ai : "",
    estimateStartTime: g.at, startTime: new Date(g.at).toISOString(), status: 0, provider: "three-books", sport: { id: IHS_SPORT, name: "Ice Hockey" }, sportId: IHS_SPORT,
    category: { id: g.c ? "sr:category:" + g.c : "", name: g.cn }, tournament: { id: tid, name: g.tn }, __tid: tid, __tn: g.tn, __tcat: g.cn, __tsport: "Ice Hockey", from: g.from };
}
async function ihGamesList(url, env) {
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1)), L = await ihGames(env), now = Date.now();
  const all = L.games.filter(function (g) { return g.at > now; }), some = all.slice((page - 1) * IH_GAMES_PAGE, page * IH_GAMES_PAGE), last = page * IH_GAMES_PAGE >= all.length, by = Object.create(null);
  if (!all.length) return bbSportyJson({ ok: false, error: "games_not_ready", detail: "Neither Bangbet's nor SportyBet's list of games is there yet.", provider: "three-books", retryable: true }, 503, BB_SPORTY_CORS);
  const events = some.map(function (g) { const e = ihGameEvent(g), k = e.__tid + "|" + g.cn; (by[k] = by[k] || { id: e.__tid, name: g.tn, category: e.category, sport: e.sport, events: [] }).events.push(e); return e; });
  const at = Math.max(L.sbAt, L.bbAt), ageMs = Math.max(0, now - at);
  return bbSportyJson({ bizCode: 10000, ok: true, route: "/sporty/list", provider: "three-books", page: page, pageSize: IH_GAMES_PAGE, totalNum: all.length, eventCount: events.length, hasMore: !last, endOfData: last, partial: false, errors: [], cached: true,
    stale: ageMs > 90 * 60e3, staleAgeMs: ageMs > 90 * 60e3 ? ageMs : 0, readAt: { bangbet: L.bbAt || null, sportybet: L.sbAt || null }, data: { tournaments: Object.keys(by).map(function (k) { return by[k]; }) }, events: events, at: now }, 200, sbCacheHeaders("hit", ageMs, { "X-Sporty-Upstream": "three-books" }));
}
/* the page knows the boxes by other numbers than the bookmakers: total 225, team totals 227 and 228, each period __qx_p1 to __qx_p3. _rid is the number a bet is booked with */
var IH_PAGE_MARKET = { "18": "225", "19": "227", "20": "228" };
function ihPageMarkets(markets) {
  const out = [];
  (markets || []).forEach(function (m) {
    const id = String(m.id), nr = id === "446" ? (/(?:^|[|&])periodnr=([1-3])(?:$|[|&])/.exec(String(m.specifier || "")) || [])[1] : ""; if (nr === undefined) return;
    const to = nr ? "__qx_p" + nr : IH_PAGE_MARKET[id] || id; out.push(to === id ? m : Object.assign({}, m, { id: to, _rid: id }));
  });
  return out;
}
/* SportyBet's stored copy of one game, with the time it was read */
async function ihSportyGame(env, n) {
  const idx = await ihsRead(env, "index.json"), all = idx && await ihsRead(env, "ev-" + ihsBucket(n) + ".json"), e = all && all["sr:match:" + n];
  return e ? { ev: e, at: ihsReadAt(idx, e) } : null;
}
/* the lines of one game, or null when nobody knows it. live: a bookmaker may be asked now */
async function ihGameLines(env, n, maxAge, live) {
  const now = Date.now(), L = await ihGames(env); let id = n, g = L.games.find(function (x) { return x.id === id; });
  if (!g) { const M = await sridMapLoad(env).catch(function () { return null; }), to = srIdNum(M && sridMapGet(M, n)); if (to && to !== n) { id = to; g = L.games.find(function (x) { return x.id === id; }); } } /* a number from before 30 December 2026 */
  if (g && !(g.at > now)) return null;
  const copies = live ? await booksNow(env, ihBookAsk(), id, now, maxAge) : await booksRead(env, id, now), own = await ihSportyGame(env, id).catch(function () { return null; });
  if (own && Number(own.ev.estimateStartTime) > now) copies.push(sportyCopy(own.ev, own.at));
  if (!g && copies.length) { const c = copies[0], i = String(c.league || "").indexOf(" - "); g = { id: id, at: c.start, home: c.home, away: c.away, hi: "", ai: "", t: "", tn: i > 0 ? c.league.slice(i + 3) : String(c.league || ""), c: "", cn: i > 0 ? c.league.slice(0, i) : "", from: c.book }; }
  if (!g || !(g.at > now)) return null;
  const data = ihGameEvent(g), J = joinLines(copies, { home: data.homeTeamName, away: data.awayTeamName }, Date.now(), true), at = J ? J.at : now;
  data.markets = J ? ihPageMarkets(J.markets) : [];
  return { bizCode: 10000, ok: true, route: "/sporty/event", provider: "three-books", data: data, markets: data.markets, sbEventId: data.sbEventId, requestedId: "sr:match:" + n, marketsUnavailable: !data.markets.length, stale: false, staleAgeMs: 0,
    quoteAgeMs: Math.max(0, Date.now() - at), quoteFetchedAt: at, lead: J ? J.leadName : "", books: J ? J.books : {}, confirm: J ? J.confirm : null, at: Date.now() };
}
async function ihLinesOne(url, env) {
  const raw = String(url.searchParams.get("id") || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(raw);
  if (!m) return bbSportyJson({ ok: false, error: "bad_id", hint: "id must be numeric or sr:match:12345" }, 400, BB_SPORTY_CORS);
  const body = await ihGameLines(env, m[1], url.searchParams.get("fresh") === "1" ? 15e3 : IH_LINES_YOUNG_MS, true);
  return body ? bbSportyJson(body, 200, BB_SPORTY_CORS) : bbSportyJson({ ok: false, error: "event_not_available", eventId: raw, retryable: true }, 404, BB_SPORTY_CORS);
}
async function ihLinesMany(url, env) {
  const asked = [], seen = {}, missing = [], events = {};
  String(url.searchParams.get("ids") || "").split(",").forEach(function (v) {
    const t = String(v || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(t); if (!t || m && seen[m[1]]) return;
    if (m && asked.length < IH_LINES_MAX_IDS) { seen[m[1]] = 1; asked.push(m[1]); } else { const k = m ? "sr:match:" + m[1] : t.slice(0, 40); if (missing.indexOf(k) < 0 && missing.length < 60) missing.push(k); } /* numbers that were not asked are told as missing */
  });
  if (!asked.length) return bbSportyJson({ ok: false, error: "bad_ids", hint: "ids=123,456 (numeric or sr:match:123), at most " + IH_LINES_MAX_IDS }, 400, BB_SPORTY_CORS);
  const left = asked.slice();
  await Promise.all([1, 2, 3, 4, 5].map(async function () { while (left.length) { const n = left.shift(), body = await ihGameLines(env, n, IH_LINES_MANY_MS, true).catch(function () { return null; }); if (body && body.markets.length) events["sr:match:" + n] = body; else missing.push("sr:match:" + n); } }));
  return bbSportyJson({ ok: true, route: "/sporty/events", provider: "three-books", events: events, missing: missing, count: Object.keys(events).length, at: Date.now() }, 200, BB_SPORTY_CORS);
}

var LIVE_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-User, X-Engine-Proxy-Token",
  "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing",
  "Access-Control-Max-Age": "86400"
};
var LIVE_NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
  "Expires": "0"
};
function liveJson(obj, status, extra) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign(
      { "Content-Type": "application/json; charset=utf-8" },
      LIVE_CORS,
      LIVE_NO_STORE,
      extra || {}
    )
  });
}
/* LOCKED INPUT bbSportyRoute: owner order, do not change. */
async function bbSportyRoute(request, url, env, ctx) {
  const p = url.pathname;
  if (p === "/sporty/booking") return bbSportyBookingRoute(request, url, env);
  if (p === "/sporty/book") return ihBookTranslated(request, env);
  if (p === "/sporty/cache-status") return sbCacheStatusRoute(request, url, env);
  if (p !== "/sporty/list" && p !== "/sporty/event" && p !== "/sporty/events") return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  if (p === "/sporty/list") return ihGamesList(url, env);
  if (p === "/sporty/event") return ihLinesOne(url, env);
  return ihLinesMany(url, env);
}
/* END LOCKED INPUT */


var TK3_PREFIX = "tk3:";

var TK3_CHUNK_ID_RE = /^[ar]:\d{4}-\d{2}-\d{2}$/;
var TK3_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function tk3Key(user, part) {
  return TK3_PREFIX + user + ":" + part;
}
/* the 31st of February is no day */
function tk3RealDay(d) { const t = Date.parse(d + "T00:00:00Z"); return isFinite(t) && new Date(t).toISOString().slice(0, 10) === d ? d : "0000-00-00"; }
function tk3Day(p) {
  const s = String(p && (p.createdAt || p.eventDate) || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(s))
    return tk3RealDay(s.slice(0, 10));
  const t = Date.parse(s);
  return isFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00";
}
function tk3IsSettled(p) {
  const st = String(p && p.resultStatus || "").toLowerCase();
  return st !== "" && st !== "pending";
}
function tk3PickKey(p) {
  if (!p)
    return "";
  if (p.pickId)
    return String(p.pickId);
  return String(p.signature || "");
}
function tk3Stamp(p) {
  return Date.parse(p && p.updatedAt || "") || Date.parse(p && p.settledAt || "") || Date.parse(p && p.createdAt || "") || Date.parse(p && p.eventDate || "") || 0;
}
function tk3Prefer(cur, inc) {
  if (!cur)
    return inc;
  if (!inc)
    return cur;
  const cs = tk3IsSettled(cur), is = tk3IsSettled(inc);
  const opened = (p) => Date.parse(p.manualReopenedAt || "") || 0, byHand = (p) => Math.max(Date.parse(p.manualSettledAt || "") || 0, opened(p));
  const settledAt = (p) => Math.max(Date.parse(p.settledAt || "") || 0, Date.parse(p.manualSettledAt || "") || 0);
  if (cs && !is)
    return opened(inc) > settledAt(cur) ? inc : cur;
  if (is && !cs)
    return opened(cur) > settledAt(inc) ? cur : inc;
  const cm = byHand(cur), im = byHand(inc);
  if ((cm || im) && cm !== im)
    return im > cm ? inc : cur;
  const ct = tk3Stamp(cur), it = tk3Stamp(inc);
  return it >= ct ? inc : cur;
}
function tk3IsTomb(p, tombSet) {
  if (!tombSet || !tombSet.size || !p)
    return false;
  return p.pickId && tombSet.has(String(p.pickId)) || p.signature && tombSet.has(String(p.signature));
}
function tk3ChunkMeta(picks, text, rev) {
  let w = 0, l = 0, pu = 0, pend = 0;
  for (const p of picks) {
    const st = String(p.resultStatus || "").toLowerCase();
    if (st === "win")
      w++;
    else if (st === "loss")
      l++;
    else if (st === "push")
      pu++;
    else if (!tk3IsSettled(p))
      pend++;
  }
  return { rev, n: picks.length, w, l, p: pu, pend, b: text.length };
}
function tk3StatsFromManifest(m) {
  const s = { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0, pending: 0 };
  for (const id in m.chunks || {}) {
    const c = m.chunks[id];
    s.total += c.n;
    s.wins += c.w;
    s.losses += c.l;
    s.pushes += c.p;
    s.pending += c.pend;
    if (id.startsWith("r:"))
      s.settled += c.n;
  }
  return s;
}
function tk3EmptyManifest() {
  return { v: 3, rev: 0, updatedAt: null, stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0, pending: 0 }, chunks: {}, snaps: {}, tomb: [] };
}
function tk3Lean(p) {
  const o = {};
  for (const k in p) {
    if (k === "snapshot")
      continue;
    if (k.charCodeAt(0) === 95 && k !== "_hasSnap")
      continue;
    o[k] = p[k];
  }
  return o;
}


var TK3_FIRST_WRITE_WILDCARD = true;
function r2KvAdapter(r2, prefix) {
  const p = prefix || "";
  return {
    async get(key, opts) {
      const obj = await r2.get(p + key);
      if (obj) {
        if (opts && opts.type === "json")
          return await obj.json();
        if (opts && opts.type === "stream")
          return obj.body;
        if (opts && opts.type === "arrayBuffer")
          return await obj.arrayBuffer();
        return await obj.text();
      }
      return null;
    },
    async getVersioned(key) {
      const obj = await r2.get(p + key);
      if (!obj)
        return null;
      return { text: await obj.text(), etag: obj.etag };
    },
    async putIf(key, value, etag) {
      const onlyIf = etag ? { etagMatches: etag } : TK3_FIRST_WRITE_WILDCARD ? { etagDoesNotMatch: "*" } : null;
      const res = await r2.put(p + key, value, onlyIf ? { onlyIf } : void 0);
      return !!res;
    },
    async put(key, value) {
      return await r2.put(p + key, value);
    },
    async delete(key) {
      return await r2.delete(p + key);
    }
  };
}
var TRACKER_STATE_PREFIX = "tracker_state_v2:";
var CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Content-Encoding, X-Content-SHA256, X-Tracker-User, X-Engine-User, X-Engine-Proxy-Token, X-Engine-Call-Site, Accept",
  "Access-Control-Max-Age": "86400"
};
var TRACKER_NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
  Vary: "X-Engine-User"
};
var TRACKED_PICKS_LIMIT = 500;
var TRACKER_ARCHIVED_LIMIT = 2e3;
function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders
    }
  });
}
function textResponse(text, status = 200, extraHeaders = {}) {
  return new Response(text, {
    status,
    headers: {
      ...CORS_HEADERS,
      ...extraHeaders
    }
  });
}

function cloneDefaultTrackerState() {
  return {
    activePicks: [],
    archivedPicks: [],
    stats: {
      total: 0,
      settled: 0,
      wins: 0,
      losses: 0,
      pushes: 0
    },
    updatedAt: null
  };
}
function sanitizeTrackerUser(raw) {
  const value = String(raw || "").trim();
  if (!/^[a-zA-Z0-9_-]{8,120}$/.test(value))
    return null;
  return value;
}
function getTrackerStateKey(userKey) {
  return `${TRACKER_STATE_PREFIX}${userKey}`;
}
function normalizeTeamName(value) {
  const s = String(value || "").toLowerCase().replace(/[øæœßłđðþı]/g, c => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/-/g, " ")
    .replace(/\ba&m\b/g, "a and m").replace(/&/g, " and ").replace(/[.''()<>&"]/g, "").replace(/\bsaint\b/g, "st").replace(/\s+/g, " ").trim();
  return /[\p{L}\p{N}]/u.test(s) ? s : "";
}
/* the line of a pick in its name: the exact one it was opened with, the same as in the app, so 5.25 and 5.5 stay two picks */
function trackedLine(pick) { const l = pick == null ? null : pick.openLine != null && pick.openLine !== "" && Number.isFinite(Number(pick.openLine)) ? pick.openLine : pick.line; return l == null || l === "" || !Number.isFinite(Number(l)) ? "noline" : String(Number(l)); }
function normalizeModelVersion(value) {
  return String(value || "").trim() || "unknown";
}
function makeTrackedMatchupKey(pick) {
  const home = normalizeTeamName(pick?.homeTeam || "");
  const away = normalizeTeamName(pick?.awayTeam || "");
  if (!home && !away)
    return "";
  return [home, away].sort().join(" vs ");
}
function makeTrackedSignature(pick) {
  /* Design: Auto picks have their own signature and never merge with a pick made by hand. */
  return (pick?.auto === true ? "auto|" : "") + [
    pick?.eventId || "",
    pick?.eventDate || "",
    pick?.league || "",
    normalizeTeamName(pick?.homeTeam || ""),
    normalizeTeamName(pick?.awayTeam || ""),
    pick?.marketKey || "",
    trackedLine(pick),
    String(pick?.side || "").toLowerCase()
  ].join("|");
}
function ensureTrackedPickKeys(pick = {}) {
  const next = { ...pick };
  next.homeTeam = next.homeTeam || "\u2014";
  next.awayTeam = next.awayTeam || "\u2014";
  next.homeTeamKey = next.homeTeamKey || normalizeTeamName(next.homeTeam);
  next.awayTeamKey = next.awayTeamKey || normalizeTeamName(next.awayTeam);
  next.matchupKey = next.matchupKey || makeTrackedMatchupKey(next);
  next.marketKey = next.marketKey || "other";
  next.marketName = next.marketName || "\u2014";
  next.side = String(next.side || "").toLowerCase();
  next.inputSource = next.inputSource || "unknown";
  next.isLock = !!next.isLock;
  next.confidence = next.confidence || "";
  next.confidenceGrade = String(next.confidenceGrade || next.confidence || next?.diagnostics?.confidenceGrade || "").toUpperCase();
  next.resultStatus = ["pending", "win", "loss", "push", "void"].includes(String(next.resultStatus || "pending").toLowerCase()) ? String(next.resultStatus || "pending").toLowerCase() : "pending";
  next.modelVersion = normalizeModelVersion(next.modelVersion);
  next.createdAt = next.createdAt || ( new Date()).toISOString();
  next.signature = next.signature || makeTrackedSignature(next);
  return next;
}
function getTrackerPickStamp(pick) {
  return Date.parse(pick?.updatedAt || "") || Date.parse(pick?.settledAt || "") || Date.parse(pick?.createdAt || "") || Date.parse(pick?.eventDate || "") || 0;
}
function getTrackerStateUpdatedAtMs(state) {
  return Date.parse(state?.updatedAt || "") || 0;
}
function isBetterLineForSide(side, nextLine, savedLine) {
  const next = Number(nextLine);
  const saved = Number(savedLine);
  if (!Number.isFinite(next) || next <= 0)
    return false;
  if (!Number.isFinite(saved) || saved <= 0)
    return true;
  if (side === "over")
    return next < saved;
  if (side === "under")
    return next > saved;
  return false;
}
function makeTrackerActiveMergeKey(pick = {}) {
  const safe = ensureTrackedPickKeys(pick);
  return makeTrackedSignature(safe);
}
function choosePreferredActivePick(existingPick, incomingPick) {
  const current = ensureTrackedPickKeys(existingPick || {});
  const incoming = ensureTrackedPickKeys(incomingPick || {});
  const currentStatus = String(current.resultStatus || "pending").toLowerCase();
  const incomingStatus = String(incoming.resultStatus || "pending").toLowerCase();
  if (incomingStatus === "pending" && currentStatus !== "pending")
    return current;
  if (currentStatus === "pending" && incomingStatus !== "pending")
    return incoming;
  const sameSide = String(current.side || "") === String(incoming.side || "");
  if (sameSide && ["over", "under"].includes(String(current.side || "").toLowerCase())) {
    if (isBetterLineForSide(current.side, incoming.line, current.line))
      return incoming;
    if (isBetterLineForSide(current.side, current.line, incoming.line))
      return current;
  }
  const incomingStamp = getTrackerPickStamp(incoming);
  const currentStamp = getTrackerPickStamp(current);
  if (incomingStamp !== currentStamp)
    return incomingStamp > currentStamp ? incoming : current;
  const incomingEdge = Math.abs(Number(incoming.edgePct || 0));
  const currentEdge = Math.abs(Number(current.edgePct || 0));
  if (incomingEdge !== currentEdge)
    return incomingEdge > currentEdge ? incoming : current;
  return current;
}
function mergeTrackerActivePicks(currentActive = [], incomingActive = []) {
  const merged = new Map();
  [...currentActive || [], ...incomingActive || []].forEach((rawPick) => {
    const pick = ensureTrackedPickKeys(rawPick || {});
    const key = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
    if (!key)
      return;
    if (!merged.has(key)) {
      merged.set(key, pick);
      return;
    }
    merged.set(key, choosePreferredActivePick(merged.get(key), pick));
  });
  return [...merged.values()].sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)).slice(0, TRACKED_PICKS_LIMIT);
}
function mergeTrackerArchivedPicks(currentArchived = [], incomingArchived = []) {
  const merged = new Map();
  [...currentArchived || [], ...incomingArchived || []].forEach((rawPick) => {
    const pick = ensureTrackedPickKeys(rawPick || {});
    const key = makeTrackedSignature(pick);
    if (!key)
      return;
    if (!merged.has(key)) {
      merged.set(key, pick);
      return;
    }
    const existing = merged.get(key);
    const a = getTrackerPickStamp(pick), b = getTrackerPickStamp(existing), hand = (x) => Math.max(Date.parse(x.manualSettledAt || "") || 0, Date.parse(x.manualReopenedAt || "") || 0), done = (x) => !!x.resultStatus && x.resultStatus !== "pending";
    if (a > b || a === b && (hand(pick) > hand(existing) || hand(pick) === hand(existing) && done(pick) && !done(existing))) {
      merged.set(key, pick);
    }
  });
  return [...merged.values()].sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)).slice(0, TRACKER_ARCHIVED_LIMIT);
}
function rebuildTrackerStatsForState(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks : [];
  const archived = Array.isArray(state?.archivedPicks) ? state.archivedPicks : [];
  const all = [...active, ...archived];
  return {
    total: all.length,
    settled: all.filter((p) => p.resultStatus && p.resultStatus !== "pending").length,
    wins: all.filter((p) => p.resultStatus === "win").length,
    losses: all.filter((p) => p.resultStatus === "loss").length,
    pushes: all.filter((p) => p.resultStatus === "push").length
  };
}
function normalizeTrackerState(raw) {
  const realPick = (p) => p && typeof p === "object" && !Array.isArray(p) && !!(p.signature || p.pickId || p.eventId || p.matchupKey || p.homeTeam || p.marketKey);
  const newest = (list, max) => Array.isArray(list) && list.length > max ? list.filter(realPick).sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)) : list;
  if (raw && typeof raw === "object") raw = { ...raw, activePicks: newest(raw.activePicks, TRACKED_PICKS_LIMIT), archivedPicks: newest(raw.archivedPicks, TRACKER_ARCHIVED_LIMIT) };
  const state = {
    activePicks: Array.isArray(raw?.activePicks) ? raw.activePicks.filter(realPick).slice(0, TRACKED_PICKS_LIMIT).map((p) => ensureTrackedPickKeys(p)) : [],
    archivedPicks: Array.isArray(raw?.archivedPicks) ? raw.archivedPicks.filter(realPick).slice(0, TRACKER_ARCHIVED_LIMIT).map((p) => ensureTrackedPickKeys(p)) : [],
    stats: {
      total: Number(raw?.stats?.total) || 0,
      settled: Number(raw?.stats?.settled) || 0,
      wins: Number(raw?.stats?.wins) || 0,
      losses: Number(raw?.stats?.losses) || 0,
      pushes: Number(raw?.stats?.pushes) || 0
    },
    updatedAt: raw?.updatedAt || null
  };
  state.stats = rebuildTrackerStatsForState(state);
  return state;
}
/* the old rules for picks: this copy only runs in the old way of saving (one piece), which is switched off; the page has the rules that count */
function mergeTrackerStates(currentState, incomingState) {
  const current = currentState && typeof currentState === "object" ? currentState : {};
  const incoming = incomingState && typeof incomingState === "object" ? incomingState : {};
  const merged = {
    activePicks: mergeTrackerActivePicks(current.activePicks, incoming.activePicks),
    archivedPicks: mergeTrackerArchivedPicks(current.archivedPicks, incoming.archivedPicks),
    stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0 },
    updatedAt: new Date(Math.max(
      getTrackerStateUpdatedAtMs(current),
      getTrackerStateUpdatedAtMs(incoming),
      Date.now()
    )).toISOString()
  };
  const archivedSignatures = new Set(
    merged.archivedPicks.map((p) => makeTrackedSignature(p)).filter(Boolean)
  );
  merged.activePicks = merged.activePicks.filter((p) => {
    const sig = makeTrackedSignature(p);
    return !sig || !archivedSignatures.has(sig);
  });
  merged.stats = rebuildTrackerStatsForState(merged);
  return normalizeTrackerState(merged);
}
function isTrackerStateMeaningfullyEmpty(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks.length : 0;
  const archived = Array.isArray(state?.archivedPicks) ? state.archivedPicks.length : 0;
  const total = Number(state?.stats?.total || 0);
  const settled = Number(state?.stats?.settled || 0);
  return active === 0 && archived === 0 && total === 0 && settled === 0;
}
async function writeTrackerState(env, userKey, incomingState) {
  const store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const key = getTrackerStateKey(userKey);
  const safeIncoming = normalizeTrackerState(incomingState || {});
  for (let attempt = 0; attempt < TK3_RMW_ATTEMPTS; attempt++) {
    const cur = await store.getVersioned(key);
    let currentState;
    if (!cur) {
      currentState = cloneDefaultTrackerState();
    } else {
      try {
        currentState = normalizeTrackerState(JSON.parse(cur.text));
      } catch {
        let h = 5381; for (let i = 0; i < cur.text.length; i++) h = ((h << 5) + h + cur.text.charCodeAt(i)) >>> 0;
            await store.putIf(key + ":unreadable-" + h.toString(36), cur.text, null); /* one copy of the same bytes, however often it is tried */
        if (isTrackerStateMeaningfullyEmpty(safeIncoming)) throw new Error("tracker_state_unreadable");
        currentState = cloneDefaultTrackerState();
      }
    }
    if (isTrackerStateMeaningfullyEmpty(safeIncoming) && !isTrackerStateMeaningfullyEmpty(currentState)) {
      return currentState;
    }
    const mergedState = mergeTrackerStates(currentState, safeIncoming);
    const nextState = normalizeTrackerState({
      ...mergedState,
      updatedAt: new Date(Math.max(
        getTrackerStateUpdatedAtMs(currentState),
        getTrackerStateUpdatedAtMs(safeIncoming),
        Date.now()
      )).toISOString()
    });
    if (await store.putIf(key, JSON.stringify(nextState), cur ? cur.etag : null))
      return nextState;
  }
  throw new Error("tk3_write_conflict");
}
var TK3_RMW_ATTEMPTS = 5;
var TK3_CONFLICT = { tk3Conflict: true };
var TK3_MAX_BODY = 150 * 1024;
var TK3_MAX_PICKS = 30;
var TK3_MAX_DAYS_PER_POST = 2;
var TK3_MAX_IDS_PER_GET = 40;
var TK3_LEGACY_GET_ENABLED = true;
var TK3_JSON_HEADERS = { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS };
function tk3Text(body, status = 200) {
  return new Response(body, { status, headers: TK3_JSON_HEADERS });
}
function tk3Err(status, error, extra = {}) {
  return tk3Text(JSON.stringify({ ok: false, v: 3, error, ...extra }), status);
}
async function tk3HasV2(env, userKey) {
  const s = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(getTrackerStateKey(userKey), { type: "stream" });
  if (!s)
    return false;
  try {
    await s.cancel();
  } catch (_) {
  }
  return true;
}
function tk3IdList(raw, re, max) {
  const ids = [...new Set(String(raw || "").split(",").map((s) => s.trim()).filter(Boolean))];
  if (!ids.length || ids.length > max || !ids.every((id) => re.test(id)))
    return null;
  return [...new Set(ids)];
}
function tk3Whole(text, list) { try { const v = JSON.parse(text); return v && typeof v === "object" && Array.isArray(v) === list; } catch (_e) { return false; } }
async function tk3HandleGet(env, userKey, sub, url) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  if (sub === "manifest") {
    const m = await r2Store.get(tk3Key(userKey, "m"));
    if (m != null)
      return tk3Whole(m, false) ? tk3Text(m) : tk3Err(503, "manifest_unreadable", { retryable: true });
    if (await tk3HasV2(env, userKey))
      return tk3Text('{"v":3,"notMigrated":true}');
    return tk3Text(JSON.stringify(tk3EmptyManifest()));
  }
  if (sub === "chunks" || sub === "snaps") {
    const isChunk = sub === "chunks";
    const ids = tk3IdList(url.searchParams.get(isChunk ? "ids" : "days"), isChunk ? TK3_CHUNK_ID_RE : TK3_DAY_RE, TK3_MAX_IDS_PER_GET);
    if (!ids)
      return tk3Err(400, "bad_ids");
    const texts = await Promise.all(ids.map((id) => r2Store.get(tk3Key(userKey, (isChunk ? "c:" : "s:") + id))));
    const broken = ids.filter((id, i) => texts[i] != null && !tk3Whole(texts[i], isChunk));
    if (broken.length)
      return tk3Err(503, "unreadable", { ids: broken, retryable: true });
    if (texts.some((t) => t == null)) {
      const m = await r2Store.get(tk3Key(userKey, "m"));
      if (m != null && !tk3Whole(m, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
      const known = m == null ? {} : JSON.parse(m)[isChunk ? "chunks" : "snaps"] || {}, gone = ids.filter((id, i) => texts[i] == null && known[id] && Number(known[id].n) > 0);
      if (gone.length) return tk3Err(503, "unreadable", { ids: gone, retryable: true });
    }
    const parts = ids.map((id, i) => JSON.stringify(id) + ":" + (texts[i] || (isChunk ? "[]" : "{}")));
    return tk3Text('{"ok":true,"v":3,"' + sub + '":{' + parts.join(",") + "}}");
  }
  return tk3Err(404, "unknown_endpoint");
}
async function tk3HandleDelta(request, env, userKey) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > TK3_MAX_BODY)
    return tk3Err(413, "delta_too_large", { maxBytes: TK3_MAX_BODY });
  const text = await request.text();
  if (new TextEncoder().encode(text).length > TK3_MAX_BODY)
    return tk3Err(413, "delta_too_large", { maxBytes: TK3_MAX_BODY });
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return tk3Err(400, "invalid_json");
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return tk3Err(400, "bad_body");
    const badList = (v, ok) => v != null && !(Array.isArray(v) && v.every((x) => x && typeof x === "object" && !Array.isArray(x) && ok(x)));
    if (badList(body.picks, () => true) || badList(body.deletes, (d) => (typeof d.key === "string" || typeof d.key === "number") && String(d.key).trim() !== "" && (d.day == null || d.day === "" || TK3_DAY_RE.test(String(d.day)))))
      return tk3Err(400, "bad_body");
    const picks = Array.isArray(body?.picks) ? body.picks.filter((p) => p && typeof p === "object") : [];
  const deletes = Array.isArray(body?.deletes) ? body.deletes.filter((d) => d && d.key) : [];
  if (picks.length > TK3_MAX_PICKS)
    return tk3Err(413, "too_many_picks", { maxPicks: TK3_MAX_PICKS });
  for (let attempt = 0; attempt < TK3_RMW_ATTEMPTS; attempt++) {
    const res = await tk3DeltaAttempt(env, userKey, body, picks, deletes);
    if (res !== TK3_CONFLICT)
      return res;
  }
  return tk3Err(503, "tk3_write_conflict", { retryable: true });
}
async function tk3DeltaAttempt(env, userKey, body, picks, deletes) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const mVer = await r2Store.getVersioned(tk3Key(userKey, "m"));
  const mText = mVer ? mVer.text : null;
  let manifest;
  if (mText != null) {
    if (!tk3Whole(mText, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
    manifest = JSON.parse(mText);
  } else {
    if (await tk3HasV2(env, userKey))
      return tk3Err(409, "not_migrated");
    manifest = tk3EmptyManifest();
  }
  manifest.chunks = manifest.chunks || {};
  manifest.snaps = manifest.snaps || {};
  if (typeof manifest.chunks !== "object" || Array.isArray(manifest.chunks) || typeof manifest.snaps !== "object" || Array.isArray(manifest.snaps)) return tk3Err(503, "manifest_unreadable", { retryable: true });
  const tomb = new Set(Array.isArray(manifest.tomb) ? manifest.tomb : []);
  let tombChanged = false;
  const days = new Set();
  for (const d of deletes) {
    const k = String(d.key);
    if (!tomb.has(k)) {
      tomb.add(k);
      tombChanged = true;
    }
    if (d.day && TK3_DAY_RE.test(String(d.day)))
      days.add(String(d.day));
  }
  const noDay = deletes.filter((d) => !(d.day && TK3_DAY_RE.test(String(d.day)))).map((d) => String(d.key)), found = new Set();
  if (noDay.length) {
    const all = Object.keys(manifest.chunks).filter((id) => TK3_CHUNK_ID_RE.test(id) && Number(manifest.chunks[id] && manifest.chunks[id].n) > 0), keys = new Set(noDay), words = noDay.map((k) => JSON.stringify(k));
    for (let i = 0; i < all.length; i += 20) {
      const part = all.slice(i, i + 20), texts = await Promise.all(part.map((id) => r2Store.get(tk3Key(userKey, "c:" + id))));
      part.forEach((id, j) => { if (texts[j] && words.some((w) => texts[j].includes(w)) && tk3Whole(texts[j], true) && JSON.parse(texts[j]).some((p) => p && [tk3PickKey(p), p.pickId, p.signature].some((k) => k != null && keys.has(String(k))))) found.add(id.slice(2)); });
    }
  }
  /* the same pick twice in one parcel, under two days, is one pick */
  const once = new Map();
  for (const p of picks) {
    const k = tk3PickKey(p); if (!k) continue; const was = once.get(k); let best = was ? tk3Prefer(was, p) : p; const other = best === p ? was : p;
    if (other && other.snapshot && !best.snapshot) best = Object.assign({}, best, { snapshot: other.snapshot });
    once.set(k, best);
  }
  picks = [...once.values()];
  const byDay = new Map();
  for (const p of picks) {
    if (!tk3PickKey(p) || tk3IsTomb(p, tomb))
      continue;
    const day = tk3Day(p);
    days.add(day);
    if (!byDay.has(day))
      byDay.set(day, []);
    byDay.get(day).push(p);
  }
  if (days.size > TK3_MAX_DAYS_PER_POST)
    return tk3Err(413, "too_many_days", { maxDays: TK3_MAX_DAYS_PER_POST });
  for (const day of found) days.add(day);
  const dayList = [...days];
  const loaded = await Promise.all(dayList.map((day) => Promise.all([
    r2Store.getVersioned(tk3Key(userKey, "c:a:" + day)),
    r2Store.getVersioned(tk3Key(userKey, "c:r:" + day))
  ])));
  /* a stored part that can not be read is never written over */
  const broken = [];
  loaded.forEach((pair, i) => pair.forEach((v, b) => { if (v && !tk3Whole(v.text, true)) broken.push((b ? "r:" : "a:") + dayList[i]); }));
  if (broken.length) return tk3Err(503, "unreadable", { ids: broken, retryable: true });
  const kept = [];
  const accepted = [];
  const snapAdds = new Map();
  const writes = [];
  const changedChunks = {};
  let metaChanged = false;
  for (let i = 0; i < dayList.length; i++) {
    const day = dayList[i];
    const maps = { a: new Map(), r: new Map() };
    const orig = { a: loaded[i][0], r: loaded[i][1] };
    for (const b of ["a", "r"]) {
      if (!orig[b])
        continue;
      for (const p of JSON.parse(orig[b].text))
        if (p && typeof p === "object") maps[b].set(tk3PickKey(p), p);
    }
    const dirty = { a: false, r: false };
    for (const [b, map] of Object.entries(maps)) {
      for (const [k, p] of map)
        if (tk3IsTomb(p, tomb)) {
          map.delete(k);
          dirty[b] = true;
        }
    }
    for (const raw of byDay.get(day) || []) {
      const key = tk3PickKey(raw);
      const inc = tk3Lean(raw);
      if (raw.snapshot && typeof raw.snapshot === "object") {
        if (!snapAdds.has(day))
          snapAdds.set(day, []);
        snapAdds.get(day).push([key, JSON.stringify(raw.snapshot), true]);
        inc._hasSnap = true;
      }
      const curA = maps.a.get(key), curR = maps.r.get(key);
      const cur = curR || curA;
      const best = cur ? tk3Prefer(cur, inc) : inc;
      if (best === cur && raw.snapshot && snapAdds.has(day)) snapAdds.get(day).forEach((x) => { if (x[0] === key) x[2] = false; }); /* the stored pick is the newer one: its picture stays */
      if (best === cur) {
        kept.push(key);
        if (inc._hasSnap && !cur._hasSnap) { cur._hasSnap = true; dirty[curR ? "r" : "a"] = true; }
        continue;
      }
      if (cur && cur._hasSnap)
        best._hasSnap = true;
      accepted.push(key);
      if (curA) {
        maps.a.delete(key);
        dirty.a = true;
      }
      if (curR) {
        maps.r.delete(key);
        dirty.r = true;
      }
      const b = tk3IsSettled(best) ? "r" : "a";
      maps[b].set(key, best);
      dirty[b] = true;
    }
    for (const b of ["a", "r"]) {
      const id = b + ":" + day;
      if (!dirty[b]) {
        /* an earlier try wrote this part but not the list: the list is set right now */
        const text = orig[b] ? orig[b].text : "[]", listed = manifest.chunks[id];
        if (listed ? listed.b !== text.length : text !== "[]") {
          const rev = (listed && listed.rev || Number(manifest.rev) || 0) + 1;
          if (maps[b].size) manifest.chunks[id] = tk3ChunkMeta([...maps[b].values()], text, rev);
          else delete manifest.chunks[id];
          changedChunks[id] = { rev, text };
          metaChanged = true;
        }
        continue;
      }
      const arr = [...maps[b].values()];
      const prevRev = manifest.chunks[id] && manifest.chunks[id].rev || (orig[b] ? Number(manifest.rev) || 0 : 0);
      const origVer = orig[b];
      if (!arr.length) {
        delete manifest.chunks[id];
        if (origVer)
          writes.push(r2Store.putIf(tk3Key(userKey, "c:" + id), "[]", origVer.etag));
        changedChunks[id] = { rev: prevRev + 1, text: "[]" };
        continue;
      }
      const t = JSON.stringify(arr);
      manifest.chunks[id] = tk3ChunkMeta(arr, t, prevRev + 1);
      writes.push(r2Store.putIf(tk3Key(userKey, "c:" + id), t, origVer ? origVer.etag : null));
      changedChunks[id] = { rev: prevRev + 1, text: t };
    }
  }
  const snapGone = new Map(), snapDays = Object.keys(manifest.snaps).filter((d) => TK3_DAY_RE.test(d)).sort();
  for (const d of deletes) for (const sd of d.day && TK3_DAY_RE.test(String(d.day)) ? [String(d.day)] : [...new Set([...found, ...snapDays.slice(-40)])]) { if (!manifest.snaps[sd]) continue; if (!snapGone.has(sd)) snapGone.set(sd, new Set()); snapGone.get(sd).add(String(d.key)); }
  if (snapAdds.size || snapGone.size) {
    const sdays = [...new Set([...snapAdds.keys(), ...snapGone.keys()])];
    const packs = await Promise.all(sdays.map((d) => r2Store.getVersioned(tk3Key(userKey, "s:" + d))));
    const bad = sdays.filter((d, i) => packs[i] && packs[i].text.trim() && !tk3Whole(packs[i].text, false));
    if (bad.length) return tk3Err(503, "unreadable", { ids: bad, retryable: true });
    sdays.forEach((d, i) => {
      const packVer = packs[i];
      let pack = packVer && packVer.text.trim().length >= 2 ? packVer.text.trim() : "{}";
      if (/^\{\s*\}$/.test(pack)) pack = "{}";
      let n = manifest.snaps[d] && manifest.snaps[d].n || 0;
      let changed = false;
      for (const [key, snapText, newer] of snapAdds.get(d) || []) {
        const k = JSON.stringify(key);
        if (pack.includes(k + ":") && Object.prototype.hasOwnProperty.call(JSON.parse(pack), key)) { /* the same word inside another pick does not count */
          const all = JSON.parse(pack);
          if (newer && JSON.stringify(all[key]) !== snapText) { all[key] = JSON.parse(snapText); pack = JSON.stringify(all); changed = true; }
          continue;
        }
        pack = pack.slice(0, -1) + (pack.length > 2 ? "," : "") + k + ":" + snapText + "}";
        n++;
        changed = true;
      }
      if (snapGone.has(d) && [...snapGone.get(d)].some((key) => pack.includes(JSON.stringify(key) + ":"))) {
        const all = JSON.parse(pack); let cut = 0;
        for (const key of snapGone.get(d)) if (Object.prototype.hasOwnProperty.call(all, key)) { delete all[key]; cut++; }
        if (cut) { pack = JSON.stringify(all); n = Object.keys(all).length; changed = true; }
      }
      if (!changed) {
        if (pack.length > 2 && (!manifest.snaps[d] || manifest.snaps[d].b !== pack.length)) {
          let cnt = n;
          try {
            cnt = Object.keys(JSON.parse(pack)).length;
          } catch (_) {
          }
          manifest.snaps[d] = { rev: (manifest.snaps[d] && manifest.snaps[d].rev || 0) + 1, n: cnt, b: pack.length };
          metaChanged = true;
        }
        return;
      }
      manifest.snaps[d] = { rev: (manifest.snaps[d] && manifest.snaps[d].rev || 0) + 1, n, b: pack.length };
      writes.push(r2Store.putIf(tk3Key(userKey, "s:" + d), pack, packVer ? packVer.etag : null));
    });
  }
  const anyChange = writes.length > 0 || tombChanged || metaChanged;
  if (anyChange) {
    manifest.v = 3;
    manifest.rev = (manifest.rev || 0) + 1;
    manifest.updatedAt = ( new Date()).toISOString();
    manifest.tomb = [...tomb];
    manifest.stats = tk3StatsFromManifest(manifest);
  }
  const mOut = anyChange ? JSON.stringify(manifest) : mText || JSON.stringify(manifest);
  try {
    const results = await Promise.all(writes);
    if (results.some((ok) => ok !== true))
      return TK3_CONFLICT;
    if (anyChange && !await r2Store.putIf(tk3Key(userKey, "m"), mOut, mVer ? mVer.etag : null))
      return TK3_CONFLICT;
  } catch (e) {
    return tk3Err(503, "r2_write_failed", { detail: String(e && e.message || e).slice(0, 120) });
  }
  const cParts = Object.entries(changedChunks).map(([id, c]) => JSON.stringify(id) + ":" + c.rev);
  return tk3Text('{"ok":true,"v":3,"accepted":' + JSON.stringify(accepted) + ',"kept":' + JSON.stringify(kept) + ',"chunks":{' + cParts.join(",") + '},"manifest":' + mOut + "}");
}

async function tk3LegacyGet(env, userKey) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const mText = await r2Store.get(tk3Key(userKey, "m"));
  if (mText == null) {
    const stored = await r2Store.get(getTrackerStateKey(userKey), { type: "stream" });
    if (!stored)
      return jsonResponse({ ok: true, state: cloneDefaultTrackerState() }, 200, TRACKER_NO_STORE_HEADERS);
    const ts2 = typeof IdentityTransformStream !== "undefined" ? new IdentityTransformStream() : new TransformStream();
    const enc2 = new TextEncoder();
    (async () => {
      const w1 = ts2.writable.getWriter();
      await w1.write(enc2.encode('{"ok":true,"state":'));
      w1.releaseLock();
      await stored.pipeTo(ts2.writable, { preventClose: true });
      const w2 = ts2.writable.getWriter();
      await w2.write(enc2.encode("}"));
      await w2.close();
    })();
    return new Response(ts2.readable, { status: 200, headers: TK3_JSON_HEADERS });
  }
  if (!TK3_LEGACY_GET_ENABLED) {
    return jsonResponse({ ok: false, error: "tracker_upgraded_v3", detail: "This app version is out of date. Reload the latest app to sync." }, 409, TRACKER_NO_STORE_HEADERS);
  }
  if (!tk3Whole(mText, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
  const m = JSON.parse(mText);
  const ids = Object.keys(m.chunks || {});
  const st = m.stats || {};
  const stats = { total: st.total || 0, settled: st.settled || 0, wins: st.wins || 0, losses: st.losses || 0, pushes: st.pushes || 0 };
  const groups = [ids.filter((id) => id.startsWith("a:")), ids.filter((id) => id.startsWith("r:"))];
  const ts = typeof IdentityTransformStream !== "undefined" ? new IdentityTransformStream() : new TransformStream();
  const enc = new TextEncoder();
  (async () => {
    const wr = ts.writable.getWriter();
    try {
      await wr.write(enc.encode('{"ok":true,"state":{"activePicks":['));
      for (let g = 0; g < 2; g++) {
        if (g === 1)
          await wr.write(enc.encode('],"archivedPicks":['));
        let first = true;
        for (const id of groups[g]) {
          const s = await r2Store.get(tk3Key(userKey, "c:" + id), { type: "stream" });
          if (!s) {
            if (Number(m.chunks[id] && m.chunks[id].n) > 0) throw new Error("chunk_missing:" + id);
            continue;
          }
          const rd = s.getReader();
          let held = null, started = false, wroteAny = false;
          for (; ; ) {
            const { value, done } = await rd.read();
            if (done)
              break;
            let buf = value;
            if (!started) {
              buf = buf.subarray(1);
              started = true;
            }
            if (held && held.byteLength) {
              if (!wroteAny && !first)
                await wr.write(enc.encode(","));
              await wr.write(held);
              wroteAny = true;
            }
            held = buf;
          }
          if (held && held.byteLength > 1) {
            if (!wroteAny && !first)
              await wr.write(enc.encode(","));
            await wr.write(held.subarray(0, held.byteLength - 1));
            wroteAny = true;
          }
          if (wroteAny)
            first = false;
        }
      }
      await wr.write(enc.encode('],"stats":' + JSON.stringify(stats) + ',"updatedAt":' + JSON.stringify(m.updatedAt || null) + '}}'));
      await wr.close();
    } catch (e) {
      try {
        await wr.abort(e);
      } catch (_) {
      }
    }
  })();
  return new Response(ts.readable, { status: 200, headers: TK3_JSON_HEADERS });
}

var SB_SRGET_TTL_MS = 18e5;
var SB_SRGET_HISTORY_TTL_MS = 3e5;
var SB_SRGET_KEY_PREFIX = "srget/v1/";
var SB_SRGET_PREFIXES = ["stats_team_lastx/", "stats_team_versus/", "stats_season_fixtures2/", "unique_tournament_seasons/"];
function sbSrGetCacheKey(targetUrl) {
  try {
    const u = new URL(String(targetUrl || ""));
    if (u.hostname !== "stats.fn.sportradar.com") return null;
    const m = u.pathname.match(/gismo\/(.+)$/);
    if (!m) return null;
    const p = m[1];
    for (let i = 0; i < SB_SRGET_PREFIXES.length; i++) {
      if (p.indexOf(SB_SRGET_PREFIXES[i]) === 0) {
        const _hist = SB_SRGET_PREFIXES[i] === "stats_team_lastx/" || SB_SRGET_PREFIXES[i] === "stats_team_versus/";
        const usual = u.pathname === "/sportradar/en/Etc:UTC/gismo/" + p && !u.search;
        return { key: SB_SRGET_KEY_PREFIX + (usual ? "" : "q" + u.pathname.slice(0, -p.length)) + p + u.search, ttl: SB_SRGET_PREFIXES[i] === "stats_season_fixtures2/" ? 6e4 : _hist ? SB_SRGET_HISTORY_TTL_MS : SB_SRGET_TTL_MS };
      }
    }
    return null;
  } catch (_e) { return null; }
}

function getAllowedProxyConfig(targetUrl) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:")
    return null;
  const host = parsed.hostname.toLowerCase();
  if (host === "sofascore.com" || host.endsWith(".sofascore.com")) return null;
  if (host === "stats.fn.sportradar.com") return { sportradar: true };
  return null;
}

/* Design: Special-teams stats come free from Sportradar for every league it covers. */
var IH_ADV_PREFIX = "ihadv/v1/";
var IH_ADV_NONE_RETRY_MS = 12 * 3600 * 1000;
/* LOCKED INPUT ihAdvNum: owner order, do not change. */
function ihAdvNum(v) { const n = typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isFinite(n) && n >= 0 ? n : null; } /* nothing written is not zero */
/* END LOCKED INPUT */
/* LOCKED INPUT ihAdvSlim: owner order, do not change. */
function ihAdvSlim(doc) {
  const d = doc && doc.doc && doc.doc[0] && doc.doc[0].data, v = d && d.values;
  if (!v) return null;
  const side = (k) => { const x = v[k] && v[k].value; return x && typeof x === "object" ? x : null; };
  const ppg = side("1072"), pp = side("1075"), pen = side("1070"), pim = side("suspensionminutes"), pos = side("110"), shg = side("1073");
  if (!ppg || !pp) return null;
  const one = (w) => ({ ppg: ihAdvNum(ppg[w]), pp: ihAdvNum(pp[w]), pen: pen ? ihAdvNum(pen[w]) : null, pim: pim ? ihAdvNum(pim[w]) : null, pos: pos ? ihAdvNum(pos[w]) : null, shg: shg ? ihAdvNum(shg[w]) : null });
  const h = one("home"), a = one("away");
  if (h.ppg == null || h.pp == null || a.ppg == null || a.pp == null) return null;
  return { h: h, a: a };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihAdvRetireTick: owner order, do not change. */
async function ihAdvRetireTick(env) {
  const bucket = env && env.BRAIN_BUCKET;
  if (!bucket) return { ok: false };
  let cursor = null;
  try { const c = await bucket.get(IH_ADV_PREFIX + "_cursor"); if (c) cursor = (await c.text()) || null; } catch (_c) {}
  const page = await bucket.list(cursor ? { prefix: IH_ADV_PREFIX, cursor: cursor, limit: 1000 } : { prefix: IH_ADV_PREFIX, limit: 1000 });
  const cut = Date.now() - 120 * 86400000;
  const old = (page.objects || []).filter((o) => o.key !== IH_ADV_PREFIX + "_cursor" && o.uploaded && new Date(o.uploaded).getTime() < cut).map((o) => o.key);
  for (let i = 0; i < old.length; i += 100) await Promise.all(old.slice(i, i + 100).map((k) => bucket.delete(k).catch(() => null)));
  if (page.truncated && page.cursor) await bucket.put(IH_ADV_PREFIX + "_cursor", page.cursor); else await bucket.delete(IH_ADV_PREFIX + "_cursor").catch(() => null);
  return { ok: true, deleted: old.length };
}
/* END LOCKED INPUT */
/* Design: The numbers of the coming games (tools/ratings-job.mjs writes them every day). The stored file goes out as it is, so it costs no computing time. */
async function ihRatingsRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  /* ?brain=1: how far the private brain is with its own test, totals only */
  if (url.searchParams.get("brain") === "1") { const b = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("brain/v1/hockey/status.json") : null; return b ? new Response(b.body, { headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=300" } }) : jsonResponse({ ok: false, error: "no_status_yet" }, 404); }
  /* ?players=1: what the missing players of the coming games are worth, made every hour (tools/players-job.mjs) */
  if (url.searchParams.get("players") === "1") { const p = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("ih-seasons/v1/players-play.json.gz") : null; return p ? new Response(p.body.pipeThrough(new DecompressionStream("gzip")), { headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=600" } }) : jsonResponse({ ok: false, error: "no_absences_yet" }, 404); }
  const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("ih-seasons/v1/next.json.gz") : null;
  if (!o) return jsonResponse({ ok: false, error: "no_ratings_yet" }, 404);
  const plain = url.searchParams.get("plain") === "1";
  return new Response(plain ? o.body.pipeThrough(new DecompressionStream("gzip")) : o.body, { headers: { ...CORS_HEADERS, "Content-Type": plain ? "application/json" : "application/gzip", "Cache-Control": "private, max-age=10800" } });
}
/* LOCKED INPUT ihAdvRoute: owner order, do not change. */
async function ihAdvRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  const ids = String(url.searchParams.get("ids") || "").split(",").map((x) => x.trim()).filter((x) => /^\d{1,12}$/.test(x));
  const uniq = Array.from(new Set(ids)).slice(0, 20);
  if (!uniq.length) return jsonResponse({ ok: false, error: "no_ids" }, 400);
  const bucket = env && env.BRAIN_BUCKET, now = Date.now(), out = {};
  let fetched = 0, cached = 0;
  await Promise.all(uniq.map(async (id) => {
    if (bucket) {
      try {
        const o = await bucket.get(IH_ADV_PREFIX + id + ".json");
        if (o) {
          const j = JSON.parse(await o.text());
          if (j && j.s) { out[id] = j.s; cached++; return; }
          if (j && now - (Number(j.at) || 0) < IH_ADV_NONE_RETRY_MS) { out[id] = null; cached++; return; }
        }
      } catch (_e) {}
    }
    let slim = null;
    try {
      const r = await fetch(SB_SR_GISMO_BASE + "match_detailsextended/" + id, { signal: AbortSignal.timeout(9000), headers: { Accept: "application/json, text/plain, */*" } });
      fetched++;
      if (r.status !== 200) { out[id] = null; return; }
      slim = ihAdvSlim(await r.json());
    } catch (_f) { out[id] = null; return; }
    out[id] = slim;
    if (bucket) { try { await bucket.put(IH_ADV_PREFIX + id + ".json", JSON.stringify({ v: 1, at: now, s: slim })); } catch (_p) {} }
  }));
  return jsonResponse({ ok: true, v: 1, stats: out, cached: cached, fetched: fetched }, 200, TRACKER_NO_STORE_HEADERS);
}
/* END LOCKED INPUT */

var LEARN_V1_PREFIX = "learn/";
var LEARN_BATCH_ID_RE = /^[A-Za-z0-9][A-Za-z0-9|_.:-]{0,127}$/;
var LEARN_POST_MAX_BYTES = 1536 * 1024;
function learnJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}

var LEARN_POST_MAX_ROWS = 200;
var LEARN_LIST_MAX = 5000;
var LEARN_IDS_MAX = 40;
var LEARN_RETIRE_MS = 120 * 86400000;
function learnParseJsonCap(text, maxBytes) {
  if (!text || bytesOf(text) > maxBytes) return null;
  try { return JSON.parse(text); } catch (_) { return null; }
}
async function learnTombsLoad(env, userKey) {
  /* Design: a read that fails is an error, never an empty list, or deleted records would come back. */
  const o = await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/tombstones.json"); if (!o) return new Set();
  let j = null; const text = await o.text(); try { j = JSON.parse(text); } catch (_e) {}
  if (!Array.isArray(j)) throw new Error("tombstones_unreadable");
  const set = new Set(j.map(String)); set.etag = o.etag;
  return set;
}
async function learnTombsAdd(env, userKey, ids) {
  for (let i = 0; i < 6; i++) {
    const set = await learnTombsLoad(env, userKey), before = set.size; ids.forEach((id) => set.add(id));
    if (await env.BRAIN_BUCKET.put(LEARN_V1_PREFIX + userKey + "/tombstones.json", JSON.stringify(Array.from(set)), { onlyIf: set.etag ? { etagMatches: set.etag } : { etagDoesNotMatch: "*" } }) !== null) return { added: set.size - before, size: set.size };
  }
  throw new Error("tombstones_busy");
}
/* the limits are bytes, and a letter can be more than one */
/* a slip is read once and never further than its limit, before anything is looked up for it */
async function readSlip(request, max) {
  const parts = []; let n = 0; const rd = request.body && request.body.getReader ? request.body.getReader() : null; if (!rd) { const t = await request.text(); return bytesOf(t) > max ? null : t; }
  for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > max) { try { await rd.cancel(); } catch (_e) {} return null; } parts.push(c.value); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return new TextDecoder().decode(all);
}
function bytesOf(t) { return new TextEncoder().encode(String(t)).length; }
async function learnListBatchIds(env, userKey, cap) {
  const prefix = LEARN_V1_PREFIX + userKey + "/b/", ids = [], up = {}, old = [], now = Date.now();
  Object.defineProperty(ids, "up", { value: up, enumerable: false });
  Object.defineProperty(ids, "old", { value: old, enumerable: false });
  let cursor;
  for (let page = 0; page < 10; page++) {
    const cur = await env.BRAIN_BUCKET.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    for (const o of (cur && cur.objects) || []) {
      const k = String(o.key || ""), id = k.slice(prefix.length);
      if (!k.startsWith(prefix) || !id || !LEARN_BATCH_ID_RE.test(id)) continue;
      const t = o.uploaded && o.uploaded.getTime ? o.uploaded.getTime() : 0;
      if (t > 0 && now - t > LEARN_RETIRE_MS) { old.push(k); continue; }
      if (ids.length >= cap && !(id in up)) { ids.truncated = true; break; }
      if (id in up) { up[id] = Math.max(up[id], t); continue; }
      ids.push(id); up[id] = t;
    }
    if (!cur || !cur.truncated || ids.length >= cap || page === 9) { if (cur && cur.truncated) ids.truncated = true; break; }
    cursor = cur.cursor;
  }
  return ids;
}
async function learnFetchRows(env, userKey, ids, cap) {
  const prefix = LEARN_V1_PREFIX + userKey + "/b/", rows = [];
  for (let i = 0; i < ids.length && rows.length < cap; i += 40) {
    const objs = await Promise.all(ids.slice(i, i + 40).map((id) => env.BRAIN_BUCKET.get(prefix + id)));
    for (let k = 0; k < objs.length; k++) {
      const o = objs[k];
      if (!o) continue;
      const row = learnParseJsonCap(await o.text(), LEARN_POST_MAX_BYTES);
      if (row && typeof row === "object" && String(row.id) === String(ids[i + k]) && LEARN_BATCH_ID_RE.test(String(row.id))) rows.push(row);
      if (rows.length >= cap) break;
    }
  }
  return rows;
}
var BB_EVIDENCE_BASE_MAX_BYTES = 90 * 1024 * 1024;
async function ihEvidenceBaseRoute(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const key = BB_EVIDENCE_PREFIX + userKey + "/base.json.gz";
  if (request.method === "GET") {
    const obj = await env.BRAIN_BUCKET.get(key);
    if (!obj) return learnJson({ ok: true, v: 1, base: null }, 404);
    return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "X-Base-Saved": String(obj.uploaded && obj.uploaded.getTime ? obj.uploaded.getTime() : ""), ...TRACKER_NO_STORE_HEADERS } });
  }
  if (request.method === "PUT" || request.method === "POST") {
    const frozen = await bbMaintGate(env, "evidence_base"); if (frozen) return frozen;
    const len = Number(request.headers.get("Content-Length") || 0);
    if (!(len > 20)) return learnJson({ ok: false, v: 1, error: "length_required" }, 411);
    if (len > BB_EVIDENCE_BASE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_BASE_MAX_BYTES }, 413);
    const stream = request.body; if (!stream) return learnJson({ ok: false, v: 1, error: "no_body" }, 400);
    const fixed = new FixedLengthStream(len); request.body.pipeTo(fixed.writable).catch(function () {});
    await env.BRAIN_BUCKET.put(key, fixed.readable, { httpMetadata: { contentType: "application/gzip" } });
    return learnJson({ ok: true, v: 1, stored: true, bytes: len });
  }
  return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
}
/* our market -> its number at the bookmaker and, for the first period, the period; of a team market the home team's stands first */
var IH_SHADOW_IDS = { ft: ["18"], p1: ["446", 1], handicap: ["410"], team_a: ["19", "20"], team_b: ["20", "19"] };
function ihShadowAsks(row) {
  const home = row.roleA === "home" ? true : row.roleA === "away" ? false : null;
  return (Array.isArray(row.markets) ? row.markets : []).filter(function (m) { return m && typeof m === "object" && !(Number(m.paid) > 1) && Object.prototype.hasOwnProperty.call(IH_SHADOW_IDS, m.marketKey) && /^(OVER|UNDER|TEAM_A|TEAM_B)$/.test(String(m.side || "")); }).map(function (m) {
    const k = m.marketKey, id = IH_SHADOW_IDS[k], team = k === "team_a" || k === "team_b", sided = team || k === "handicap", n = m.line === null || m.line === undefined || m.line === "" ? NaN : Number(m.line), first = m.side === "OVER" ? 0 : m.side === "UNDER" ? 1 : (m.side === "TEAM_A") === home ? 0 : 1;
    return { id: row.eventId, at: Number(row.capturedAtMs), market: sided && home === null ? "" : team ? id[home ? 0 : 1] : id[0], part: k === "p1" ? 1 : undefined, line: k === "handicap" && home === false ? 0 - n : n, side: first, home: row.homeTeam, away: row.awayTeam, put: function (v) { m.shadowPrice = v; } };
  });
}
/* a prediction without a price of its own gets the price of another bookmaker at the same line, for the shadow measurement only (worker/books.js) */
async function ihLearnShadow(env, prefix, rows) {
  try {
    const now = Date.now(), fresh = [], old = [];
    rows.forEach(function (r) { if (!r || typeof r !== "object" || !Array.isArray(r.markets)) return; r.markets.forEach(function (m) { if (m && typeof m === "object") delete m.shadowPrice; }); (now - Number(r.capturedAtMs) < 10 * 60e3 ? fresh : old).push(r); });
    await shadowPrices(env.BRAIN_BUCKET, fresh.flatMap(ihShadowAsks), now);
    /* a record that comes again, with its results: what was noted at the first look stays */
    for (let i = 0; i < old.length; i += 40) await Promise.all(old.slice(i, i + 40).map(async function (r) {
      const o = LEARN_BATCH_ID_RE.test(String(r.id || "")) ? await env.BRAIN_BUCKET.get(prefix + r.id) : null, was = o ? learnParseJsonCap(await o.text(), LEARN_POST_MAX_BYTES) : null, by = {};
      ((was && was.markets) || []).forEach(function (m) { if (m && m.id && m.shadowPrice) by[m.id] = m.shadowPrice; }); r.markets.forEach(function (m) { if (m && by[m.id]) m.shadowPrice = by[m.id]; });
    }));
  } catch (_e) { /* saving the record comes first */ }
}
async function ihLearnRoute(request, env, url, ctx) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const sub = url.pathname.slice("/learn-sync/v1/".length);
  const prefix = LEARN_V1_PREFIX + userKey + "/b/";
  if (request.method === "GET" && sub === "batches") {
    if (url.searchParams.get("list")) {
      const ids = await learnListBatchIds(env, userKey, LEARN_LIST_MAX);
      const tombs = await learnTombsLoad(env, userKey);
      const kept = ids.filter((id) => !tombs.has(id)), up = {};
      kept.forEach((id) => { if (ids.up[id]) up[id] = ids.up[id]; });
      if (ids.old.length) { const gone = ids.old.slice(0, 200); const p = Promise.all(gone.map((k) => env.BRAIN_BUCKET.delete(k).catch(() => null))); try { ctx && ctx.waitUntil ? ctx.waitUntil(p) : await p; } catch (_w) {} }
      return learnJson({ ok: true, v: 1, ids: kept, up: up, truncated: !!ids.truncated, tombs: Array.from(tombs), retiredNow: Math.min(200, ids.old.length) });
    }
    const ids = tk3IdList(url.searchParams.get("ids"), LEARN_BATCH_ID_RE, LEARN_IDS_MAX);
    if (!ids) return learnJson({ ok: false, v: 1, error: "bad_ids" }, 400);
    const gone = await learnTombsLoad(env, userKey); /* a deleted record is in no answer, whether its file is gone or not */
    return learnJson({ ok: true, v: 1, rows: await learnFetchRows(env, userKey, ids.filter((id) => !gone.has(id)), LEARN_IDS_MAX) });
  }
  if (request.method !== "POST") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
  const frozen = await bbMaintGate(env, "learner_sync"); if (frozen) return frozen;
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > LEARN_POST_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: LEARN_POST_MAX_BYTES }, 413);
  const text = await request.text();
  if (bytesOf(text) > LEARN_POST_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: LEARN_POST_MAX_BYTES }, 413);
  const body = learnParseJsonCap(text, LEARN_POST_MAX_BYTES);
  if (!body || typeof body !== "object") return learnJson({ ok: false, v: 1, error: "bad_json" }, 400);
  if (sub === "delete") {
    const asked = [...new Set(Array.isArray(body.ids) ? body.ids.map(String) : [])], ids = asked.filter((id) => LEARN_BATCH_ID_RE.test(id));
    if (asked.length > 200) return learnJson({ ok: false, v: 1, error: "too_many_ids", maxIds: 200 }, 400);
    if (!ids.length) return learnJson({ ok: false, v: 1, error: "no_ids" }, 400);
    const noted = await learnTombsAdd(env, userKey, ids);
    const failed = []; await Promise.all(ids.map((id) => env.BRAIN_BUCKET.delete(prefix + id).catch(() => { failed.push(id); })));
    if (failed.length) return learnJson({ ok: false, v: 1, error: "delete_failed", failed, tombstones: noted.size }, 502);
    return learnJson({ ok: true, v: 1, deleted: noted.added, failed: 0, bad: asked.length - ids.length, tombstones: noted.size });
  }
  if (sub === "batches") {
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length) return learnJson({ ok: false, v: 1, error: "no_rows" }, 400);
    if (rows.length > LEARN_POST_MAX_ROWS) return learnJson({ ok: false, v: 1, error: "too_many_rows", maxRows: LEARN_POST_MAX_ROWS }, 400);
    const tombs = await learnTombsLoad(env, userKey), now = Date.now();
    let stored = 0, skipped = 0;
    await ihLearnShadow(env, prefix, rows);
    const outs = [];
    for (const row of rows) {
      const id = row && typeof row === "object" ? String(row.id || "") : "";
      if (!id || !LEARN_BATCH_ID_RE.test(id) || tombs.has(id)) { skipped++; continue; }
      const t = Number(row.eventDateMs || row.capturedAtMs || 0);
      if (t > 0 && now - t > LEARN_RETIRE_MS) { skipped++; continue; }
      let s; try { s = JSON.stringify(row); } catch (_) { skipped++; continue; }
      if (!s || s.length > LEARN_POST_MAX_BYTES) { skipped++; continue; }
      outs.push([prefix + id, s]);
    }
    for (let i = 0; i < outs.length; i += 40) {
      await Promise.all(outs.slice(i, i + 40).map(([k, v]) => env.BRAIN_BUCKET.put(k, v)));
      stored += Math.min(40, outs.length - i);
    }
    return learnJson({ ok: true, v: 1, stored, skipped });
  }
  return learnJson({ ok: false, v: 1, error: "unknown_endpoint" }, 404);
}

var BB_EVIDENCE_PREFIX = "evidence/v1/";
var BB_EVIDENCE_MAX_BYTES = 4 * 1024 * 1024;
async function bbEvidenceRoute(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const _mEv = await bbMaintRead(env);
  if (_mEv.state !== "disabled") return learnJson(Object.assign({ v: 1 }, bbMaintBlockedPayload("evidence", _mEv.state)), 503);
  const base = BB_EVIDENCE_PREFIX + userKey + "/";
  if (url.pathname === "/evidence/v1/promotions") {
    if (request.method !== "GET") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
    const pobj = await env.BRAIN_BUCKET.get(base + "promotions.json");
    if (!pobj) return learnJson({ ok: true, v: 1, promotions: null });
    const ptext = await pobj.text();
    if (!tk3Whole(ptext, false)) return learnJson({ ok: false, v: 1, error: "evidence_unreadable", retryable: true }, 503);
    return new Response('{"ok":true,"v":1,"promotions":' + ptext + "}", {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS }
    });
  }
  if (request.method === "GET") {
    const obj = await env.BRAIN_BUCKET.get(base + "latest.json");
    if (!obj) return learnJson({ ok: true, v: 1, report: null });
    const text = await obj.text();
    if (!tk3Whole(text, false)) return learnJson({ ok: false, v: 1, error: "evidence_unreadable", retryable: true }, 503);
    return new Response('{"ok":true,"v":1,"report":' + text + "}", {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS }
    });
  }
  if (request.method === "POST" || request.method === "PUT") {
    const len = Number(request.headers.get("Content-Length") || 0);
    if (len > BB_EVIDENCE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_MAX_BYTES }, 413);
    const text = await request.text();
    if (bytesOf(text) > BB_EVIDENCE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_MAX_BYTES }, 413);
    let report = null;
    try { report = JSON.parse(text); } catch (_e) { report = null; }
    if (!report || typeof report !== "object" || !/^bb-evidence-v\d/.test(String(report.engine || "")) || !(Number(report.generatedAtMs) > 0) || !report.coverage)
      return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    if (Number(report.generatedAtMs) > Date.now() + 36e5) return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    if (Number(report.generatedAtMs) > Date.now() + 36e5) return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    let histKey = base + "history/" + Math.floor(Number(report.generatedAtMs)) + ".json";
    const prior = await env.BRAIN_BUCKET.head(histKey);
    if (!prior) await env.BRAIN_BUCKET.put(histKey, text, { httpMetadata: { contentType: "application/json" } });
    else {
      const old = await env.BRAIN_BUCKET.get(histKey);
      if ((old ? await old.text() : null) !== text) {
        const stem = histKey.slice(0, -5) + "-" + Date.now();
        for (let n = 0; ; n++) { histKey = stem + (n ? "-" + n : "") + ".json"; if (!(await env.BRAIN_BUCKET.head(histKey))) break; }
        await env.BRAIN_BUCKET.put(histKey, text, { httpMetadata: { contentType: "application/json" } });
      }
    }
    const now = await env.BRAIN_BUCKET.get(base + "latest.json");
    let newest = 0; if (now) { try { newest = Number(JSON.parse(await now.text()).generatedAtMs) || 0; } catch (_l) { newest = 0; } }
    if (newest > Date.now() + 36e5) newest = 0; /* a report from the future (a clock that ran ahead) stops nothing */
    const late = Number(report.generatedAtMs) < newest; /* a report that comes in late goes to the past ones, it does not replace a newer one */
    if (!late) await env.BRAIN_BUCKET.put(base + "latest.json", text, { httpMetadata: { contentType: "application/json" } });
    let promotionsStored = false;
    if (!late && report.promotions && typeof report.promotions === "object" && report.promotions.v === 1 && report.promotions.entries && typeof report.promotions.entries === "object") {
      await env.BRAIN_BUCKET.put(base + "promotions.json", JSON.stringify(report.promotions), { httpMetadata: { contentType: "application/json" } });
      promotionsStored = true;
    }
    return learnJson({ ok: true, v: 1, stored: true, bytes: text.length, historyKey: histKey.slice(base.length), historyExisted: !!prior, promotionsStored: promotionsStored });
  }
  return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
}






var BB_MAINT_KEY = "maintenance/v1/flag.json";
var BB_MAINT_SCHEMA = "bb-maintenance-v1";
var BB_INV_SAFETY_CAP = 1000000;
function bbMaintTimingSafeEq(a, b) {
  const ab = String(a == null ? "" : a), bb = String(b == null ? "" : b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab.charCodeAt(i) ^ bb.charCodeAt(i);
  return diff === 0;
}
function bbAdminTokenOk(provided, expected) {
  return bbMaintTimingSafeEq(provided, expected);
}
function bbAdminAuth(request, env) {
  const expected = env && env.BB_ADMIN_TOKEN ? String(env.BB_ADMIN_TOKEN).trim() : "";
  if (!expected) return { ok: false, reason: "admin_token_not_configured" };
  let provided = request && request.headers ? request.headers.get("X-Admin-Token") : null;
  if (!provided) {
    const auth = request.headers.get("Authorization") || "";
    provided = /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, "").trim() : null;
  }
  if (!provided) return { ok: false, reason: "admin_token_missing" };
  return bbAdminTokenOk(provided, expected) ? { ok: true } : { ok: false, reason: "admin_token_invalid" };
}
function bbMaintParseFlagText(text) {
  if (text == null) return { state: "unavailable", reason: "flag_missing" };
  let j = null;
  try { j = JSON.parse(text); } catch (_e) { return { state: "unavailable", reason: "flag_malformed" }; }
  if (!j || typeof j !== "object" || Array.isArray(j)) return { state: "unavailable", reason: "flag_malformed" };
  if (j.schema !== BB_MAINT_SCHEMA) return { state: "unavailable", reason: "flag_schema_unknown", foundSchema: j.schema == null ? null : String(j.schema).slice(0, 60), on: !!j.enabled };
  if (typeof j.enabled !== "boolean") return { state: "unavailable", reason: "flag_enabled_invalid" };
  return j.enabled ? { state: "frozen", flag: j } : { state: "disabled", flag: j };
}
async function bbMaintRead(env, look) {
  if (!env || !env.BRAIN_BUCKET) return { state: "unavailable", reason: "no_bucket" };
  let text = null, etag = null;
  try {
    const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY);
    text = o ? await o.text() : null; etag = o && o.etag;
  } catch (e) {
    return { state: "unavailable", reason: "flag_read_failed", error: String(e && e.message || e) };
  }
  if (text == null && look) return { state: "unavailable", reason: "flag_missing" };
  if (text == null) {
    const seed = { schema: BB_MAINT_SCHEMA, enabled: false, reason: "bootstrap: fresh bucket seeded with the default disabled flag so writers are never permanently blocked (an owner freeze is always an existing written object, so absence can never mask one)", at: Date.now(), by: "bootstrap" };
    try {
      if (await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(seed), { onlyIf: { etagDoesNotMatch: "*" } }) === null) {
        const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY); return o ? bbMaintParseFlagText(await o.text()) : { state: "unavailable", reason: "flag_missing" };
      }
    } catch (_eSeed) {
      return { state: "unavailable", reason: "flag_missing_seed_failed" };
    }
    return { state: "disabled", flag: seed, bootstrapped: true };
  }
  const parsed = bbMaintParseFlagText(text);
  if (!look && parsed.state === "unavailable" && parsed.reason === "flag_schema_unknown" && !parsed.on) {
    const healed = { schema: BB_MAINT_SCHEMA, enabled: false, reason: "self-heal: unrecognised flag schema replaced with the default disabled flag (original backed up)", at: Date.now(), by: "self-heal" };
    try {
      await env.BRAIN_BUCKET.put("maintenance/v1/flag.unrecognised-" + Date.now() + ".json", text);
      if (await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(healed), etag ? { onlyIf: { etagMatches: etag } } : undefined) === null) {
        const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY); return o ? bbMaintParseFlagText(await o.text()) : { state: "unavailable", reason: "flag_missing" };
      }
    } catch (_eHeal) {
      return { state: "unavailable", reason: "flag_schema_unknown_heal_failed", foundSchema: parsed.foundSchema || null };
    }
    return { state: "disabled", flag: healed, healed: true, healedFrom: parsed.foundSchema || null };
  }
  return parsed;
}
function bbMaintBlockedPayload(scope, state, reason) {
  const code = state === "frozen" ? "maintenance_freeze" : "maintenance_state_unavailable";
  const base = code === "maintenance_freeze" ? "Data writers and cloud restore are frozen by the owner (Phase C1)." : "Maintenance state could not be verified; writers stay blocked (fail closed).";
  const detail = reason ? base + " [" + String(reason).slice(0, 80) + "]" : base;
  return { ok: false, error: code, detail: detail, scope: String(scope || "sync"), at: Date.now() };
}
function bbMaintBlockedResponse(scope, state, reason) {
  return jsonResponse(Object.assign({ v: 2 }, bbMaintBlockedPayload(scope, state, reason)), 503, TRACKER_NO_STORE_HEADERS);
}
async function bbMaintGate(env, scope) {
  const m = await bbMaintRead(env);
  if (m.state === "disabled") return null;
  return bbMaintBlockedResponse(scope, m.state, m.reason);
}
async function bbMaintNoteFrozenTick(kind, state) {
  return { kind: kind, state: state, at: Date.now() };
}
async function bbMaintRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET, POST" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  if (request.method === "GET") {
    const m = await bbMaintRead(env, true);
    return jsonResponse({ ok: true, maintenance: { state: m.state, reason: m.flag && m.flag.reason || null, at: m.flag && m.flag.at || null, schema: m.flag && m.flag.schema || null }, unverifiable: m.state === "unavailable" ? { reason: m.reason, foundSchema: m.foundSchema || null } : null, flagKey: BB_MAINT_KEY }, 200);
  }
  if (request.method !== "POST")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  let body = null;
  try { body = await request.json(); } catch (_e) { body = null; }
  if (!body || typeof body !== "object" || typeof body.enabled !== "boolean")
    return jsonResponse({ ok: false, error: "bad_request", detail: "POST { enabled: true|false, reason } with the X-Admin-Token header" }, 400);
  const flag = { schema: BB_MAINT_SCHEMA, enabled: body.enabled, reason: String(body.reason || (body.enabled ? "Phase C1 owner-authorized writer freeze" : "Owner-authenticated resume")), at: Date.now(), by: "owner-authenticated" };
  try {
    await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(flag));
  } catch (e) {
    return jsonResponse({ ok: false, error: "flag_write_failed", detail: String(e && e.message || e) }, 500);
  }
  return jsonResponse({ ok: true, maintenance: { state: body.enabled ? "frozen" : "disabled", reason: flag.reason, at: flag.at, schema: flag.schema } }, 200);
}
function bbInventoryNamespaceOf(key) {
  const k = String(key || "");
  const first = k.indexOf("/");
  if (first === -1) return "(root)";
  const top = k.slice(0, first + 1);
  if (top === "kv/") {
    const rest = k.slice(first + 1);
    if (rest.startsWith("tk3:")) return "kv/tk3:{user}";
    if (rest.startsWith("tracker_state_v2:")) return "kv/tracker_state_v2:{user}";
    const slash = rest.indexOf("/");
    return "kv/" + (slash === -1 ? rest : rest.slice(0, slash));
  }
  if (top === "hist/" || top === "learn/") {
    const rest = k.slice(first + 1);
    const uEnd = rest.indexOf("/");
    if (uEnd === -1) return top + "{user}";
    return top + "{user}/" + rest.slice(uEnd + 1).split("/")[0];
  }
  if (top === "evidence/") {
    const rest = k.slice(first + 1), uEnd = rest.indexOf("/");
    return uEnd === -1 ? "evidence/{user}" : "evidence/{user}/" + rest.slice(uEnd + 1).split("/")[0];
  }
  if (top === "maintenance/") return "maintenance/";
  const rest = k.slice(first + 1);
  const second = rest.indexOf("/");
  return top + (second === -1 ? "(objects)" : rest.slice(0, second) + "/");
}
function bbRedactKeyForViewer(key, viewerUser) {
  const k = String(key || "");
  const tk3 = k.match(/^kv\/tk3:([^:]+):(.*)$/);
  if (tk3) return tk3[1] === viewerUser ? k : "kv/tk3:<other-user>:<redacted>";
  const tsv2 = k.match(/^kv\/tracker_state_v2:(.+)$/);
  if (tsv2) return tsv2[1] === viewerUser ? k : "kv/tracker_state_v2:<other-user>";
  const lu = k.match(/^(?:hist|learn|evidence)\/([^/]+)\/(.*)$/);
  if (lu) return lu[1] === viewerUser ? k : k.slice(0, k.indexOf("/") + 1) + "<other-user>/" + lu[2];
  return k;
}
function bbInventoryClassify(ns) {
  const userScoped = ns.startsWith("hist/") || ns.startsWith("learn/") || ns.startsWith("evidence/") || ns.startsWith("kv/tk3:") || ns.startsWith("kv/tracker_state_v2:");
  const operational = ns === "maintenance/";
  return {
    scope: userScoped ? "user-scoped" : operational ? "operational" : "shared-or-provider",
    dataCategory: ns.startsWith("evidence/") ? "evidence reports" : ns.startsWith("learn/") ? "learning batches/twins/settlement acks" : ns.startsWith("hist/") ? "historical ledger, repair, samples, pick backups" : ns.startsWith("kv/tk3:") ? "tracker cloud-sync state" : ns.startsWith("kv/tracker_state_v2:") ? "tracker state (legacy pointer)" : ns.startsWith("sporty/") || ns.startsWith("srget/") ? "provider response cache (shared)" : operational ? "maintenance flag" : "unclassified",
    deletableSafely: userScoped ? "candidate (pending director authorization)" : operational ? "keep (operational)" : "DO NOT DELETE (shared/unverified)"
  };
}
function bbInventorySummarize(keys) {
  const groups = new Map;
  for (const k of keys) {
    const ns = bbInventoryNamespaceOf(k);
    const g = groups.get(ns) || Object.assign({ namespace: ns, objects: 0 }, bbInventoryClassify(ns));
    g.objects++;
    groups.set(ns, g);
  }
  return Array.from(groups.values()).sort((a, b) => a.namespace.localeCompare(b.namespace));
}
async function bbInventoryListAll(bucket, prefix, cap) {
  const keys = [];
  let cursor = undefined, pages = 0, truncated = false;
  do {
    const l = await bucket.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    pages++;
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
    if (cap && keys.length >= cap) { truncated = !!cursor || keys.length > cap; keys.length = cap; break; }
  } while (cursor);
  return { keys: keys, pages: pages, truncated: truncated, cap: cap || null };
}
async function bbInventoryRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (request.method !== "GET")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(url.searchParams.get("user")) || sanitizeTrackerUser(request.headers.get("X-Engine-User")) || "";
  const out = { ok: true, readOnly: true, at: Date.now(), maintenance: await bbMaintRead(env, true), bucket: "thebetceo-icehockey", namespaces: [], ownership: {}, userDetail: null, durableObject: null, versioning: null, limitations: [] };
  try {
    const all = await bbInventoryListAll(env.BRAIN_BUCKET, "", BB_INV_SAFETY_CAP);
    out.totalObjects = all.keys.length;
    out.pagination = { pages: all.pages, truncated: all.truncated, cap: all.cap, complete: !all.truncated };
    out.namespaces = bbInventorySummarize(all.keys);
    if (userKey) {
      const detail = {};
      for (const p of ["hist/" + userKey + "/", "learn/" + userKey + "/b/", "learn/" + userKey + "/r/", "learn/" + userKey + "/settle/", "kv/tk3:" + userKey + ":", "kv/tracker_state_v2:" + userKey]) {
        const r = await bbInventoryListAll(env.BRAIN_BUCKET, p, BB_INV_SAFETY_CAP); if (bbIsLegacyTracker(p)) r.keys = r.keys.filter((k) => k === p);
        detail[p] = { count: r.keys.length, pages: r.pages, truncated: r.truncated, complete: !r.truncated };
      }
      out.userDetail = { user: userKey, counts: detail };
      const kvAll = await bbInventoryListAll(env.BRAIN_BUCKET, "kv/", BB_INV_SAFETY_CAP);
      const mine = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) === k);
      const other = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.kvKeys = { mine: mine, otherUsers: { count: other.length, note: "other tenants' key identities redacted; outside this owner's deletion scope" }, pagination: { pages: kvAll.pages, truncated: kvAll.truncated, complete: !kvAll.truncated } };
      
      const otherUserKeys = all.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.otherTenantKeySummary = { count: otherUserKeys.length, namespaces: bbInventorySummarize(otherUserKeys.map(k => bbRedactKeyForViewer(k, userKey))) };
      
    }
    out.versioning = { bucketVersioning: "Cloudflare R2 has no S3-style object versioning; objects are single-version", lifecycleRules: "NOT VERIFIED FROM WORKER — actual bucket lifecycle rules must be read via the authenticated Cloudflare API/dashboard (see Phase C2 investigation report)" };
    try {
      out.durableObject = await sbGateCall(env, { op: "storageInventory", viewerUser: userKey });
    } catch (e) {
      out.durableObject = { ok: false, error: String(e && e.message || e) };
      out.limitations.push("durable_object_inventory_failed");
    }
    out.limitations.push("browser localStorage/sessionStorage/IndexedDB/service-worker caches are on-device only and cannot be counted from the Worker");
    out.limitations.push("the separate bb-engine Worker deployment is outside this repository; see the writer map for its status");
  } catch (e) {
    return jsonResponse({ ok: false, error: "inventory_failed", detail: String(e && e.message || e), pagination: out.pagination || null, note: "an enumeration error is never reported as a complete inventory" }, 500);
  }
  return jsonResponse(out, 200);
}

var BB_PURGE_CONFIRM = "purge-everything-step4";
/* the saved state of the old tracker is one file; the name of another user can begin the same way */
function bbLegacyTrackerKey(userKey) { return "kv/tracker_state_v2:" + userKey; }
function bbIsLegacyTracker(prefix) { return prefix.startsWith("kv/tracker_state_v2:"); }
function bbPurgePrefixes(userKey) {
  return ["hist/" + userKey + "/", "learn/" + userKey + "/", "evidence/" + userKey + "/", "kv/tk3:" + userKey + ":", bbLegacyTrackerKey(userKey)];
}
async function bbPurgeListAll(bucket, prefix) {
  const keys = [];
  let cursor = undefined;
  do {
    const l = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
  } while (cursor);
  return bbIsLegacyTracker(prefix) ? keys.filter((k) => k === prefix) : keys;
}
var BB_LOCK_TTL_MS = 12 * 3600000;
var BB_LOCK_FREE_TRIES = 4;
async function bbLockSha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
async function bbLockHmacHex(keyText, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(keyText)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(msg)));
  return Array.from(new Uint8Array(sig)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
function bbLockSameHex(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length || !a.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
var IH_LOCK_SECRET_KEY = "lock/v1/secret";
var ihLockSecretMemo = new WeakMap();
async function ihLockSecret(env) {
  if (env && typeof env.LOCK_SECRET === "string" && env.LOCK_SECRET.length >= 32) return env.LOCK_SECRET;
  if (!env || !env.BRAIN_BUCKET) return null;
  if (ihLockSecretMemo.has(env.BRAIN_BUCKET)) return ihLockSecretMemo.get(env.BRAIN_BUCKET).k;
  try {
    const o = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY);
    const t = o ? String(await o.text()).trim() : "";
    if (/^[0-9a-f]{64}$/.test(t)) { ihLockSecretMemo.set(env.BRAIN_BUCKET, { k: t, at: Date.now() }); return t; }
    const b = new Uint8Array(32); crypto.getRandomValues(b);
    const fresh = Array.from(b).map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    try { await env.BRAIN_BUCKET.put(IH_LOCK_SECRET_KEY, fresh, { onlyIf: { etagDoesNotMatch: "*" } }); } catch (_p) {}
    let o2 = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY);
    if (!o2) { await env.BRAIN_BUCKET.put(IH_LOCK_SECRET_KEY, fresh); o2 = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY); }
    const t2 = o2 ? String(await o2.text()).trim() : "";
    if (/^[0-9a-f]{64}$/.test(t2)) { ihLockSecretMemo.set(env.BRAIN_BUCKET, { k: t2, at: Date.now() }); return t2; }
  } catch (_e) {}
  return null;
}
async function bbLockMakeToken(env, nowMs) {
  const exp = nowMs + BB_LOCK_TTL_MS;
  const body = "v2." + exp;
  const key = await ihLockSecret(env);
  if (!key) throw new Error("lock_secret_missing");
  return { token: body + "." + await bbLockHmacHex("ih-lock-v3|" + key, body), exp: exp };
}
/* the PIN of the engine, without spaces around it. A PIN is saved but it is no PIN (not 4 to 8 digits): the engine stays shut and says so, it never stands open without a word */
function bbPinOf(env) { const p = String(env && env.BB_ENGINE_PIN || "").trim(); return /^\d{4,8}$/.test(p) ? p : ""; }
function bbPinBad(env) { return !bbPinOf(env) && String(env && env.BB_ENGINE_PIN || "").trim() !== ""; }
async function bbLockTokenValid(env, token, nowMs) {
  if (!bbPinOf(env)) return false;
  const m = /^v2\.(\d{10,16})\.([0-9a-f]{64})$/.exec(String(token || ""));
  if (!m || !(Number(m[1]) > nowMs) || Number(m[1]) > nowMs + BB_LOCK_TTL_MS + 60000) return false;
  const key = await ihLockSecret(env);
  if (!key) return false;
  if (bbLockSameHex(m[2], await bbLockHmacHex("ih-lock-v3|" + key, "v2." + m[1]))) return true;
  /* the secret may have been made anew since this copy of it: it is read again, once a minute at most */
  const memo = env.BRAIN_BUCKET && ihLockSecretMemo.get(env.BRAIN_BUCKET); if (!memo || Date.now() - memo.at < 60e3) return false;
  ihLockSecretMemo.delete(env.BRAIN_BUCKET); const key2 = await ihLockSecret(env); return !!key2 && key2 !== key && bbLockSameHex(m[2], await bbLockHmacHex("ih-lock-v3|" + key2, "v2." + m[1]));
}
/* Design: Wrong PINs are counted per caller and for everyone together; the owner is never locked out for good. */
var BB_LOCK_FREE_TRIES_ALL = 20;
function ihLockCallerKey(ip) {
  ip = String(ip || "unknown");
  if (ip.indexOf(":") >= 0) {
    const full = ip.split("::");
    const head = full[0] ? full[0].split(":") : [], tail = full.length > 1 && full[1] ? full[1].split(":") : [];
    const groups = full.length > 1 ? head.concat(new Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), tail) : head;
    return "v6:" + groups.slice(0, 4).map(function (g) { return (g || "0").toLowerCase().replace(/^0+(?=.)/, ""); }).join(":");
  }
  return "v4:" + ip;
}
/* a stored count that is damaged starts clean; no wait is ever longer than an hour */
function soundCount(v, now) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {}, num = (x) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0), until = num(o.until), at = num(o.at);
  return { n: num(o.n), until: until > now + 3600e3 ? 0 : until, at: at > now ? 0 : at };
}
function ihLockWait(n, free, now) { return n > free ? now + Math.min(3600000, 30000 * Math.pow(2, n - free - 1)) : 0; }
/* Design: With a PIN set, every request needs the unlock token. */
/* the tests of the other parts run a server without a PIN. Only code inside the same process can set this mark; no setting, address or request can */
function lockTestMark(env) { return !ihPinConfigured(env) && globalThis[Symbol.for("engine-lock.tests")] === true; }
function ihPinConfigured(env) { return bbPinBad(env) || !!bbPinOf(env); }
async function ihLockGate(request, env) {
  /* LOCKED NOTE #28: chosen by the owner, see LOCKED-NOTES.md. */
  /* Owner's order (29 Dec 2026): without a PIN the engine locks itself. It never stands open because a PIN is gone. */
  if (request.method === "OPTIONS" || lockTestMark(env)) return { request: request };
  const u = new URL(request.url);
  if (u.pathname.startsWith("/lock/v1/")) return { request: request };
  const lk = u.searchParams.get("lk");
  const head = request.headers.get("X-Engine-Proxy-Token") || request.headers.get("X-IH-Lock") || "", tok = lk && (!head || (await bbLockTokenValid(env, lk, Date.now()))) ? lk : head; /* an old token in the address does not stand in the way of a good one beside it */
  if (!(await bbLockTokenValid(env, tok, Date.now())))
    return { response: jsonResponse({ ok: false, error: "pin_required", reason: "this engine is locked: unlock it with your PIN" }, 401, { "Cache-Control": "no-store" }) };
  if (lk === null && request.headers.get("X-IH-Lock") === tok) return { request: request };
  u.searchParams.delete("lk");
  const r2 = new Request(u.toString(), request);
  r2.headers.set("X-IH-Lock", tok);
  return { request: r2 };
}
/* Design: a snapshot also carries the match's predictions. All of them are kept together in one small file
   (ih-fast/picks.json), so the page and Auto Parlay read every upcoming prediction in one request. */
var IH_FAST_PICKS = "ih-fast/picks.json", IH_FAST_PICKS_PER_GAME = 12;
function ihFastPicks(s) {
  const text = function (v, n) { return typeof v === "string" ? v.slice(0, n) : typeof v === "number" && Number.isFinite(v) ? String(v).slice(0, n) : null; }, num = function (v) { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };
  return (Array.isArray(s.picks) ? s.picks : []).slice(0, IH_FAST_PICKS_PER_GAME).map(function (p) {
    return p && typeof p.k === "string" && p.k && typeof p.pick === "string" && p.pick ? { k: text(p.k, 40), pick: text(p.pick, 80), line: num(p.line), g: /^[ABC]$/.test(String(p.g)) ? p.g : null, prob: num(p.prob), pd: num(p.pd), th: num(p.th), edge: num(p.edge), proj: num(p.proj), play: p.play === true, ml: num(p.ml), n: text(p.n, 60), s: text(p.s, 12), pu: num(p.pu), lk: p.lk === true, h: text(p.h, 12), why: text(p.why, 160), rc: Array.isArray(p.rc) && p.rc.length === 2 && p.rc.every(Number.isFinite) ? p.rc : null, dq: Array.isArray(p.dq) && /^(full|thin|insufficient)$/.test(String(p.dq[0])) ? [String(p.dq[0]), p.dq[1] ? 1 : 0] : null } : null;
  }).filter(Boolean);
}
/* Design: the version of the formula that made a prediction stands beside it: another version makes it again. */
function ihFastFormula(s) { return s && s.f ? String(s.f).slice(0, 24) : null; }
var IH_FAST_MAX_AGE = 12 * 3600e3, IH_FAST_MAX_BYTES = 400000, IH_FAST_MAX_ROWS = 400, IH_FAST_INDEX = "ih-fast/index.json";
function ihFastValid(s) {
  return !!(s && typeof s === "object" && /^\d{1,15}$/.test(String(s.id || "")) && Number(s.at) > 0 && Number(s.start) > 0 && s.verified === true &&
    typeof s.A === "string" && typeof s.B === "string" && typeof s.league === "string" && s.fields && typeof s.fields === "object");
}
function ihFastPrune(rows, now) {
  Object.keys(rows).forEach(function (k) { var r = rows[k]; if (!r || Number(r.start) <= now || now - Number(r.at) > IH_FAST_MAX_AGE) delete rows[k]; });
  var ks = Object.keys(rows);
  if (ks.length > IH_FAST_MAX_ROWS) ks.sort(function (a, b) { return rows[a].at - rows[b].at; }).slice(0, ks.length - IH_FAST_MAX_ROWS).forEach(function (k) { delete rows[k]; });
  return rows;
}
function ihFastKey(id) { return "ih-fast/" + String(id).replace(/[^0-9]/g, "") + ".json"; }
/* a read that breaks off is tried again and then is an error: it is never an empty file, which the next save would write over the real one */
async function ihReadJson(B, key) {
  for (var i = 0; ; i++) {
    try { var o = await B.get(key), text = o ? await o.text() : ""; return text ? JSON.parse(text) : null; }
    catch (e) { if (i >= 2) throw e; }
  }
}
async function ihFastGet(env, key) { return ihReadJson(env.BRAIN_BUCKET, key); }
/* Design: The usage count covers the whole Cloudflare account. */
var IH_USAGE_CACHE_S = 300, IH_FREE_DAILY = 100000;
async function ihReadUsage(env, fetchImpl) {
  const T = String(env && env.CF_USAGE_TOKEN || "").trim(), A = String(env && env.CF_USAGE_ACCOUNT || "").trim();
  if (!T || !A) return { ok: false, error: "usage_token_not_set" };
  const now = new Date(), d0 = now.toISOString().slice(0, 10) + "T00:00:00Z";
  const q = "query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests}}}}}";
  const r = await (fetchImpl || fetch)("https://api.cloudflare.com/client/v4/graphql", { method: "POST", signal: AbortSignal.timeout(10000), headers: { Authorization: "Bearer " + T, "Content-Type": "application/json" },
    body: JSON.stringify({ query: q, variables: { a: A, s: d0, u: now.toISOString().slice(0, 19) + "Z" } }) });
  let j = null; try { j = await r.json(); } catch (_e) {}
  const acc = j && j.data && j.data.viewer && j.data.viewer.accounts && j.data.viewer.accounts[0];
  if (!acc || r.ok === false) return { ok: false, error: "analytics_unreadable", status: r.status };
  /* an answer with errors, without a list or with a count below nothing is no count */
  const list = acc.workersInvocationsAdaptive; if (j.errors && j.errors.length || !Array.isArray(list) || list.some((x) => !(x && x.sum && Number(x.sum.requests) >= 0))) return { ok: false, error: "analytics_unreadable", status: r.status };
  if (j.errors && !Array.isArray(j.errors) || list.some((x) => { const v = x.sum.requests; return v === null || typeof v === "boolean" || String(v).trim() === ""; })) return { ok: false, error: "analytics_unreadable", status: r.status };
  const used = list.reduce((s2, x) => s2 + (Number(x && x.sum && x.sum.requests) || 0), 0);
  return { ok: true, used: used, cap: IH_FREE_DAILY, day: d0.slice(0, 10), at: Date.now() };
}
async function ihUsageRoute(env, fetchImpl) {
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const key = new Request("https://ih-usage.cache/v1");
  if (cache) { try { const hit = await cache.match(key); if (hit) { const h = await hit.json(); if (h && h.ok === true && Number(h.used) >= 0 && h.day === new Date().toISOString().slice(0, 10)) return jsonResponse(Object.assign(h, { cached: true }), 200); } } /* the count of yesterday is not the count of today */ catch (_e) {} }
  let out; try { out = await ihReadUsage(env, fetchImpl); } catch (e) { out = { ok: false, error: String(e && e.message || e).slice(0, 120) }; }
  if (cache && out.ok) { try { await cache.put(key, new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + IH_USAGE_CACHE_S } })); } catch (_e) {} }
  return jsonResponse(out, out.ok ? 200 : 503);
}
/* two devices may save at the same moment: the file is read, changed and written only when nobody wrote in between */
async function ihFastChange(env, key, change) {
  for (let i = 0; i < 6; i++) {
    const o = await env.BRAIN_BUCKET.get(key); let v = null; if (o) { try { v = JSON.parse(await o.text()); } catch (_e) { v = null; } }
    if (!v || typeof v !== "object" || Array.isArray(v)) v = { rows: {} }; if (!v.rows || typeof v.rows !== "object") v.rows = {};
    change(v);
    let put; try { put = await env.BRAIN_BUCKET.put(key, JSON.stringify(v), { onlyIf: o ? { etagMatches: o.etag } : { etagDoesNotMatch: "*" } }); } catch (e) { if (i < 5) continue; throw e; } /* a write that breaks off is tried again too */
    if (put) return v;
  }
  throw new Error("fast_list_busy");
}
async function ihFastRoute(request, url, env) {
  var noStore = { "Cache-Control": "no-store" }, now = Date.now();
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (!env || !env.BRAIN_BUCKET) return jsonResponse({ ok: false, error: "no_store" }, 503, noStore);
  if (request.method === "GET") {
    var id = String(url.searchParams.get("id") || "");
    if (id) {
      if (!/^\d{1,15}$/.test(id)) return jsonResponse({ ok: false, error: "bad_id" }, 400, noStore);
      var one = await ihFastGet(env, ihFastKey(id)), rows1 = {};
      if (one && ihFastValid(one)) { rows1[id] = one; ihFastPrune(rows1, now); }
      return jsonResponse({ ok: true, at: now, n: Object.keys(rows1).length, rows: rows1 }, 200, noStore);
    }
    if (url.searchParams.get("picks") === "1") {
      var pk = (await ihFastGet(env, IH_FAST_PICKS)) || { rows: {} }, rowsP = ihFastPrune(Object.assign({}, pk.rows || {}), now);
      return jsonResponse({ ok: true, at: now, n: Object.keys(rowsP).length, picks: true, rows: rowsP }, 200, noStore);
    }
    var ix = (await ihFastGet(env, IH_FAST_INDEX)) || { rows: {} }, rowsI = ihFastPrune(Object.assign({}, ix.rows || {}), now);
    return jsonResponse({ ok: true, at: now, n: Object.keys(rowsI).length, index: true, rows: rowsI }, 200, noStore);
  }
  if (request.method !== "POST") return jsonResponse({ ok: false, error: "method_not_allowed" }, 405, noStore);
  if (!lockTestMark(env) && !(await bbLockTokenValid(env, request.headers.get("X-IH-Lock"), now)))
    return jsonResponse({ ok: false, error: "locked" }, 403, noStore);
  var text = await request.text();
  if (text.length > 200 * IH_FAST_MAX_BYTES) return jsonResponse({ ok: false, error: "too_large" }, 413, noStore);
  var body = null; try { body = JSON.parse(text); } catch (_e) { body = null; }
  var snaps = body && Array.isArray(body.snaps) ? body.snaps : null;
  if (!snaps || !snaps.length || snaps.length > 60) return jsonResponse({ ok: false, error: "snaps_array_required" }, 400, noStore);
  var ix0 = (await ihFastGet(env, IH_FAST_INDEX)) || { rows: {} }, known = ix0.rows || {}, saved = 0, refused = 0, fresh = [];
  for (var i = 0; i < snaps.length; i++) {
    var sn = snaps[i], size = 0; try { size = JSON.stringify(sn).length; } catch (_e) { size = Infinity; }
    if (!ihFastValid(sn) || size > IH_FAST_MAX_BYTES || Number(sn.start) <= now || Number(sn.at) > now + 60e3 || now - Number(sn.at) > IH_FAST_MAX_AGE) { refused++; continue; }
    var ex = known[sn.id]; if (ex && Number(ex.at) > Number(sn.at)) continue;
    await env.BRAIN_BUCKET.put(ihFastKey(sn.id), JSON.stringify(sn)); known[sn.id] = { at: Number(sn.at), start: Number(sn.start) }; /* two of one match in one batch: the newest stays */ fresh.push(sn); saved++;
  }
  var dropped = [];
  await ihFastChange(env, IH_FAST_INDEX, function (ix1) {
  fresh.forEach(function (sn) { ix1.rows[sn.id] = { at: Number(sn.at), start: Number(sn.start), mode: sn.mode ? String(sn.mode).slice(0, 24) : null, f: ihFastFormula(sn), ...(sn.rt === 0 ? { rt: 0 } : {}) /* made without the team ratings */ }; });
  var before = Object.keys(ix1.rows); ihFastPrune(ix1.rows, now); dropped = before.filter(function (k) { return !ix1.rows[k]; });
  });
  if (fresh.length || dropped.length) await ihFastChange(env, IH_FAST_PICKS, function (pk1) {
    dropped.forEach(function (id) { delete pk1.rows[id]; }); /* a game that left the list takes its picks along */
    fresh.forEach(function (sn) { if (dropped.indexOf(String(sn.id)) >= 0) return; pk1.rows[sn.id] = { at: Number(sn.at), start: Number(sn.start), league: String(sn.league).slice(0, 60), A: String(sn.A).slice(0, 80), B: String(sn.B).slice(0, 80), mode: sn.mode ? String(sn.mode).slice(0, 24) : null, f: ihFastFormula(sn), picks: ihFastPicks(sn) }; });
    ihFastPrune(pk1.rows, now);
  });
  if (dropped.length) { try { await env.BRAIN_BUCKET.delete(dropped.map(ihFastKey)); } catch (_e) {} }
  return jsonResponse({ ok: true, saved: saved, refused: refused, dropped: dropped.length }, 200, noStore);
}
/* no more of a question is read than a PIN can need, however long it is */
async function shortText(request, max) {
  const r = request.body && request.body.getReader ? request.body.getReader() : null; if (!r) return (await request.text()).slice(0, max);
  const d = new TextDecoder(); let t = ""; for (;;) { const x = await r.read(); if (x.done) break; t += d.decode(x.value, { stream: true }); if (t.length >= max) { r.cancel().catch(() => {}); break; } } return t.slice(0, max);
}
async function bbLockRoute(request, env, url) {
  const now = Date.now();
  const bad = bbPinBad(env), configured = bad || !!bbPinOf(env);
  const noStore = { "Cache-Control": "no-store" };
  if (url.pathname === "/lock/v1/check") {
    if (!configured) return jsonResponse({ ok: true, configured: false }, 200, noStore);
    return jsonResponse({ ok: true, configured: true, valid: !bad && await bbLockTokenValid(env, url.searchParams.get("token"), now) }, 200, noStore);
  }
  if (url.pathname !== "/lock/v1/unlock" || request.method !== "POST") return jsonResponse({ ok: false, error: "not_found" }, 404, noStore);
  /* the PIN can be typed on the engine's own page only (also on the copy of it that this server hands out): another website the owner visits can neither try PINs nor read an answer. Without an Origin it is one of our own jobs */
  /* LOCKED NOTE #9: chosen by the owner, see LOCKED-NOTES.md. */
  /* the engines are opened from Cloudflare Pages (thebetceo-<sport>.pages.dev) and from GitHub Pages: both are their own page */
  const OWN_PAGES = /^https:\/\/(?:bitplugceo\.github\.io|(?:[a-z0-9-]+\.)?thebetceo-(?:basketball|ice-hockey|american-football|baseball|tennis|football)\.pages\.dev)$/;
  const from = request.headers.get("Origin"); if (from && !OWN_PAGES.test(from) && from !== url.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(from)) return jsonResponse({ ok: false, configured: configured, error: "not_the_engines_page" }, 403, noStore);
  if (!configured) return jsonResponse({ ok: false, configured: false }, 200, noStore);
  if (bad) return jsonResponse({ ok: false, configured: true, error: "pin_not_4_to_8_digits" }, 503, noStore);
  let body = null;
  try { body = JSON.parse(await shortText(request, 200)); } catch (_e) { body = null; }
  const pin = String(body && body.pin || "");
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env.IH_GATE) {
    let j = null;
    try {
      const stub = env.IH_GATE.get(env.IH_GATE.idFromName("ih-lock-v1"));
      const r = await stub.fetch("https://ih-lock.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "lock_try", pin: pin, caller: ihLockCallerKey(ip) }) });
      j = await r.json();
    } catch (_e) { j = null; }
    if (!j) return jsonResponse({ ok: false, configured: true, error: "lock_unavailable" }, 503, noStore);
    if (j.locked) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: Number(j.retryInMs) || 0 }, 429, noStore);
    if (!j.ok) return jsonResponse({ ok: false, configured: true, wrong: true, triesLeft: Number(j.triesLeft) || 0, retryInMs: Number(j.retryInMs) || 0 }, 403, noStore);
    let t0;
    try { t0 = await bbLockMakeToken(env, now); } catch (_e) { return jsonResponse({ ok: false, configured: true, error: "lock_secret_missing" }, 503, noStore); }
    return jsonResponse({ ok: true, configured: true, token: t0.token, exp: t0.exp }, 200, noStore);
  }
  const failKey = "lock/v1/fails/" + (await bbLockSha256Hex("bb-lock|" + ip)).slice(0, 32);
  /* the try is counted before the PIN is looked at, and only one of several at the same moment gets its place */
  const B = env.BRAIN_BUCKET;
  const count = async (k, free, quiet) => {
    let f = { n: 0, until: 0 };
    for (let i = 0; i < 5; i++) {
      let o = null; try { o = await B.get(k); f = (o && JSON.parse(await o.text())) || { n: 0, until: 0 }; } catch (_e) { f = { n: 0, until: 0 }; }
      if (Number(f.until) > now) return { wait: Number(f.until) - now };
      if (quiet && now - (Number(f.at) || now) > quiet) f = { n: 0, until: 0 };
      f = { n: (Number(f.n) || 0) + 1, until: 0, at: now }; if (f.n > free) f.until = now + Math.min(3600e3, 30e3 * Math.pow(2, f.n - free - 1));
      try { if (await B.put(k, JSON.stringify(f), { onlyIf: o ? { etagMatches: o.etag } : { etagDoesNotMatch: "*" } }) !== null) return f; } catch (_e) {} /* null: somebody else was first */
    }
    return { wait: 5000 };
  };
  if (!B) return jsonResponse({ ok: false, configured: true, error: "lock_unavailable" }, 503, noStore); /* without a place to count the tries nobody is let in */
  const fails = await count(failKey, BB_LOCK_FREE_TRIES); if (fails.wait) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: fails.wait }, 429, noStore);
  /* and all callers together: many addresses do not make many more tries. A day without a wrong one starts it anew */
  const allKey = "lock/v1/fails/all", all = await count(allKey, BB_LOCK_FREE_TRIES_ALL, 864e5); if (all.wait) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: all.wait }, 429, noStore);
  const good = /^\d{4,8}$/.test(pin) && bbLockSameHex(await bbLockSha256Hex("bb-pin|" + pin), await bbLockSha256Hex("bb-pin|" + bbPinOf(env)));
  if (good) {
    try { await B.delete(failKey); } catch (_e) { }
    try { const o = await B.get(allKey), f = (o && JSON.parse(await o.text())) || null; if (f) await B.put(allKey, JSON.stringify({ n: Math.max(0, (Number(f.n) || 0) - 1), until: 0, at: f.at }), { onlyIf: { etagMatches: o.etag } }); } catch (_e) { } /* a right PIN is no wrong try */
    let t;
    try { t = await bbLockMakeToken(env, now); } catch (_e) { return jsonResponse({ ok: false, configured: true, error: "lock_secret_missing" }, 503, noStore); }
    return jsonResponse({ ok: true, configured: true, token: t.token, exp: t.exp }, 200, noStore);
  }
  return jsonResponse({ ok: false, configured: true, wrong: true, triesLeft: Math.max(0, BB_LOCK_FREE_TRIES + 1 - fails.n), retryInMs: Math.max(fails.until, all.until) ? Math.max(fails.until, all.until) - now : 0 }, 403, noStore);
}
async function bbPurgeV1Route(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  const auth = bbAdminAuth(request, env); /* like the other two maintenance routes */
  if (!auth.ok) return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey)
    return jsonResponse({ ok: false, error: "missing_user" }, 400);
  const prefixes = bbPurgePrefixes(userKey);
  if (request.method === "GET") {
    const counts = {};
    for (const p of prefixes) {
      try { counts[p] = (await bbPurgeListAll(env.BRAIN_BUCKET, p)).length; }
      catch (e) { counts[p] = "error: " + String(e && e.message || e); }
    }
    return jsonResponse({ ok: true, dryRun: true, user: userKey, counts }, 200, TRACKER_NO_STORE_HEADERS);
  }
  if (request.method !== "POST")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  if (env.BB_PURGE_REENABLE_ONCE !== "yes-really-once")
    return jsonResponse({ ok: false, error: "purge_retired", detail: "The one-time Step 4 purge already ran on 2026-12-12. Repeating it would destroy data saved since, so this route no longer deletes anything." }, 410, TRACKER_NO_STORE_HEADERS);
  let body = null;
  try { body = await request.json(); } catch (_e) { body = null; }
  if (!body || body.confirm !== BB_PURGE_CONFIRM)
    return jsonResponse({ ok: false, error: "confirm_required" }, 403);
  const deleted = {}, remaining = {}; let clean = true;
  for (const p of prefixes) {
    let total = null, lastError = null;
    try {
      for (let pass = 0; pass < 3; pass++) {
        const keys = await bbPurgeListAll(env.BRAIN_BUCKET, p);
        if (total === null) total = keys.length;
        if (!keys.length) break;
        for (let i = 0; i < keys.length; i += 500)
          await env.BRAIN_BUCKET.delete(keys.slice(i, i + 500));
      }
    } catch (e) { lastError = String(e && e.message || e); }
    try { remaining[p] = (await bbPurgeListAll(env.BRAIN_BUCKET, p)).length; } catch (e) { remaining[p] = null; lastError = lastError || String(e && e.message || e); }
    deleted[p] = lastError ? "error: " + lastError : Math.max(0, total - remaining[p]);
    if (lastError || remaining[p] !== 0) clean = false;
  }
  return jsonResponse({ ok: clean, user: userKey, deleted, remaining }, clean ? 200 : 500, TRACKER_NO_STORE_HEADERS);
}


var IHS_SPORT = "sr:sport:4";
var IHS_MARKETS = ["18", "19", "20", "446", "406", "410"];
var IHS_PAGE = 100, IHS_GAP_MS = 10 * 60e3, IHS_RENEW_MS = 30 * 60e3, IHS_PAUSE0_MS = 10 * 60e3, IHS_PAUSE_MAX_MS = 30 * 60e3, IHS_PAGE_KEEP_MS = FAR_KEEP_MS, IHS_DAILY_CAP = 150;
var IHS_PREFIX = "ih-sb-snapshot/v1/", IHS_BUCKETS = 16;
/* LOCKED INPUT ihsListPath: owner order, do not change. */
function ihsListPath(page, size) { return "factsCenter/pcUpcomingEvents?sportId=" + encodeURIComponent(IHS_SPORT) + "&marketId=" + IHS_MARKETS.join(",") + "&pageSize=" + (size || IHS_PAGE) + "&pageNum=" + page; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsBlocked: owner order, do not change. */
function ihsBlocked(cat, tn) { return /simulated|\bsrl\b|virtual|e-?ice|esport|cyber/i.test(String(cat || "") + " " + String(tn || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsNum: owner order, do not change. */
function ihsNum(x) { const n = Number(x); return Number.isFinite(n) ? n : null; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsMarket: owner order, do not change. */
function ihsMarket(m) {
  if (!m || m.id == null) return null;
  const outs = (Array.isArray(m.outcomes) ? m.outcomes : []).filter(function (o) { return o && o.id != null; }).map(function (o) { return { id: String(o.id), desc: String(o.desc || ""), isActive: Number(o.isActive) === 1 && ihsNum(o.odds) > 1 ? 1 : 0, paid: Number(o.isActive) === 1 && ihsNum(o.odds) > 1 ? ihsNum(o.odds) : undefined }; });
  const open = Number(m.status) === 0, live = outs.filter(function (o) { return o.isActive === 1; }).length;
  return { id: String(m.id), name: String(m.name || m.desc || ""), desc: String(m.desc || m.name || ""), title: m.title != null ? String(m.title) : undefined, group: m.group != null ? String(m.group) : undefined,
    specifier: String(m.specifier || ""), status: Number(m.status) || 0, favourite: Number(m.favourite) === 1 ? 1 : 0, cbMain: Number(m.favourite) === 1, suspended: !(open && live >= 2), outcomes: outs, provider: "sportybet" };
}
/* END LOCKED INPUT */
/* Design: SportyBet's own favourite line is the main line; without one, the most balanced pair is */
/* LOCKED INPUT ihsFlagMain: owner order, do not change. */
function ihsFlagMain(raw, markets) {
  const groups = {};
  markets.forEach(function (m, i) { const k = m.id + "|" + m.specifier.replace(/(?:total|hcp)=[^|&]*/g, ""); (groups[k] = groups[k] || []).push(i); });
  Object.values(groups).forEach(function (all) {
    /* the main line is one of the open lines, as long as there is one */
    const open = all.filter(function (i) { return !markets[i].suspended; }), ix = open.length ? open : all;
    if (ix.some(function (i) { return markets[i].cbMain; })) return;
    all.forEach(function (i) { markets[i].cbMain = false; });
    let best = ix[0], gap = Infinity;
    ix.forEach(function (i) { const q = (raw[i].outcomes || []).map(function (o) { return Number(o && o.odds); }), d = q.length === 2 && q[0] > 1 && q[1] > 1 ? Math.abs(1 / q[0] - 1 / q[1]) : Infinity; if (d < gap - 1e-9) { gap = d; best = i; } });
    markets[best].cbMain = true;
  });
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsEvent: owner order, do not change. */
function ihsEvent(e, t) {
  if (!e || !e.eventId) return { skip: "no id" };
  const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {};
  const cat = String(c.name || (t && t.categoryName) || ""), tn = String(tour.name || (t && t.name) || ""), tid = String(tour.id || (t && t.id) || "");
  if (ihsBlocked(cat, tn)) return { skip: "simulated" };
  if (Number(e.status) !== 0) return { skip: "not pre-match" };
  const raw = (Array.isArray(e.markets) ? e.markets : []).filter(function (m) { return m && m.id != null; }), markets = raw.map(ihsMarket);
  ihsFlagMain(raw, markets);
  return { ev: { eventId: String(e.eventId), homeTeamName: String(e.homeTeamName || ""), awayTeamName: String(e.awayTeamName || ""), estimateStartTime: Number(e.estimateStartTime) || 0, status: 0,
    sport: { id: IHS_SPORT, name: "Ice Hockey", category: { id: String(c.id || ""), name: cat, tournament: { id: tid, name: tn } } }, __tn: tn, __tid: tid, __tcat: cat, __tsport: "Ice Hockey", markets: markets } };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsTours: owner order, do not change. */
function ihsTours(body) { const d = body && body.data; return Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []); }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsRawCount: owner order, do not change. */
function ihsRawCount(body) { return ihsTours(body).reduce(function (s, t) { return s + (t && Array.isArray(t.events) ? t.events.length : 0); }, 0); }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsMerge: owner order, do not change. */
function ihsMerge(prev, body, pageNum, at, size) {
  const d = body && body.data, tours = ihsTours(body), asked = size || IHS_PAGE, raw = ihsRawCount(body), totalNum = Number(d && d.totalNum) || raw;
  const pageSize = pageNum === 1 && raw > 0 && raw < asked && raw < totalNum ? raw : asked, nPages = Math.max(1, Math.ceil(totalNum / pageSize));
  const old = prev && prev.v === 1 && prev.pageAt && (prev.pageSize || IHS_PAGE) === pageSize ? prev : null, pageAt = {}, skipped = {}, byId = new Map();
  if (old) Object.keys(old.pageAt).forEach(function (pg) { if (+pg !== pageNum && +pg <= nPages && at - old.pageAt[pg] <= IHS_PAGE_KEEP_MS) pageAt[pg] = old.pageAt[pg]; });
  pageAt[pageNum] = at;
  if (old) (old.events || []).forEach(function (e) { if ((e.pgAt || pageAt[e.pg]) && e.pg !== pageNum && e.estimateStartTime > at && soonYoung(e.pgAt || old.pageAt[e.pg], e.estimateStartTime, at)) byId.set(e.eventId, e); });
  tours.forEach(function (t) { (t && Array.isArray(t.events) ? t.events : []).forEach(function (e) { const r = ihsEvent(e, t); if (r.skip) { skipped[r.skip] = (skipped[r.skip] || 0) + 1; return; } r.ev.pg = pageNum; byId.set(r.ev.eventId, r.ev); }); });
  const events = Array.from(byId.values()).sort(function (x, y) { return x.estimateStartTime - y.estimateStartTime || (x.eventId < y.eventId ? -1 : 1); });
  const times = Object.values(pageAt), have = Object.keys(pageAt).length;
  return { ok: true, v: 1, at: Math.min.apply(null, times), newestAt: Math.max.apply(null, times), n: events.length, pages: have, nPages: nPages, pageSize: pageSize, totalNum: totalNum, pageAt: pageAt, soonAt: old && old.soonAt || null,
    partial: have < nPages, next: pageNum >= nPages ? 1 : pageNum + 1, skipped: skipped, events: events };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsMergeSoon: owner order, do not change. */
/* Design: the games of the next hours take the place of their older copies and carry their own time (pgAt); every other game stays as it was read, and so do the times of the pages */
function ihsMergeSoon(prev, body, answer, at) {
  const byId = new Map(), skipped = Object.assign({}, prev.skipped);
  (prev.events || []).forEach(function (e) { if (e.estimateStartTime > at && soonYoung(e.pgAt || prev.pageAt[e.pg], e.estimateStartTime, at) && !soonGone(answer, e.estimateStartTime, at)) byId.set(e.eventId, e); });
  ihsTours(body).forEach(function (t) { (t && Array.isArray(t.events) ? t.events : []).forEach(function (e) { const r = ihsEvent(e, t); if (r.skip || !(r.ev.estimateStartTime > at)) return; r.ev.pg = SOON; r.ev.pgAt = at; byId.set(r.ev.eventId, r.ev); }); });
  const events = Array.from(byId.values()).sort(function (x, y) { return x.estimateStartTime - y.estimateStartTime || (x.eventId < y.eventId ? -1 : 1); });
  return Object.assign({}, prev, { newestAt: at, soonAt: at, n: events.length, skipped: skipped, events: events });
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsDue: owner order, do not change. */
/* Design: The next page is the one whose last try is the longest ago. A page SportyBet refuses goes to the back and never keeps the others waiting. */
function ihsNextPage(snap, meta) {
  const tried = (meta && meta.tried) || {}, at = (snap && snap.pageAt) || {}, last = function (p) { return Math.max(tried[p] || 0, at[p] || 0); };
  let best = 1; for (let p = 2; p <= ((snap && snap.nPages) || 1); p++) if (last(p) < last(best)) best = p;
  return best;
}
function ihsOldest(snap, meta) { const p = ihsNextPage(snap, meta); return Math.max(meta && meta.tried && meta.tried[p] || 0, snap && snap.pageAt && snap.pageAt[p] || 0); }
function ihsDue(snap, meta, now) {
  meta = meta || {};
  if (Number(meta.pausedUntil) > now) return { due: false, why: "paused" };
  if (Number(meta.lastAt) && now - Number(meta.lastAt) < IHS_GAP_MS - 30e3) return { due: false, why: "gap" };
  if (!snap || !snap.pageAt || snap.partial) return { due: true, page: ihsNextPage(snap, meta) };
  const times = Object.values(snap.pageAt).map(function (v) { return v == null || v === "" || typeof v === "boolean" ? NaN : Number(v); });
  if (times.length < (snap.nPages || 1) || times.some(function (v) { return !Number.isFinite(v); })) return { due: true, page: ihsNextPage(snap, meta) };
  /* as many reads as when every page is read once in 30 minutes */
  if (soonMay(snap.nPages, meta, now)) return now - Math.max(Math.max.apply(null, times), Number(snap.soonAt) || 0) < IHS_RENEW_MS / snap.nPages - 30e3 ? { due: false, why: "fresh" } : { due: true, page: soonNext(snap.nPages, meta, ihsOldest(snap, meta), now) ? SOON : ihsNextPage(snap, meta) };
  return now - Math.min.apply(null, times) >= IHS_RENEW_MS - 30e3 ? { due: true, page: ihsNextPage(snap, meta) } : { due: false, why: "fresh" };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsBucket: owner order, do not change. */
function ihsBucket(eventId) { const m = /(\d+)$/.exec(String(eventId || "")); return m ? Number(m[1].slice(-6)) % IHS_BUCKETS : 0; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsFiles: owner order, do not change. */
function ihsFiles(snap, now) {
  const files = {}, ev = (snap.events || []).filter(function (e) { return e.estimateStartTime > now; }), pages = Math.max(1, Math.ceil(ev.length / IHS_PAGE));
  for (let p = 1; p <= pages; p++) {
    const slice = ev.slice((p - 1) * IHS_PAGE, p * IHS_PAGE), byT = {};
    slice.forEach(function (e) { const k = [e.__tid || "", e.__tn || "", e.__tcat || ""].join("|"); (byT[k] = byT[k] || { id: e.__tid, name: e.__tn, category: { id: e.sport.category.id, name: e.__tcat }, sport: { id: IHS_SPORT, name: "Ice Hockey" }, events: [] }).events.push(e); });
    files["list-" + p + ".json"] = { page: p, pageSize: IHS_PAGE, totalNum: ev.length, eventCount: slice.length, hasMore: p < pages, endOfData: p >= pages, events: slice, data: { tournaments: Object.values(byT) } };
  }
  const buckets = {}; for (let b = 0; b < IHS_BUCKETS; b++) buckets[b] = {};
  ev.forEach(function (e) { buckets[ihsBucket(e.eventId)][e.eventId] = e; });
  for (let b = 0; b < IHS_BUCKETS; b++) files["ev-" + b + ".json"] = buckets[b];
  const ids = {}; ev.forEach(function (e) { (e.markets || []).forEach(function (m) { const k = m.id; const x = ids[k] || (ids[k] = { id: k, desc: m.desc, n: 0, specifier: m.specifier, outcomes: m.outcomes.map(function (o) { return o.id + ":" + o.desc; }) }); x.n++; }); });
  files["index.json"] = { at: snap.at, newestAt: snap.newestAt, n: ev.length, pages: pages, nPages: snap.nPages, pageAt: snap.pageAt, soonAt: snap.soonAt || null, partial: snap.partial, totalNum: snap.totalNum, marketIds: Object.values(ids) };
  return files;
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsRefresh: owner order, do not change. */
async function ihsRefresh(env, now) {
  now = now || Date.now();
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, error: "no_store" };
  const get = async function (k, d) { const j = await ihReadJson(B, IHS_PREFIX + k); return j === null ? d : j; };
  const put = function (k, v) { return B.put(IHS_PREFIX + k, JSON.stringify(v), { httpMetadata: { contentType: "application/json" } }); };
  const meta = await get("meta.json", {}), snap = await get("snap.json", null);
  const due = ihsDue(snap, meta, now); if (!due.due) return { ok: true, job: null, why: due.why };
  let page = due.page || 1; const soon = page === SOON, day = new Date(now).toISOString().slice(0, 10);
  if (meta.day !== day) { meta.day = day; meta.dayCount = 0; }
  if ((meta.dayCount || 0) >= IHS_DAILY_CAP) return { ok: true, job: null, why: "daily_cap" };
  const out = await sbSharedGateFetch(env, SB_SHARED_BASE + (soon ? soonPath(function (p) { return ihsListPath(p, IHS_PAGE); }, meta) : ihsListPath(page, IHS_PAGE)), "read", 90000);
  meta.log = (meta.log || []).slice(-19);
  if (out.gate === "busy" || out.gate === "cooldown" || out.gate === "unavailable") {
    meta.lastGateWait = { at: now, gate: out.gate, reason: out.gateReason || out.gateError || null }; await put("meta.json", meta); return { ok: true, job: null, why: "gate_" + out.gate };
  }
  meta.lastAt = now; meta.lastPage = page; meta.dayCount = (meta.dayCount || 0) + 1; meta.soonLast = soon; if (soon) meta.soonAsked = now; meta.tried = Object.assign({}, meta.tried); if (!soon) meta.tried[page] = now;
  let body = null; try { body = out.text ? JSON.parse(out.text) : null; } catch (_e) { body = null; }
  const biz = body && body.bizCode != null ? Number(body.bizCode) : null;
  const limited = out.status === 429 || biz === 19411 || /rate limit exceeded/i.test(String(out.text || ""));
  if (limited) {
    meta.pauseMs = Math.min(IHS_PAUSE_MAX_MS, meta.pauseMs ? meta.pauseMs * 2 : IHS_PAUSE0_MS); meta.pausedUntil = now + meta.pauseMs; meta.limitedTotal = (meta.limitedTotal || 0) + 1; meta.lastLimitAt = now; meta.lastErr = "rate_limited";
    meta.log.push({ at: now, page: page, status: out.status, biz: biz, limited: true }); await put("meta.json", meta); return { ok: false, job: "snapshot", error: "rate_limited" };
  }
  const list = body && body.data && (Array.isArray(body.data) ? body.data : body.data.tournaments), broken = !Array.isArray(list) ? "no_list" : list.some(function (t) { return !t || typeof t !== "object" || t.events != null && !Array.isArray(t.events); }) ? "broken_list" : page === 1 && !ihsRawCount(body) && Number(body.data.totalNum) > 0 ? "empty_but_total" : "";
  if (!body || (biz !== null && biz !== 10000) || !body.data || broken) {
    meta.lastErr = out.error || (body && body.data && (biz === null || biz === 10000) && broken) || ("http_" + out.status + (biz != null ? "_biz_" + biz : "")); meta.lastErrBody = String(out.text || "").slice(0, 300);
    meta.log.push({ at: now, page: page, status: out.status, biz: biz, error: meta.lastErr }); await put("meta.json", meta); return { ok: false, job: "snapshot", error: meta.lastErr };
  }
  meta.pauseMs = 0; meta.pausedUntil = 0; meta.lastErr = null; meta.lastOkAt = now;
  let merged = null;
  try {
    const known = soon ? (snap.events || []).filter(function (e) { return e.estimateStartTime > now && e.estimateStartTime < now + (meta.soon && meta.soon.h || 6) * 3600e3; }).length : 0, answer = soon ? soonAnswer(meta, out.text, body.data.totalNum, IHS_PAGE, known, now) : null;
    if (answer && answer.kind === "page") { page = 1; meta.tried[1] = now; } /* what came is the first page: it is kept as that */
    if (answer && answer.kind === "none") merged = Object.assign({}, snap, { soonAt: now }); /* nothing came: nothing is taken off */
    else merged = page === SOON ? ihsMergeSoon(snap, body, answer, now) : ihsMerge(snap, body, page, now, IHS_PAGE);
    const files = ihsFiles(merged, now);
    meta.log.push({ at: now, page: page, status: out.status, rows: ihsRawCount(body), n: merged.n, nPages: merged.nPages });
    await put("snap.json", merged);
    await Promise.all(Object.keys(files).map(function (k) { return put(k, files[k]); }));
    meta.listPages = files["index.json"].pages;
  } catch (e) { /* the page was read, but not kept: it is written down, so the next run goes on */
    meta.lastErr = "not_kept: " + String(e && e.message || e).slice(0, 160); meta.log.push({ at: now, page: page, status: out.status, error: meta.lastErr });
    await put("meta.json", meta); return { ok: false, job: "snapshot", page: page, error: meta.lastErr };
  }
  await put("meta.json", meta);
  return { ok: true, job: "snapshot", page: page, n: merged.n, read: { text: out.text, page: page === SOON ? SOON_PIECE : page, at: now } };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsRead: owner order, do not change. */
async function ihsRead(env, k) { try { const o = await env.BRAIN_BUCKET.get(IHS_PREFIX + k); return o ? JSON.parse(await o.text()) : null; } catch (_e) { return null; } }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsStatusRoute: owner order, do not change. */
async function ihsStatusRoute(env, url) {
  const idx = await ihsRead(env, "index.json"), meta = (await ihsRead(env, "meta.json")) || {}, now = Date.now();
  const body = { ok: true, provider: "sportybet-snapshot", sport: IHS_SPORT, askedMarkets: IHS_MARKETS, snapshot: idx ? Object.assign({ ageMs: now - Number(idx.at || 0) }, idx) : null,
    lastAt: meta.lastAt || null, lastOkAt: meta.lastOkAt || null, lastErr: meta.lastErr || null, lastErrBody: meta.lastErrBody || null, pausedUntil: meta.pausedUntil || 0, limitedTotal: meta.limitedTotal || 0,
    today: meta.dayCount || 0, dailyCap: IHS_DAILY_CAP, lastGateWait: meta.lastGateWait || null, log: meta.log || [] };
  const id = url.searchParams.get("id");
  if (id) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(id); const all = m ? await ihsRead(env, "ev-" + ihsBucket(m[1]) + ".json") : null; body.event = all ? all["sr:match:" + m[1]] || null : null; }
  if (url.searchParams.get("list") === "1") { const snap = await ihsRead(env, "snap.json"); body.events = (snap && snap.events || []).map(function (e) { return { id: e.eventId, home: e.homeTeamName, away: e.awayTeamName, start: e.estimateStartTime, league: e.__tcat + " - " + e.__tn, pg: e.pg }; }); }
  return bbSportyJson(body, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */

/* Design: a game saved under an older number is matched to its SportyBet number by its teams and start, so it can be booked. */
var SRM_STOP = { basket: 1, basketball: 1, basquete: 1, basquet: 1, baloncesto: 1, pallacanestro: 1, bc: 1, bk: 1, kk: 1, cb: 1, cd: 1, club: 1, the: 1, de: 1, del: 1, da: 1, do: 1, la: 1, le: 1, fc: 1, sc: 1, ac: 1, as: 1, ca: 1, ec: 1, sk: 1, ks: 1, mks: 1, hc: 1, ehc: 1, hk: 1, team: 1, university: 1, univ: 1, of: 1, and: 1, sport: 1, sports: 1, sportiva: 0, ice: 1, hockey: 1 };
var SRM_GENERIC = { state: 1, st: 1, saint: 1, sankt: 1, san: 1, santa: 1, santo: 1, sao: 1, los: 1, las: 1, el: 1, new: 1, city: 1, north: 1, south: 1, east: 1, west: 1, central: 1, northern: 1, southern: 1, eastern: 1, western: 1, upper: 1, lower: 1, united: 1, real: 1, sporting: 1, athletic: 1, atletico: 1, atletica: 1, tech: 1, am: 1, college: 1, academy: 1, akademija: 1, academia: 1, cal: 1, union: 1, unione: 1, sportiva: 1, polisportiva: 1, women: 1, ladies: 1, jr: 1, ii: 1, iii: 1, b: 1, a: 1, m: 1, u: 1, uni: 1, uc: 1 };
/* LOCKED INPUT srmNorm: owner order, do not change. */
/* letters that do not come apart into a letter and an accent */
var SRM_LETTERS = { "ł": "l", "ø": "o", "đ": "d", "ð": "d", "æ": "ae", "œ": "oe", "ß": "ss", "þ": "th", "ı": "i" };
function srmNorm(s) { return String(s || "").toLowerCase().replace(/[łøđðæœßþı]/g, function (c) { return SRM_LETTERS[c]; }).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim(); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmWomen: owner order, do not change. */
function srmWomen(s) { return /\(w\)|\bwomen\b|\bwomens\b|\bfemenin|\bfeminin|\bladies\b|(^|\s)w$/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmYouth: owner order, do not change. */
function srmYouth(s) { var m = /\bu\s?-?(\d{2})\b/i.exec(String(s || "")); return m ? m[1] : ""; }
/* END LOCKED INPUT */
/* LOCKED INPUT srmReserve: owner order, do not change. */
function srmReserve(s) { return /(\s|^)(b|ii|2|res|reserves?|jun|juniors?)$/i.test(srmNorm(String(s || "").replace(/\(w\)/ig, " "))) || /ii/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmToks: owner order, do not change. */
function srmToks(s) { return srmNorm(String(s || "").replace(/\(w\)/ig, " ")).split(" ").filter(function (t) { return t && !SRM_STOP[t] && !/^u\d{2}$/.test(t) && t !== "w"; }); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmSim: owner order, do not change. */
function srmSim(x, y) {
  if (x === y) return 1; if (x.length < 5 || y.length < 5) return 0;
  var m = x.length, n = y.length, d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 0; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  return 1 - d[m][n] / Math.max(m, n);
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmLike: owner order, do not change. */
function srmLike(x, y) { return x === y || srmSim(x, y) >= 0.8 || (Math.min(x.length, y.length) >= 6 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmTeamScore: owner order, do not change. */
function srmTeamScore(cb, t, gw) {
  if (!t) return 0;
  var names = [t.name, t.mediumname, t.name && t.nickname ? t.name + " " + t.nickname : ""].filter(Boolean);
  if (srmWomen(cb) !== (gw === true || names.some(srmWomen))) return 0;
  if (srmYouth(cb) !== (srmYouth(t.name) || srmYouth(t.mediumname))) return 0;
  if (srmReserve(cb) !== names.some(srmReserve)) return 0;
  var a = srmToks(cb), ac = a.join(""), best = 0;
  if (!a.length) return 0;
  names.forEach(function (n) {
    var b = srmToks(n), bc = b.join("");
    if (!b.length) return;
    if (ac === bc) { best = Math.max(best, 1); return; }
    var adc = a.filter(function (x) { return !SRM_GENERIC[x]; }).join(""), bdc = b.filter(function (x) { return !SRM_GENERIC[x]; }).join("");
    if (Math.min(adc.length, bdc.length) >= 5 && (ac.indexOf(bc) >= 0 || bc.indexOf(ac) >= 0)) best = Math.max(best, 0.9);
    var ad = a.filter(function (x) { return !SRM_GENERIC[x]; }), bd = b.filter(function (x) { return !SRM_GENERIC[x]; });
    var shared = ad.filter(function (x) { return x.length >= 3 && bd.indexOf(x) >= 0; }).length, apart = false;
    if (shared && ad.length && bd.length && shared / Math.min(ad.length, bd.length) >= 0.5) {
      var aOnly = ad.filter(function (x) { return bd.indexOf(x) < 0; }), bOnly = bd.filter(function (x) { return ad.indexOf(x) < 0; });
      var plain = function (l, o) { return l.filter(function (x) { return SRM_GENERIC[x] && x.length >= 4 && o.indexOf(x) < 0; }); };
      if (!aOnly.length && bOnly.length && plain(a, b).length) { aOnly = plain(a, b); apart = true; }
      if (!bOnly.length && aOnly.length && plain(b, a).length) { bOnly = plain(b, a); apart = true; }
      var clash = aOnly.length && bOnly.length && !aOnly.some(function (x) { return bOnly.some(function (y) { return srmLike(x, y); }); });
      best = Math.max(best, clash ? (shared >= 2 ? 0.7 : 0.55) : 0.8);
    }
    var pre = ad.length && bd.length && ad.every(function (x) { return x.length < 4 || bd.some(function (y) { return srmLike(x, y); }); }) && bd.some(function (y) { return y.length >= 4 && ad.some(function (x) { return srmLike(x, y); }); });
    if (pre && !apart) best = Math.max(best, 0.65);
  });
  var ab = String(t.abbr || "").toLowerCase();
  if (ab && ab.length >= 3 && srmNorm(cb).split(" ")[0] === ab) {
    var all = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" ")), word = function (x) { return x !== ab && x.length >= 4 && !SRM_GENERIC[x]; };
    var own = srmToks(cb).filter(word), theirs = all.filter(word);
    if (!own.length || own.some(function (x) { return theirs.some(function (y) { return srmLike(x, y); }); }) || ab.length >= 4 && all.indexOf(ab) < 0) best = Math.max(best, 0.75);
  }
  /* the club name is known and the other name has an own word that fits none of its words: two different teams */
  if (best < 1 && t.nickname) {
    var words = function (l) { return l.filter(function (x) { return x.length >= 4 && !SRM_GENERIC[x] && x !== ab; }); }, mine = words(srmToks(cb)), full = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" "));
    if (mine.length && !mine.some(function (x) { return full.some(function (y) { return srmLike(x, y); }); })) best = Math.min(best, 0.55);
  }
  return best;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmFind: owner order, do not change. */
function srmFind(games, home, away, startMs) {
  var t = Number(startMs) / 1000, c = [], seen = {};
  (games || []).forEach(function (g) {
    if (!g || seen[g._id]) return; seen[g._id] = 1;
    var dt = Math.abs(Number(g._dt && g._dt.uts) - t);
    if (!(dt <= 3 * 3600)) return;
    var h = srmTeamScore(home, g.teams && g.teams.home, g.__w), a = srmTeamScore(away, g.teams && g.teams.away, g.__w);
    if (h >= 0.65 && a >= 0.65) c.push({ id: String(g._id), score: h + a - dt / 36000, h: h, a: a });
  });
  if (!c.length) return null;
  c.sort(function (x, y) { return y.score - x.score; });
  if (c.length > 1 && c[0].score - c[1].score < 0.3) return null;
  return c[0];
}
/* END LOCKED INPUT */


/* LOCKED INPUT srmFlatten: owner order, do not change. */
function srmFlatten(js) {
  var out = [];
  try {
    var list = function (x) { return Array.isArray(x) ? x.filter(function (y) { return y && typeof y === "object"; }) : []; }; /* a broken country, league or game is left out, the others stay */
    list(js.doc[0].data.sport.realcategories).forEach(function (c) { list(c.tournaments).forEach(function (t) { var w = /women|womens|femenin|feminin|ladies|\bw\b/i.test(String(t.name || "")); list(t.matches).forEach(function (m) { if (m.teams && m.teams.home && m.teams.away && m._id) { m.__w = w; out.push(m); } }); }); });
  } catch (_e) {}
  return out;
}
/* END LOCKED INPUT */

var SRID_PREFIX = "srid/v1/", SRID_DAY_TTL_MS = 3 * 3600e3, SRID_MEM = {};
/* LOCKED INPUT sridCompact: owner order, do not change. */
function sridCompact(js) {
  return srmFlatten(js).map(function (g) {
    const t = function (x) { x = x || {}; return { name: x.name || "", mediumname: x.mediumname || "", nickname: x.nickname || "", abbr: x.abbr || "" }; };
    return { _id: g._id, _dt: { uts: Number(g._dt && g._dt.uts) || 0 }, __w: !!g.__w, teams: { home: t(g.teams.home), away: t(g.teams.away) } };
  });
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridDay: owner order, do not change. */
async function sridDay(env, sport, date, maxAgeMs) {
  const key = sport + "-" + date, now = Date.now(), mem = SRID_MEM[key];
  const old = maxAgeMs > 0 ? maxAgeMs : SRID_DAY_TTL_MS;
  if (mem && now - mem.at < 10 * 60e3 && !(maxAgeMs > 0 && now - Number(mem.read || 0) >= old)) return mem.games;
  let stored = null;
  try { const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get(SRID_PREFIX + "day-" + key + ".json") : null; stored = o ? JSON.parse(await o.text()) : null; } catch (_e) { stored = null; }
  if (stored && Array.isArray(stored.games) && now - Number(stored.at || 0) < old) { SRID_MEM[key] = { at: now, read: Number(stored.at) || 0, games: stored.games }; return stored.games; }
  try {
    const r = await fetch(SB_SR_GISMO_BASE + "sport_matches/" + sport + "/" + date + "/1", { headers: { Accept: "application/json" } } );
    if (r.ok) {
      const games = sridCompact(await r.json());
      if (games.length) {
        try { await env.BRAIN_BUCKET.put(SRID_PREFIX + "day-" + key + ".json", JSON.stringify({ at: now, games: games }), { httpMetadata: { contentType: "application/json" } }); } catch (_p) {}
        SRID_MEM[key] = { at: now, read: now, games: games }; return games;
      }
    }
  } catch (_f) {}
  const g = stored && Array.isArray(stored.games) ? stored.games : [];
  SRID_MEM[key] = { at: now - 9 * 60e3, games: g };
  return g;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridResolve: owner order, do not change. */
async function sridResolve(env, sport, home, away, startMs, maxAgeMs) {
  startMs = Number(startMs);
  if (!(startMs > 0) || !home || !away) return null;
  const d = new Date(startMs), day = d.toISOString().slice(0, 10), dates = [day], h = d.getUTCHours();
  if (h < 3) dates.push(new Date(startMs - 86400e3).toISOString().slice(0, 10));
  if (h >= 21) dates.push(new Date(startMs + 86400e3).toISOString().slice(0, 10));
  let games = [];
  for (const dt of dates) games = games.concat(await sridDay(env, sport, dt, maxAgeMs));
  const r = srmFind(games, home, away, startMs);
  return r ? "sr:match:" + r.id : null;
}
/* END LOCKED INPUT */
var SRID_SPORT = "4";
var SRID_MAP_KEY = "srid/v1/cbmap.json", SRID_MAP_MEM = null, SRID_MISS_RETRY_MS = 45 * 60e3;
/* LOCKED INPUT srIdNum: owner order, do not change. */
function srIdNum(id) { const m = /(\d{1,12})$/.exec(String(id || "")); return m ? m[1] : ""; }
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapLoad: owner order, do not change. */
async function sridMapLoad(env, maxAgeMs) {
  const now = Date.now();
  if (SRID_MAP_MEM && now - SRID_MAP_MEM.loadedAt < (maxAgeMs == null ? 60e3 : maxAgeMs)) return SRID_MAP_MEM;
  let map = {};
  let bad = false; try { const js = env && env.BRAIN_BUCKET ? await ihReadJson(env.BRAIN_BUCKET, SRID_MAP_KEY) : null; if (js && js.map && typeof js.map === "object") map = js.map; } catch (_e) { bad = true; }
  if (SRID_MAP_MEM && SRID_MAP_MEM.map) for (const k of Object.keys(SRID_MAP_MEM.map)) { const a = SRID_MAP_MEM.map[k], b = map[k]; if (!b || Number(a.at) > Number(b.at)) map[k] = a; }
  SRID_MAP_MEM = { loadedAt: bad ? 0 : now, map: map, rev: null, bad: bad };
  return SRID_MAP_MEM;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapGet: owner order, do not change. */
function sridMapGet(M, cbId) { const v = M && M.map[srIdNum(cbId)]; if (!v) return undefined; if (v.sb) return v.sb; return Date.now() - Number(v.at || 0) < SRID_MISS_RETRY_MS ? null : undefined; }
/* END LOCKED INPUT */
/* the numbers the page knows the boxes by, as the bookmakers write them */
var IH_BOOK_MARKET = { "225": "18", "227": "19", "228": "20", "219": "406", "223": "410" };
/* Design: a leg marked sr carries the game's Sportradar id, which is SportyBet's own id, so nothing has to be looked up */
const IH_BOOK_OUTCOME = { "410": { "1": "1714", "2": "1715" }, "406": { "1": "4", "2": "5" } };
async function ihBookTranslated(request, env) {
  /* Design: a selection may carry the names and the start of its game. A number that is not SportyBet's own (one from before 30 December 2026) is then found by them, and never sent to SportyBet as it is:
     SportyBet refuses the whole slip for one such number. */
  const byTeams = function (s) { const start = Number(s && s.start), h = String(s && s.home || ""), a = String(s && s.away || ""); return h && a && start > 0 ? sridResolve(env, SRID_SPORT, h, a, start, 10 * 60e3).catch(function () { return null; }) : null; };
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return bbSportyBookRoute(request, env);
  let body = null; const slip = await readSlip(request, 65536).catch(function () { return ""; }); if (slip === null) return bbBookJson({ error: "body_too_large" }, 413);
  request = new Request(request.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: slip });
  try { body = JSON.parse(slip); } catch (_e) { return bbSportyBookRoute(request, env); }
  if (!body || !Array.isArray(body.selections) || body.selections.length > MAX_BOOK_SELECTIONS) return bbSportyBookRoute(request, env);
  const keep = [], dropped = [], cache = {}; let changed = 0;
  for (const sel0 of body.selections) {
    const sel = Object.assign({}, sel0); if ("home" in sel || "away" in sel || "start" in sel) { delete sel.home; delete sel.away; delete sel.start; changed++; }
    if (IH_BOOK_MARKET[String(sel.marketId)]) { sel.marketId = IH_BOOK_MARKET[String(sel.marketId)]; changed++; }
    const oc = (IH_BOOK_OUTCOME[String(sel.marketId)] || {})[String(sel.outcomeId)]; if (oc) { sel.outcomeId = oc; changed++; }
    if ("sr" in sel) { const own = sel.sr === true; delete sel.sr; changed++; if (own) { keep.push(sel); continue; } }
    const m = /(\d{1,12})$/.exec(String(sel.eventId || ""));
    if (!m) { keep.push(sel); continue; }
    const id = m[1];
    if (!(id in cache)) {
      /* a number of the three bookmakers goes as it is; an older number of the same game is changed into it; else the game is found by its teams. The numbers a game was saved under before
         30 December 2026 lie under 50 million: SportyBet does not know them, and refuses the whole slip for one of them */
      const known = (await ihGames(env).catch(function () { return { games: [] }; })).games.some(function (g) { return g.id === id; }), other = known ? "" : sridMapGet(await sridMapLoad(env).catch(function () { return null; }), id);
      const to = known ? "keep" : other ? other : await byTeams(sel0) || (Number(id) < 5e7 ? "drop" : "keep");
      cache[id] = to;
    }
    if (cache[id] === "keep") keep.push(sel);
    else if (cache[id] === "drop") dropped.push({ eventId: String(sel.eventId), reason: "no SportyBet number found for this game" });
    else { sel.eventId = cache[id]; keep.push(sel); changed++; }
  }
  if (!keep.length) return bbSportyJson({ ok: false, error: "no_sportybet_id", detail: "None of these games has a SportyBet id yet.", dropped: dropped }, 422, BB_SPORTY_CORS);
  /* what SportyBet said is kept, so a refusal can be explained (worker/book-log.js); our own queue's no is not SportyBet's */
  const note = async function (res) { try { const said = await res.clone().json(); if (said && (said.ok === true || said.bizCode != null)) await bookNote(env.BRAIN_BUCKET, "ih-books/v1/book-log.json", keep, said); } catch (_n) {} return res; };
  if (!changed && !dropped.length) return note(await bbSportyBookRoute(request, env));
  const res = await note(await bbSportyBookRoute(new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(Object.assign({}, body, { selections: keep })) }), env));
  try { const js = await res.clone().json(); js.dropped = dropped; js.translated = changed; const h = new Headers(res.headers); h.delete("Content-Length"); return new Response(JSON.stringify(js), { status: res.status, headers: h }); } catch (_e) { return res; }
}

/* LOCKED INPUT ihsReadAt: owner order, do not change. */
function ihsReadAt(idx, e) { return Number(e && e.pgAt) || Number(idx && idx.pageAt && e && idx.pageAt[e.pg]) || Number(idx && idx.at) || 0; }
/* END LOCKED INPUT */
var IH_OWN_PAGE_RE = /^https:\/\/(([a-z0-9-]+\.)?thebetceo-(basketball|ice-hockey|american-football|tennis|baseball|football)\.pages\.dev|bitplugceo\.github\.io)$|^http:\/\/127\.0\.0\.1(:\d+)?$/; /* 127.0.0.1: the hourly robots open the page on their own machine */
function ihOwnPagesOnly(request, res) {
  const from = request.headers.get("Origin");
  if (!from || res.headers.get("Access-Control-Allow-Origin") !== "*") return res;
  const own = IH_OWN_PAGE_RE.test(from) || from === new URL(request.url).origin;
  const put = (r) => { if (own) r.headers.set("Access-Control-Allow-Origin", from); else r.headers.delete("Access-Control-Allow-Origin"); r.headers.append("Vary", "Origin"); return r; };
  try { return put(res); } catch (_e) { return put(new Response(res.body, res)); } /* an answer handed on as it came can not be changed in place */
}
var worker_v3_default = {
  async scheduled(controller, env, ctx) {
    /* Design: Bangbet and Superbet are read (worker/books.js) after everything else of this run; what they answered goes to the line recorder too */
    const last = booksLast(ctx); ctx = last.ctx;
    try { await sbGateCall(env, { op: "ensurealarm" }); } catch (_e) {}
    /* Design: The line recorder works on its own: it puts away the page SportyBet has just answered with. */
    try { ctx.waitUntil(ihsRefresh(env).then(function (r) { return linesPage(env.BRAIN_BUCKET, r && r.read).then(function () { var input = r && r.read ? ihEvidence2SportyInput(r.read) : null; return input ? ihEvidence2Tick(env, input, Date.now()) : null; }); }).catch(function () { return null; })); } catch (_e) {}
    try { ctx.waitUntil(pushWatchTick(env, IH_PUSH_CFG).catch(function () { return null; })); } catch (_e) {}
    try { if (new Date(controller && controller.scheduledTime || Date.now()).getUTCMinutes() < 5) ctx.waitUntil(ihAdvRetireTick(env).catch(function () { return null; })); } catch (_e) {}
    try { last.run(env.BRAIN_BUCKET, Date.now(), function (got) { return linesBooks(env.BRAIN_BUCKET, got, Date.now()).then(function () { return ihEvidence2Tick(env, { copies: got.map(function (x) { return x[0]; }), fixtures: got.map(function (x) { var k = x[0] || {}, g = x[1] || {}; return { id: k.id, start: k.start || g.at, league: k.league || g.l, cat: g.c || "", tid: g.t || "", home: k.home || g.h, away: k.away || g.a, hid: g.hi || "", aid: g.ai || "" }; }) }, Date.now()); }); }); } catch (_b) {}
  },
  async fetch(request, env, ctx) {
    { const _mu = new URL(request.url); if (_mu.pathname.startsWith("/app-mirror/")) return await appMirrorRoute(request, _mu, "/TheBetCeo-Ice-Hockey/", "/TheBetCeo-Ice-Hockey-/"); }
    try {
      return ihOwnPagesOnly(request, await worker_v3_default._fetchInner(request, env, ctx));
    } catch (e) {
      return ihOwnPagesOnly(request, new Response(JSON.stringify({ ok: false, error: "worker_exception", detail: String(e && e.message || e).slice(0, 200) }), {
        status: 500,
        headers: Object.assign({ "Content-Type": "application/json" }, CORS_HEADERS, { "Cache-Control": "no-store" })
      }));
    }
  },
  async _fetchInner(request, env, ctx) {
    { const _rn = await pushRenew(request, new URL(request.url), env); if (_rn) return _rn; } /* a phone with a new address: tells it with the app closed, proves itself with its old one */
    { const _lockGate = await ihLockGate(request, env); if (_lockGate.response) return _lockGate.response; request = _lockGate.request; }
    { const _pu = new URL(request.url); const _pr = await pushRoute(request, _pu, env, IH_PUSH_CFG); if (_pr) return _pr; }
    const url = new URL(request.url);
    if (url.pathname.startsWith("/bb/")) return jsonResponse({ ok: false, error: "gone", reason: "the ice hockey worker has no basketball routes" }, 410);
    if (url.pathname === "/ih/gate") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
      return jsonResponse(await sbSharedGateStatus(env), 200);
    }
    if (url.pathname === "/ih/fast") return ihFastRoute(request, url, env);
    if (url.pathname === "/ih/adv") return ihAdvRoute(request, url, env);
    if (url.pathname === "/ih/ratings") return ihRatingsRoute(request, url, env);
    if (url.pathname === "/sporty/snapshot-status") return ihsStatusRoute(env, url);
    if (url.pathname === "/ih/health") return jsonResponse({ ok: true, worker: "ice-hockey", caps: { learner: false, learnSync: true, fast: true, book: true, usage: true } }, 200);
    if (url.pathname === "/usage/v1") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
      return ihUsageRoute(env);
    }
    if (url.pathname === "/sporty/find" || url.pathname === "/sporty/health") return jsonResponse({ ok: false, error: "not_found" }, 404);
    if (url.pathname === "/sporty/list" || url.pathname === "/sporty/event" || url.pathname === "/sporty/events" || url.pathname === "/sporty/book" || url.pathname === "/sporty/booking" || url.pathname === "/sporty/cache-status") {
      const _sporty = await bbSportyRoute(request, url, env, ctx);
      if (_sporty) return _sporty;
    }
    if (url.pathname === "/sporty/live") {
      /* Design: There is no live feed; tracked picks settle from Sportradar. */
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({}, LIVE_CORS, LIVE_NO_STORE) });
      return liveJson({ ok: false, error: "disabled", reason: "live scores no longer come from SportyBet (shared SportyBet queue with the table tennis engine); tracked picks settle from Sportradar", games: [] }, 410);
    }
    if (url.pathname === "/maintenance/v1")
      return await bbMaintRoute(request, env);
    if (url.pathname === "/inventory/v1")
      return await bbInventoryRoute(request, env);
    if (url.pathname === "/diag" && request.method === "GET") {
      const out = { ok: true, at: Date.now(), worker: "ih-v1.0.0-basketball-parity-port" };
      const listP = env.BRAIN_BUCKET && env.BRAIN_BUCKET.list ? env.BRAIN_BUCKET.list({ prefix: SB_CACHE_PREFIX, limit: 1000 }).then(function (l) { return { entries: ((l && l.objects) || []).length, more: !!(l && l.truncated) }; }).catch(function (e) { return { error: String(e && e.message || e) }; }) : Promise.resolve({ error: "no_bucket" });
      try { out.sharedGate = await sbSharedGateStatus(env); } catch (e) { out.sharedGate = { error: String(e && e.message || e) }; }
      try {
        const g = await sbGateCall(env, { op: "diag" });
        out.repair = g.repair || null;
        out.settle = g.settle || null;
      } catch (e) { out.repair = { error: String(e && e.message || e) }; }
      try { out.cache = await listP; } catch (e) { out.cache = { error: String(e && e.message || e) }; }
      return jsonResponse(out, 200, { "Cache-Control": "no-store" });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS }); /* an answer without a text may not be given one, not even an empty one */
    }
    if (url.pathname.startsWith("/cloud-sync/v3/")) {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey)
        return tk3Err(400, "missing_user");
      const _frozenTk3 = await bbMaintGate(env, "tracker_sync");
      if (_frozenTk3) return _frozenTk3;
      const sub = url.pathname.slice("/cloud-sync/v3/".length);
      if (request.method === "GET")
        return tk3HandleGet(env, userKey, sub, url);
      if (request.method === "POST" && sub === "delta")
        return tk3HandleDelta(request, env, userKey);
      return tk3Err(405, "method_not_allowed");
    }
    if (url.pathname === "/evidence/v1/report" || url.pathname === "/evidence/v1/promotions")
      return await bbEvidenceRoute(request, env, url);
    if (url.pathname === "/evidence/v1/base")
      return await ihEvidenceBaseRoute(request, env, url);
    if (url.pathname.startsWith("/evidence/v2/"))
      return await ihEvidence2Route(request, env, url);
    if (url.pathname.startsWith("/learn-sync/v1/"))
      return await ihLearnRoute(request, env, url, ctx);
    if (url.pathname.startsWith("/lock/v1/"))
      return await bbLockRoute(request, env, url);
    if (url.pathname === "/purge/v1")
      return await bbPurgeV1Route(request, env);
    if (url.pathname === "/cloud-sync") {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey) {
        return jsonResponse(
          { ok: false, error: "Missing or invalid X-Engine-User header" },
          400,
          TRACKER_NO_STORE_HEADERS
        );
      }
      const _frozenTk3Legacy = await bbMaintGate(env, "tracker_sync_legacy");
      if (_frozenTk3Legacy) return _frozenTk3Legacy;
      if (request.method === "GET") {
        return tk3LegacyGet(env, userKey);
      }
      if (request.method === "POST") {
        const _m = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(tk3Key(userKey, "m"), { type: "stream" });
        if (_m) {
          try {
            await _m.cancel();
          } catch (_) {
          }
          return jsonResponse({ ok: false, error: "tracker_upgraded_v3", detail: "This app version is out of date. Reload the latest app to sync." }, 409, TRACKER_NO_STORE_HEADERS);
        }
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400, TRACKER_NO_STORE_HEADERS);
        }
        let state;
        try {
          state = await writeTrackerState(env, userKey, body);
        } catch (_eW) {
          if (String(_eW && _eW.message || _eW) === "tk3_write_conflict")
            return jsonResponse({ ok: false, error: "tk3_write_conflict", retryable: true }, 503, TRACKER_NO_STORE_HEADERS);
          throw _eW;
        }
        return jsonResponse({ ok: true, state }, 200, TRACKER_NO_STORE_HEADERS);
      }
      return jsonResponse({ ok: false, error: "Method not allowed" }, 405, TRACKER_NO_STORE_HEADERS);
    }
    const target = url.searchParams.get("url");
    if (!target) {
      return textResponse("Missing url param", 400);
    }
    if (request.method !== "GET" || (url.pathname !== "/" && url.pathname !== "/bb/c")) return textResponse("not found", 404);
    const proxyConfig = getAllowedProxyConfig(target);
    if (!proxyConfig) {
      return textResponse("Blocked target host", 403);
    }
    try {
      const _ck = sbSrGetCacheKey(target);
      if (_ck) {
        try {
          const _c = await env.BRAIN_BUCKET.get(_ck.key);
          if (_c) {
            const _age = Date.now() - (Number(_c.customMetadata && _c.customMetadata.at) || 0);
            if (_age >= 0 && _age < _ck.ttl) {
              return new Response(await _c.text(), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": (_c.customMetadata && _c.customMetadata.ct) || "application/json; charset=utf-8", "X-Sr-Cache": "hit", "X-Sr-Cache-Age": String(Math.round(_age / 1000)) } });
            }
          }
        } catch (_e) {}
      }
      const upstream = await fetch(target, {
        signal: AbortSignal.timeout(10000),
        method: "GET",
        headers: { Accept: "application/json, text/plain, */*" }
      });
      const data = await upstream.text();
      const contentType = upstream.headers.get("content-type") || "application/json; charset=utf-8";
      if (_ck && upstream.status === 200 && !/"event"\s*:\s*"exception"/.test(data)) {
        let good = false; try { good = Array.isArray(JSON.parse(data).doc); } catch (_e) {}
        if (good) try { await env.BRAIN_BUCKET.put(_ck.key, data, { customMetadata: { at: String(Date.now()), ct: contentType } }); } catch (_e) {}
      }
      return new Response(data, {
        status: upstream.status,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": contentType,
          "X-Sr-Cache": _ck ? "miss" : "bypass"
        }
      });
    } catch (err) {
      return textResponse(String(err?.message || "Proxy fetch failed"), 500);
    }
  }
};
export {
  worker_v3_default as default, srmFind, srmTeamScore
};

/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
/* Design: GitHub sends no visitor on from the page address of a renamed repository. An app that was put on the home screen under the old name gets its new versions here, from the new
   address; before is the old one, asked only while the new one does not have the file. */
async function appMirrorRoute(request, url, repoPath, before) {
  if (!url.pathname.startsWith("/app-mirror/")) return null;
  const H = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", "X-App-Mirror": "1" };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({ "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "*" }, H) });
  if (request.method !== "GET") return new Response("method not allowed", { status: 405, headers: H });
  let rel = null; try { rel = decodeURIComponent(url.pathname.slice("/app-mirror/".length)); } catch (_e) { return new Response("bad path", { status: 400, headers: H }); }
  if (!/^[A-Za-z0-9._\/-]{0,200}$/.test(rel) || rel.indexOf("..") >= 0 || rel.indexOf("//") >= 0) return new Response("bad path", { status: 400, headers: H });
  const file = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
  const ext = (/\.([a-z0-9]+)$/i.exec(file) || [])[1] || "";
  if (!Object.prototype.hasOwnProperty.call(APP_MIRROR_TYPES, ext.toLowerCase())) return new Response("not served", { status: 404, headers: H });
  let r;
  const get = (from) => fetch(APP_MIRROR_ORIGIN + from + file, { signal: AbortSignal.timeout(15000), cf: { cacheTtl: 20, cacheEverything: true } });
  try { r = await get(repoPath).catch((x) => { if (before) return null; throw x; }); if (before && (!r || !r.ok)) { const old = await get(before).catch(() => null); if (old && old.ok || !r) r = old; } if (!r) throw new Error("no answer"); /* any trouble at the new address asks the old one */ }
  catch (_e) { return new Response("github unreachable", { status: 502, headers: H }); }
  if (!r.ok) return new Response("github " + r.status, { status: r.status === 404 ? 404 : 502, headers: H });
  const tag = String(r.headers.get("ETag") || "").replace(/^W\//, "");
  if (tag && url.searchParams.get("have") === tag) { try { await r.body.cancel(); } catch (_c) {} return new Response(null, { status: 204, headers: H }); }
  H["X-App-Tag"] = tag; H["Access-Control-Expose-Headers"] = "X-App-Tag";
  return new Response(r.body, { status: 200, headers: Object.assign({ "Content-Type": APP_MIRROR_TYPES[ext.toLowerCase()] }, H) });
}

/* Design: Notifications are sent by this worker as web push, so they arrive with the app closed. */
const PUSH_STATE_KEY = "push-v1/state.json";
const PUSH_HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const PUSH_MAX_SUBS = 6, PUSH_MAX_WATCH = 600, PUSH_SR_PER_TICK = 8, PUSH_RECHECK_MS = 10 * 60e3, PUSH_GIVE_UP_MS = 30 * 3600e3, PUSH_LATE_GIVE_UP_MS = 96 * 3600e3, PUSH_LATE_RECHECK_MS = 3600e3;
const PUSH_GISMO = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/match_info/";
function pushBucket(env) { return (env && (env.BRAIN_BUCKET || env.TT_BUCKET)) || null; }
function pushB64u(buf) { const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function pushUnb64u(str) { const s = String(str || "").replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(s + "===".slice((s.length + 3) % 4)); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
function pushCat() { const parts = Array.prototype.slice.call(arguments); const n = parts.reduce((s, p) => s + p.length, 0); const out = new Uint8Array(n); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; }); return out; }
const pushTxt = (s) => new TextEncoder().encode(s);
async function pushHmac(key, data) { const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, data)); }
async function pushLoad(env) {
  const b = pushBucket(env); const def = { v: 1, subs: [], watch: {}, done: {}, sentAt: 0, log: [] };
  if (!b) return def;
  const o = await b.get(PUSH_STATE_KEY); if (!o) return def;
  const text = await o.text(); let j = null; try { j = JSON.parse(text); } catch (_e) {}
  const whole = !!j && typeof j === "object" && !Array.isArray(j) && (j.subs === undefined || Array.isArray(j.subs)); Object.assign(def, whole ? j : j && typeof j === "object" && !Array.isArray(j) ? Object.assign({}, j, { subs: [] }) : {});
  /* only what can be used is taken; the rest is kept aside like a file that can not be read */
  def.subs = def.subs.filter((s) => s && typeof s === "object" && typeof s.endpoint === "string" && pushKeysOk(s)); ["log", "out", "gone"].forEach((k) => { if (!Array.isArray(def[k])) def[k] = []; }); def.out = def.out.filter((m) => m && m.id && m.msg && Array.isArray(m.had)); def.gone = def.gone.filter((s) => s && s.endpoint && s.auth && Date.now() - s.at < 30 * 864e5); ["watch", "done"].forEach((k) => { if (!def[k] || typeof def[k] !== "object" || Array.isArray(def[k])) def[k] = {}; });
  Object.defineProperty(def, "etag", { value: o.etag || "" }); if (!whole) Object.defineProperty(def, "raw", { value: text }); return def;
}
async function pushChange(env, change) {
  const b = pushBucket(env);
  for (let i = 0; i < 6; i++) {
    let st; try { st = await pushLoad(env); } catch (e) { if (i < 5) continue; throw e; } change(st); if (!b) return st;
    if (st.raw) { /* the bytes that can not be read are kept once, under a name made from them, before a new list takes their place */
      let h = 5381; for (let c = 0; c < st.raw.length; c++) h = ((h << 5) + h + st.raw.charCodeAt(c)) >>> 0;
      await b.put(PUSH_STATE_KEY + ":unreadable-" + h.toString(36), st.raw, { onlyIf: { etagDoesNotMatch: "*" } });
    }
    if (await b.put(PUSH_STATE_KEY, JSON.stringify(st), { httpMetadata: { contentType: "application/json" }, onlyIf: st.etag ? { etagMatches: st.etag } : { etagDoesNotMatch: "*" } })) return st;
  }
  throw new Error("push_state_busy");
}
/* the two halves of the stored key belong together, or it can sign nothing a phone accepts */
function pushKeysOk(s) { try { const p = pushUnb64u(s.keys.p256dh); return p.length === 65 && p[0] === 4 && pushUnb64u(s.keys.auth).length === 16; } catch (_e) { return false; } }
async function pushKeysUsable(s) { if (!pushKeysOk(s)) return false; try { await crypto.subtle.importKey("raw", pushUnb64u(s.keys.p256dh), { name: "ECDH", namedCurve: "P-256" }, false, []); return true; } catch (_e) { return false; } }
function pushPairOk(v) {
  try { if (!v || typeof v.pub !== "string" || !v.jwk || typeof v.jwk.d !== "string" || !v.jwk.d) return false; const p = pushUnb64u(v.pub); return p.length === 65 && p[0] === 4 && pushB64u(p.slice(1, 33)) === String(v.jwk.x) && pushB64u(p.slice(33)) === String(v.jwk.y); } catch (_e) { return false; }
}
async function pushPairWorks(v) {
  if (!pushPairOk(v)) return false;
  try {
    const how = { name: "ECDSA", namedCurve: "P-256" }, sign = { name: "ECDSA", hash: "SHA-256" }, word = pushTxt("test");
    const sig = await crypto.subtle.sign(sign, await crypto.subtle.importKey("jwk", v.jwk, how, false, ["sign"]), word);
    return await crypto.subtle.verify(sign, await crypto.subtle.importKey("raw", pushUnb64u(v.pub), how, false, ["verify"]), sig, word);
  } catch (_e) { return false; }
}
async function pushVapid(env, st) {
  const broken = await pushPairWorks(st.vapid) ? null : JSON.stringify(st.vapid || null); if (broken) st = Object.assign(st, { vapid: null });
  if (!pushPairOk(st.vapid)) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const made = { pub: pushB64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey), at: Date.now() };
    st.vapid = (await pushChange(env, (x) => { if (!pushPairOk(x.vapid) || JSON.stringify(x.vapid) === broken) x.vapid = made; })).vapid;
  }
  return st.vapid;
}
async function pushJwt(endpoint, vapid, subject) {
  const aud = new URL(endpoint).origin;
  const head = pushB64u(pushTxt(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = pushB64u(pushTxt(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey("jwk", vapid.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, pushTxt(head + "." + body));
  return head + "." + body + "." + pushB64u(sig);
}
async function pushEncrypt(p256dh, authSecret, plaintext, fixed) {
  const uaPub = pushUnb64u(p256dh), auth = pushUnb64u(authSecret);
  if (uaPub.length !== 65 || auth.length !== 16) throw new Error("bad subscription keys");
  const asKeys = fixed && fixed.asKeys ? fixed.asKeys : await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asKeys.privateKey, 256));
  const prkKey = await pushHmac(auth, ecdh);
  const ikm = await pushHmac(prkKey, pushCat(pushTxt("WebPush: info"), new Uint8Array([0]), uaPub, asPub, new Uint8Array([1])));
  const salt = fixed && fixed.salt ? fixed.salt : crypto.getRandomValues(new Uint8Array(16));
  const prk = await pushHmac(salt, ikm);
  const cek = (await pushHmac(prk, pushCat(pushTxt("Content-Encoding: aes128gcm"), new Uint8Array([0, 1])))).slice(0, 16);
  const nonce = (await pushHmac(prk, pushCat(pushTxt("Content-Encoding: nonce"), new Uint8Array([0, 1])))).slice(0, 12);
  const aes = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, pushCat(plaintext, new Uint8Array([2]))));
  const rs = 4096, head = new Uint8Array(21); head.set(salt, 0); head[16] = (rs >>> 24) & 255; head[17] = (rs >>> 16) & 255; head[18] = (rs >>> 8) & 255; head[19] = rs & 255; head[20] = asPub.length;
  return pushCat(head, asPub, ct);
}
async function pushSendOne(sub, msg, vapid, subject) {
  const body = await pushEncrypt(sub.keys.p256dh, sub.keys.auth, pushTxt(JSON.stringify(msg)));
  const jwt = await pushJwt(sub.endpoint, vapid, subject);
  const r = await fetch(sub.endpoint, { method: "POST", signal: AbortSignal.timeout(10000), headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high", Authorization: "vapid t=" + jwt + ", k=" + vapid.pub }, body: body });
  return r.status;
}
async function pushSendAll(env, st, cfg, msg, settled, skip) {
  const subs = Array.isArray(st.subs) ? st.subs : []; if (!subs.length) return { sent: 0, subs: 0 };
  const vapid = await pushVapid(env, st); const res = [], codes = new Map();
  for (const s of subs) {
    if (settled && s.off) continue;
    if (skip && skip.has(s.endpoint)) continue;
    let code = 0; try { code = await pushSendOne(s, msg, vapid, cfg.subject); } catch (e) { code = await pushKeysUsable(s) ? -1 : -2; }
    res.push(code); codes.set(s.endpoint, code);
  }
  if (!res.length) return { sent: 0, subs: subs.length }; /* every phone has this kind switched off: nothing was sent, so nothing is written down */
  const gone = (s) => codes.get(s.endpoint) === 404 || codes.get(s.endpoint) === 410 || codes.get(s.endpoint) === -2;
  try { await pushChange(env, (x) => {
    x.gone = (x.subs || []).filter(gone).map((s) => ({ endpoint: s.endpoint, auth: s.keys && s.keys.auth, off: !!s.off, at: Date.now() })).concat(x.gone || []).slice(0, 12); x.subs = (x.subs || []).filter((s) => !gone(s)).map((s) => codes.has(s.endpoint) ? Object.assign(s, { lastCode: codes.get(s.endpoint), lastAt: Date.now() }) : s); x.sentAt = Date.now();
    x.log = [{ at: Date.now(), title: String(msg.title || "").slice(0, 80), codes: res }].concat(Array.isArray(x.log) ? x.log : []).slice(0, 20);
  }); } catch (_log) { /* the messages are out, so the true number goes back even if the diary could not be written */ }
  return { sent: res.filter((c) => c >= 200 && c < 300).length, subs: subs.length, codes: res, by: codes };
}
const PUSH_ICON = { win: "✅", loss: "❌", push: "➖", void: "⚪", final: "🏁", off: "⏸" };
function pushSettledMessage(cfg, items) {
  items = (items || []).filter(Boolean); if (!items.length) return null;
  const line = (x) => (PUSH_ICON[x.st] || "") + " " + (x.pk || "pick") + (x.mt ? " · " + x.mt : "") + (x.sc ? " (" + x.sc + ")" : "");
  if (items.length === 1) {
    const x = items[0], word = { win: "WIN", loss: "LOSS", push: "PUSH", void: "VOID", final: "FINAL", off: "NOT PLAYED" }[x.st] || "";
    return { title: (PUSH_ICON[x.st] || "") + " " + word + " · " + (x.pk || cfg.name), body: (x.mt || "") + (x.sc ? " · " + x.sc : ""), tag: cfg.engine + "-settled-" + Date.now() };
  }
  const c = (k) => items.filter((x) => x.st === k).length;
  const parts = [["win", "✅"], ["loss", "❌"], ["push", "➖"], ["void", "⚪"], ["final", "🏁"], ["off", "⏸"]].filter(([k]) => c(k)).map(([k, ic]) => c(k) + " " + ic);
  const shown = items.slice(0, 5).map(line); if (items.length > 5) shown.push("… and " + (items.length - 5) + " more in Tracked Picks");
  return { title: cfg.name + " · " + items.length + " settled: " + parts.join(" "), body: shown.join("\n"), tag: cfg.engine + "-settled-" + Date.now() };
}
function pushCleanWatch(p) {
  if (!p || typeof p !== "object") return null;
  const k = String(p.k || "").slice(0, 160), ev = String(p.ev || ""), t = Number(p.t);
  const m = /^(?:sr:match:)?(\d{4,12})$/.exec(ev); if (!k || !m || !(t > 0) || t > Date.now() + 366 * 864e5) return null;
  const g = p.g && typeof p.g === "object" ? { s: ["sum", "home", "away", "hcap"].includes(p.g.s) ? p.g.s : "sum", p: p.g.p === "res" ? "res" : (Array.isArray(p.g.p) ? [...new Set(p.g.p.map(String))].filter((x) => /^p\d$/.test(x)).slice(0, 7) : []) } : null;
  const side = String(p.side || "").toLowerCase(), line = Number(p.line);
  const okSide = g && g.s === "hcap" ? side === "home" || side === "away" : side === "over" || side === "under";
  return { k, ev: m[1], t, pk: String(p.pk || "").slice(0, 60), mt: String(p.mt || "").slice(0, 80), side: okSide ? side : "", line: Number.isFinite(line) ? line : null, g: g && (g.p === "res" || g.p.length) && okSide && Number.isFinite(line) ? g : null };
}
async function pushSrFinal(id) {
  try {
    const r = await fetch(PUSH_GISMO + id, { signal: AbortSignal.timeout(10000), headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) return null; const j = await r.json(); const m = j && j.doc && j.doc[0] && j.doc[0].data && j.doc[0].data.match; return m && m.status ? m : null;
  } catch (_e) { return null; }
}
const PUSH_NEVER = /cancel|abandon|walkover|forfeit|\bvoid|no[ _-]?contest|not[ _-]?played|retired|disqualif/i, PUSH_LATER = /postpon|suspend|delay|interrupt/i;
function pushVerdict(w, m) {
  const pushScore = (v) => { return typeof v === "number" ? (Number.isFinite(v) && v >= 0 ? v : null) : typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v) : null; };
  const name = String(m.status && m.status.name || ""), sid = Number(m.status && m.status._id);
  const th = m.teams && m.teams.home && m.teams.home.name, ta = m.teams && m.teams.away && m.teams.away.name;
  /* the words of the page (ihNotPlayedKind in index.html): never played, or not within 48 hours */
  if (/walkover|forfeit|cancel|abandon/i.test(name)) return { st: "off", pk: w.pk, mt: w.mt, sc: name };
  if (PUSH_NEVER.test(name) || PUSH_LATER.test(name) && Date.now() - w.t > 48 * 36e5) return { st: "off", pk: w.pk, mt: w.mt, sc: name };
  if (PUSH_LATER.test(name)) return null;
  const ended = String(m.matchstatus || "") === "result" || sid === 100 || sid === 110 || sid === 120;
  if (!ended) return null;
  const r = m.result || {}; if (r.home == null || r.away == null) return null;
  if (pushScore(r.home) !== null && pushScore(r.home) === pushScore(r.away)) return null;
  const sc = (th ? th + " " : "") + r.home + "–" + r.away + (ta ? " " + ta : "") + (sid === 110 ? " (OT)" : sid === 120 ? " (pens/SO)" : "");
  const g = w.g; let val = null;
  if (g) {
    let h = null, a = null;
    if (g.p === "res") { h = pushScore(r.home); a = pushScore(r.away); }
    else { const per = m.periods || {}; if (g.p.every((k) => per[k] && pushScore(per[k].home) !== null && pushScore(per[k].away) !== null)) { h = g.p.reduce((s, k) => s + pushScore(per[k].home), 0); a = g.p.reduce((s, k) => s + pushScore(per[k].away), 0); } }
    if (h !== null && a !== null) val = g.s === "home" ? h : g.s === "away" ? a : g.s === "hcap" ? (w.side === "home" ? h - a : a - h) + w.line : h + a;
  }
  if (val === null) return { st: "final", pk: w.pk, mt: w.mt, sc };
  if (g.s === "hcap") return { st: val === 0 ? "push" : val > 0 ? "win" : "loss", pk: w.pk, mt: w.mt, sc };
  return { st: val === w.line ? "push" : (val > w.line) === (w.side === "over") ? "win" : "loss", pk: w.pk, mt: w.mt, sc: sc + " · " + val };
}
async function pushWatchTick(env, cfg) {
  const st = await pushLoad(env); const watch = st.watch && typeof st.watch === "object" ? st.watch : {};
  const now = Date.now(), keys = Object.keys(watch); if (!keys.length) return { watch: 0 };
  const byEv = new Map(), gone = [], seen = [], ended = [], late = [];
  keys.forEach((k) => {
    const w = watch[k]; if (!w) return;
    if (now - w.t > (w.late ? PUSH_LATE_GIVE_UP_MS : PUSH_GIVE_UP_MS)) { gone.push(k); return; }
    if (w.t + cfg.endAfterMs > now || (w.chk && now - w.chk < (w.late ? PUSH_LATE_RECHECK_MS : PUSH_RECHECK_MS))) return;
    if (!byEv.has(w.ev)) byEv.set(w.ev, []); byEv.get(w.ev).push(k);
  });
  const evs = Array.from(byEv.keys()).sort((a, b) => (watch[byEv.get(a)[0]].chk || 0) - (watch[byEv.get(b)[0]].chk || 0)).slice(0, PUSH_SR_PER_TICK);
  const items = [];
  for (const ev of evs) {
    const m = await pushSrFinal(ev);
    for (const k of byEv.get(ev)) { seen.push(k); const v = m ? pushVerdict(watch[k], m) : null; if (v) { items.push(v); ended.push(k); } else if (PUSH_LATER.test(String(m && m.status && m.status.name || ""))) late.push(k); }
  }
  let left = keys.length, mine = items;
  if (evs.length || gone.length) await pushChange(env, (x) => {
    const list = x.watch || {}, over = x.done || {};
    /* two looks at the same moment: a game is told by the one that takes it off the list */
    mine = items.filter((_v, i) => list[ended[i]]);
    gone.forEach((k) => { delete list[k]; }); seen.forEach((k) => { if (list[k]) list[k].chk = now; }); late.forEach((k) => { if (list[k]) list[k].late = 1; }); ended.forEach((k) => { delete list[k]; over[k] = now; });
    Object.keys(over).forEach((k) => { if (now - over[k] > 4 * 864e5) delete over[k]; });
    x.watch = list; x.done = over; x.watchTickAt = now; left = Object.keys(list).length;
  });
  /* a message that reached nobody is tried again at the next look */
  if (mine.length) {
    const who = (st.subs || []).filter((s) => s && !s.off), groups = new Map(), again = [];
    ended.forEach((k, i) => { if (mine.indexOf(items[i]) < 0) return; const had = Array.isArray(watch[k].sentTo) ? watch[k].sentTo : [], id = had.slice().sort().join("\n"); if (!groups.has(id)) groups.set(id, { had, items: [], keys: [] }); const g = groups.get(id); g.items.push(items[i]); g.keys.push(k); });
    for (const g of groups.values()) {
      const left_ = who.filter((s) => g.had.indexOf(s.endpoint) < 0); if (!left_.length) continue;
      let r = null; try { r = await pushSendAll(env, st, cfg, pushSettledMessage(cfg, g.items), true, new Set(g.had)); } catch (_e) {}
      const done = left_.filter((s) => { const c = r && r.by ? r.by.get(s.endpoint) : r && r.sent >= left_.length ? 200 : 0; return c >= 200 && c < 300 || c === 404 || c === 410; }).map((s) => s.endpoint); /* a dead address alone is no phone that has it: the message waits for the new one */
      if (!g.had.length && !left_.some((s) => { const c = r && r.by ? r.by.get(s.endpoint) : r && r.sent ? 200 : 0; return c >= 200 && c < 300; })) done.length = 0;
      if (done.length < left_.length) g.keys.forEach((k) => again.push([k, g.had.concat(done)]));
    }
    if (!(st.subs || []).length) ended.forEach((k, i) => { if (mine.indexOf(items[i]) >= 0) again.push([k, []]); });
    if (again.length) { await pushChange(env, (x) => { x.watch = x.watch || {}; x.done = x.done || {}; again.forEach(([k, sentTo]) => { if (!x.watch[k]) x.watch[k] = Object.assign({}, watch[k], { chk: now, sentTo }); delete x.done[k]; }); left = Object.keys(x.watch).length; }); return { watch: left, read: evs.length, pushed: mine.length - again.length }; }
  }
  return { watch: left, read: evs.length, pushed: mine.length };
}
/* the address of a phone and its two keys, checked: { rec } or { error } */
async function pushCleanSub(s, off) {
  let host = ""; try { const u = new URL(String(s && s.endpoint || "")); host = u.protocol === "https:" && !u.port && !u.username && !u.password && !u.hash ? u.hostname : ""; /* no other door, name or mark in it */ } catch (_e) { host = ""; }
  if (!PUSH_HOSTS.test(host)) return { error: "endpoint_not_a_push_service" }; if (String(s.endpoint).length > 4000) return { error: "endpoint_too_long" }; /* a cut address could never be reached and never be taken off */
  const keys = s.keys || {}; let pk = null, au = null; try { pk = pushUnb64u(keys.p256dh); au = pushUnb64u(keys.auth); if (pk.length !== 65 || au.length !== 16) throw 0; await crypto.subtle.importKey("raw", pk, { name: "ECDH", namedCurve: "P-256" }, false, []); /* a key that is none could never be written to */ } catch (_e) { return { error: "bad_keys" }; }
  return { rec: { endpoint: String(s.endpoint), keys: { p256dh: pushB64u(pk), auth: pushB64u(au) }, at: Date.now(), off: off === true } };
}
/* Design (as in the owner's VCF app): a phone that was given a new address tells it by itself, with the app closed, so without the PIN. It proves with its old address and the secret of it, which only that phone and this server know,
   that it is a phone the owner signed up. Nothing else can be done or read here. A phone whose old address is dead already is remembered for 30 days */
async function pushRenew(request, url, env) {
  if (url.pathname !== "/push-v1/renew") return null;
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "POST, OPTIONS" }, out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H }); if (request.method !== "POST") return out({ ok: false, error: "method_not_allowed" }, 405); if (!pushBucket(env)) return out({ ok: false, error: "no_store" }, 503);
  let body = null; try { const rd = request.body.getReader(), dec = new TextDecoder(); let t = ""; for (;;) { const c = await rd.read(); if (c.done) break; t += dec.decode(c.value, { stream: true }); if (t.length > 12000) { rd.cancel().catch(() => {}); return out({ ok: false, error: "too_large" }, 413); } } body = JSON.parse(t); } catch (_e) { body = null; }
  const old = body && body.old, no = () => out({ ok: false, error: "unknown_phone" }, 403); if (!old || typeof old.endpoint !== "string" || typeof old.auth !== "string" || !old.auth) return no();
  const c = await pushCleanSub(body.sub, false); if (c.error) return out({ ok: false, error: c.error }, 400);
  const is = (s) => s && s.endpoint === old.endpoint && String(s.keys && s.keys.auth || s.auth || "") === old.auth.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  let st; try { st = await pushLoad(env); } catch (_e) { return out({ ok: false, error: "store_not_readable" }, 503); } if (!st.subs.concat(st.gone).some(is)) return no();
  let done = false; await pushChange(env, (x) => { const was = x.subs.concat(x.gone).find(is); done = !!was; if (!was) return; x.subs = [Object.assign({}, c.rec, { off: !!was.off })].concat(x.subs.filter((s) => !is(s) && s.endpoint !== c.rec.endpoint)).slice(0, PUSH_MAX_SUBS); x.gone = x.gone.filter((s) => !is(s)); });
  return done ? out({ ok: true }) : no();
}
async function pushRoute(request, url, env, cfg) {
  if (!url.pathname.startsWith("/push-v1/")) return null;
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
  const out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
  if (!pushBucket(env)) return out({ ok: false, error: "no_store" }, 503);
  const op = url.pathname.slice("/push-v1/".length);
  let body = {}; if (request.method === "POST") {
    /* the cap is bytes, counted while reading: a body over it is refused without being buffered whole */
    const parts = []; let n = 0, tooLarge = false;
    try { const rd = request.body && request.body.getReader ? request.body.getReader() : null;
      if (rd) { for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > 200000) { tooLarge = true; try { await rd.cancel(); } catch (_c) {} break; } parts.push(c.value); } }
      else { const buf = new Uint8Array(await request.arrayBuffer()); n = buf.length; tooLarge = n > 200000; if (!tooLarge) parts.push(buf); }
    } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
    if (tooLarge) return out({ ok: false, error: "too_large" }, 413);
    try { const buf = new Uint8Array(n); let at = 0; for (const p of parts) { buf.set(p, at); at += p.length; } const t = new TextDecoder().decode(buf); body = t ? JSON.parse(t) : {}; } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
  }
  let st; try { st = await pushLoad(env); } catch (_e) { return out({ ok: false, error: "store_not_readable" }, 503); }
  if (op === "key") { const v = await pushVapid(env, st); return out({ ok: true, key: v.pub }); }
  if (op === "status") return out({ ok: true, subs: (st.subs || []).length, watch: Object.keys(st.watch || {}).length, sentAt: st.sentAt || 0, watchTickAt: st.watchTickAt || 0, log: (st.log || []).slice(0, 5) });
  if (request.method !== "POST") return out({ ok: false, error: "method_not_allowed" }, 405);
  if (op === "subscribe") {
    const c = await pushCleanSub(body && body.sub, body.settled === false); if (c.error) return out({ ok: false, error: c.error }, 400); const rec = c.rec;
    let full = false; await pushVapid(env, st); st = await pushChange(env, (x) => { const others = (x.subs || []).filter((s) => s.endpoint !== rec.endpoint); full = others.length >= PUSH_MAX_SUBS; if (!full) x.subs = [rec].concat(others); });
    if (full) return out({ ok: false, error: "subscriptions_full", max: PUSH_MAX_SUBS }, 409);
    return out({ ok: true, subs: st.subs.length });
  }
  if (op === "unsubscribe") { const e = String(body && body.endpoint || ""); st = await pushChange(env, (y) => { y.subs = (y.subs || []).filter((x) => x.endpoint !== e); }); return out({ ok: true, subs: st.subs.length }); }
  if (op === "test") { const r = await pushSendAll(env, st, cfg, { title: cfg.name, body: "Notifications are working, even with the app closed.", tag: cfg.engine + "-test" }); return out(Object.assign({ ok: r.sent > 0 }, r)); }
  if (op === "watch") {
    if (!cfg.watch) return out({ ok: false, error: "settled_on_worker" }, 400);
    if (!Array.isArray(body && body.picks)) return out({ ok: false, error: "picks_not_a_list" }, 400);
    let next = {};
    await pushChange(env, (y) => { const old = y.watch || {}, done = y.done || {}; next = {};
    Object.keys(done).forEach((k) => { if (Date.now() - done[k] > 4 * 864e5) delete done[k]; });
    (Array.isArray(body && body.picks) ? body.picks : []).slice(0, PUSH_MAX_WATCH).forEach((p) => { const w = pushCleanWatch(p); if (w && !done[w.k]) next[w.k] = Object.assign(w, old[w.k] && old[w.k].ev === w.ev ? { chk: old[w.k].chk || 0, late: old[w.k].late || 0 } : {}); });
    y.watch = next; });
    return out({ ok: true, watch: Object.keys(next).length });
  }
  return out({ ok: false, error: "not_found" }, 404);
}
const IH_PUSH_CFG = { engine: "ih", name: "Ice Hockey", subject: "https://bitplugceo.github.io/TheBetCeo-Ice-Hockey/", watch: true, endAfterMs: 2.5 * 3600e3 };
/* Batch 2 evidence (owner approved all 22, 2026-12-31): recording only from
   copies/payloads already read, zero added upstream requests, counts only in
   every answer, no price shown. POST /evidence/v2/predictions stores
   immutable prediction rows (server-validated receipts, append-only CAS);
   GET /evidence/v2/report?day=YYYY-MM-DD returns the counts-only report.
   The lock gate in the dispatcher runs before this route. */
import { evidencePass, evidenceReport, recordPredictionEvidence } from "./worker/evidence-pass.js";

async function ihEvidence2Route(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return jsonResponse({ ok: false, v: 2, error: "no_bucket" }, 503);
  const _m = await bbMaintRead(env);
  if (_m.state !== "disabled") return jsonResponse(Object.assign({ v: 2 }, bbMaintBlockedPayload("evidence", _m.state)), 503);
  if (url.pathname === "/evidence/v2/report") {
    if (request.method !== "GET") return jsonResponse({ ok: false, v: 2, error: "method_not_allowed" }, 405);
    const report = await evidenceReport(env, url.searchParams.get("day"));
    return jsonResponse({ ok: true, v: 2, report: report || null }, 200, { "Cache-Control": "no-store" });
  }
  if (url.pathname === "/evidence/v2/predictions") {
    if (request.method !== "POST") return jsonResponse({ ok: false, v: 2, error: "method_not_allowed" }, 405);
    const text = await request.text();
    if (bytesOf(text) > 1024 * 1024) return jsonResponse({ ok: false, v: 2, error: "body_too_large" }, 413);
    let body = null;
    try { body = JSON.parse(text); } catch (_e) { body = null; }
    if (!body || !Array.isArray(body.records)) return jsonResponse({ ok: false, v: 2, error: "bad_records" }, 400);
    const out = await recordPredictionEvidence(env, body.records);
    return jsonResponse(Object.assign({ ok: true, v: 2 }, out), 200, { "Cache-Control": "no-store" });
  }
  return jsonResponse({ ok: false, v: 2, error: "not_found" }, 404);
}

/* SportyBet page already read by ihsRefresh: fixtures, its own copies and the
   raw payload shape go to the evidence pass. Nothing is fetched here. */
function ihEvidence2SportyInput(read) {
  let body = null;
  try { body = JSON.parse(String(read && read.text || "")); } catch (_e) { return null; }
  const at = Number(read.at) || Date.now(), copies = [], fixtures = [];
  for (const t of ihsTours(body)) {
    for (const e of (t && Array.isArray(t.events) ? t.events : [])) {
      const r = ihsEvent(e, t);
      if (!r || r.skip || !r.ev) continue;
      const id = (/(?:sr:match:)?(\d{1,12})$/.exec(r.ev.eventId) || [])[1] || r.ev.eventId;
      const copy = sportyCopy(r.ev, at);
      copy.id = id; copy.league = r.ev.__tn; copy.cat = r.ev.__tcat; copy.quoteAt = null;
      copies.push(copy);
      fixtures.push({ id: id, start: r.ev.estimateStartTime, league: r.ev.__tn, cat: r.ev.__tcat,
        tid: r.ev.__tid, home: r.ev.homeTeamName, away: r.ev.awayTeamName });
    }
  }
  return { copies: copies, fixtures: fixtures, payloads: [body] };
}
async function ihEvidence2Tick(env, input, now) {
  try { return await evidencePass(env, input, now); }
  catch (e) { return { ok: false, error: String(e && e.message || e).slice(0, 160) }; }
}
