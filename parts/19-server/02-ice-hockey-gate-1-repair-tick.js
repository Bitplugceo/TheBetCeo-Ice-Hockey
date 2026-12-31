/* PART of new-worker.js. Inside IceHockeyGate, piece 1 of 2. */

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
