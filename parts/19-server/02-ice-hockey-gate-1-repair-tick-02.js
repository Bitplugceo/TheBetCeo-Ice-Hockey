/* PART of new-worker.js. Inside IceHockeyGate, piece 1 of 2. */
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
