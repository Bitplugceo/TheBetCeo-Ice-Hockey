/* PART of index.html. Inside , piece 4 of 4. */

  /* Design: A proven setting goes to 20% of games first, then to all of them when it stays better, and is rolled back by
     itself when it does not. */
  var PROMOTION_POLICY = Object.freeze({ canaryShare: 0.2, canaryMinEvents: 40, rollbackCooldownMs: 30 * 86400000, maxHistory: 12 });
  var PROMOTION_AUTHORITY = "owner order 2026-12-14: proven settings may go live (CANARY then CHAMPION, automatic rollback)";

  function hash32(str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function canaryArm(eventKey, share) {
    var s = share == null ? PROMOTION_POLICY.canaryShare : share;
    return (hash32("bb-canary|" + String(eventKey)) % 10000) < Math.round(s * 10000) ? "CANARY" : "CONTROL";
  }
  function rowReturn(r, t) {
    if (!(Math.abs(r.edge) >= t)) return 0;
    var o = sideOutcome(r);
    if (!o || o === "PUSH") return 0;
    return lineScore(o);
  }
  function rowReturnRel(r, m) { return r.thrRef > 0 && r.edge !== null ? rowReturn(Object.assign({}, r, { edge: r.edge / r.thrRef }), m) : 0; }
  function scopeRows(rows, scope) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    return rows.filter(function (r) { return r.market === mk && (lg === "ALL" || r.league === lg); });
  }
  function freshDiffs(rows, entry, sinceMs) {
    var old = entry.previous == null ? 1 : Number(entry.previous);
    return perEvent(scopeRows(rows, entry.scope).filter(function (r) { return r.eventMs > sinceMs && r.capturedAtMs > sinceMs && r.settled && r.thrRef > 0 && sideOutcome(r) !== null; }), function (r) { return -rowReturnRel(r, entry.value) + rowReturnRel(r, old); });
  }
  function promotionExplain(entry) {
    var ev = entry.evidence || {}, share = function (x) { return x != null ? (x * 100).toFixed(1) + "%" : "?"; };
    return "Play minimum of " + String(entry.scope).replace(/^ALL\|/, "every league's ") + " set to " + entry.value + " x its normal distance above 50% (was " + (entry.previous == null ? 1 : entry.previous) + " x): won " + share(ev.validationHitRate) + " of " + (ev.validationN || "?") + " unseen plays, then " + share(ev.forwardHitRate) + " of " + (ev.forwardN || "?") + " later plays.";
  }
  function advancePromotions(prev, experiments, rows, opts) {
    opts = opts || {};
    var now = isMs(opts.nowMs) ? opts.nowMs : Date.now();
    var reg = prev && typeof prev === "object" && prev.entries ? JSON.parse(JSON.stringify(prev)) : { v: 1, entries: {} };
    reg.v = 1; reg.policy = PROMOTION_POLICY; reg.authority = PROMOTION_AUTHORITY;
    var changes = [];
    function log(entry, from, to, why) {
      entry.history = (entry.history || []).concat([{ atMs: now, from: from, to: to, why: why }]).slice(-PROMOTION_POLICY.maxHistory);
      changes.push({ key: entry.key, scope: entry.scope, kind: entry.kind, from: from, to: to, why: why });
    }
    Object.keys(reg.entries).sort().forEach(function (key) {
      var e = reg.entries[key];
      if (e.state === "CANARY") {
        var cm = canaryMonitor(freshDiffs(rows, e, e.sinceMs), { minEvents: PROMOTION_POLICY.canaryMinEvents, seed: key + "|canary" });
        e.monitor = cm;
        var v = evaluatePromotion({ current: "CANARY", canary: cm, authorizedForChampion: true });
        if (v.status !== "CANARY") { var from = e.state; e.state = v.status; e.stateAtMs = now; if (v.status === "CHAMPION") e.championSinceMs = now; log(e, from, v.status, v.reasons.join("; ")); }
      } else if (e.state === "CHAMPION") {
        var mon = canaryMonitor(freshDiffs(rows, e, e.championSinceMs || e.sinceMs), { minEvents: PROMOTION_POLICY.canaryMinEvents, seed: key + "|champion" });
        e.monitor = mon;
        var v2 = evaluatePromotion({ current: "CHAMPION", monitor: mon });
        if (v2.status === "ROLLED_BACK") { e.state = "ROLLED_BACK"; e.stateAtMs = now; log(e, "CHAMPION", "ROLLED_BACK", v2.reasons.join("; ")); }
      }
    });
    (experiments || []).forEach(function (ex) {
      if (!ex || !ex.cutoff || !(ex.events >= TIERS.validation)) return;
      var k = ex.scope + "|" + (ex.currentThreshold == null ? 1 : ex.currentThreshold), was = (reg.splits = reg.splits || {})[k];
      if (!was || ex.events >= 2 * was.events) reg.splits[k] = { frozenAt: now, events: ex.events, trainEndMs: ex.cutoff.trainEndMs, validationEndMs: ex.cutoff.validationEndMs };
    });
    (experiments || []).forEach(function (ex) {
      if (!ex || ex.status !== PROMOTION.VALIDATED) return;
      if (ex.experiment !== "edge_threshold_mult" || ex.chosenThreshold == null) return;
      var key = "thrmult:" + ex.scope, e = reg.entries[key], same = e && Number(e.value) === Number(ex.chosenThreshold);
      if (e && e.state === "CANARY") return;
      if (e && e.state === "CHAMPION" && same) return;
      if (e && e.state === "ROLLED_BACK" && same && now - (e.stateAtMs || 0) < PROMOTION_POLICY.rollbackCooldownMs) return;
      var entry = {
        key: key, kind: "thrmult", scope: ex.scope, state: "CANARY", sinceMs: now, stateAtMs: now, canaryShare: PROMOTION_POLICY.canaryShare,
        authority: PROMOTION_AUTHORITY, history: e && e.history ? e.history.slice() : [],
        evidence: { events: ex.events, validationN: ex.validation && ex.validation.n, validationHitRate: ex.validation && ex.validation.hitRate, scoreStrictLower: ex.validation && ex.validation.scoreStrictLower, forwardN: ex.forward && ex.forward.n, forwardHitRate: ex.forward && ex.forward.hitRate },
        value: Number(ex.chosenThreshold), previous: e && e.state === "CHAMPION" ? Number(e.value) : ex.currentThreshold == null ? 1 : Number(ex.currentThreshold)
      };
      entry.explanation = promotionExplain(entry);
      reg.entries[key] = entry;
      log(entry, e ? e.state : "VALIDATED", "CANARY", entry.explanation);
    });
    reg.updatedAtMs = now;
    return { registry: reg, changes: changes };
  }
  function groupBy(rows, keyFn) {
    var g = Object.create(null);
    rows.forEach(function (r) { var k = keyFn(r); (g[k] || (g[k] = [])).push(r); });
    return g;
  }

