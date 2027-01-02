/* PART of index.html. */
/* PART of index.html. LOCKED NOTE #53 (owner, 1 Jan 2027): lines come from Bangbet only.
   Before predicting, the SportyBet catalogue (cached, minimal calls)
   is checked at MARKET level only: a market SportyBet lists may play
   at the Bangbet line; a market not listed, a stale catalogue or no
   catalogue for a listed fixture is NO PLAY for that market only,
   never the whole game. Winner is never played. Odds/price play no
   part in any decision. */
window.IHEdgePct = (() => {
  /* Percentage edge thresholds (owner, 1 Jan 2027), adapted to hockey:
     audit of what stood before: every league/market used the same
     probability bands (C 55%, B 58%, A 65%, learner multiplier per
     league/market) and edge-vs-line was shown in goals with no gate.
     Now the edge must also clear a percentage of the line: totals
     (full game, team, period) 5% of the line; handicap 10% of the
     line magnitude (floor 1 goal, so a level handicap is not free).
     Units (goals) and the percentage are both shown. */
  const NEED = { ft: 5, team_a: 5, team_b: 5, p1: 5, handicap: 10 };
  const denom = (k, line) => String(k).toLowerCase() === "handicap"
    ? Math.max(1, Math.abs(Number(line) || 0)) : Math.abs(Number(line) || 0);
  const pct = (k, edge, line) => { const d = denom(k, line);
    return d > 0 && Number.isFinite(Number(edge)) ? Number(edge) / d * 100 : NaN; };
  const need = (k) => NEED[String(k || "").toLowerCase()] ?? 5;
  const ok = (k, edge, line) => pct(k, edge, line) >= need(k) - 1e-9;
  const words = (k, edge, line) => {
    const e = Number(edge), p = pct(k, edge, line);
    return (Number.isFinite(e) ? e.toFixed(2) : "NaN") + " goals (" +
      (Number.isFinite(p) ? p.toFixed(1) : "NaN") + "% of line; needs " +
      need(k) + "%)"; };
  return { NEED, pct, need, ok, words };
})();
window.IHSportyFirst = (() => {
  const FIELD = { ft: "ftMarket", p1: "p1Market", team_a: "teamAMarket",
    team_b: "teamBMarket", handicap: "handicapMarket" };
  const playableKey = (k) => !!FIELD[String(k || "").toLowerCase()];
  /* catalogue: which MARKETS SportyBet lists for this game and when it
     was read. Sources, in order: the worker's catalogue on the stash
     ({markets:[keys], at}), markets flagged sportyListed on the stash,
     or (older stash) a line whose source book is SportyBet. No source
     = unknown, never invented. */
  function catalogue(stash) {
    const markets = new Set(); let at = null, known = false;
    const c = stash && stash.catalogue;
    if (c && Array.isArray(c.markets)) {
      known = true; at = Number(c.at) || (stash && stash.at) || null;
      c.markets.forEach((k) => { if (playableKey(k)) markets.add(String(k).toLowerCase()); });
    } else if (stash && stash.lines) {
      const from = stash.from || {};
      Object.keys(FIELD).forEach((mk) => {
        const rec = stash.lines[FIELD[mk]]; if (!rec) return;
        const rows = [rec].concat(Array.isArray(rec.ladder) ? rec.ladder : []);
        rows.forEach((row) => {
          if (row && row.sportyListed === true) { known = true; markets.add(mk); }
          const k = String((row && row.marketId) || rec.marketId || "") + "#" +
            String((row && row.specifier) || rec.specifier || "").replace(/&/g, "|");
          const s = from[k];
          if (s && s.book) { known = true;
            if (String(s.book).toLowerCase() === "sportybet") markets.add(mk); }
        });
      });
      at = (stash && stash.at) || null;
    }
    return { known, markets, at,
      offersMarket: (k) => markets.has(String(k).toLowerCase()),
      offered: (k) => markets.has(String(k).toLowerCase()) };
  }
  const STALE_MS = 90 * 60000;
  function filterRows(rows, cat, opts) {
    const o = opts || {}, now = Number(o.now) || Date.now();
    const stale = !!(cat && cat.known && cat.at && now - cat.at > STALE_MS);
    (rows || []).forEach((row) => {
      if (!row || !row.marketKey) return;
      const mk = String(row.marketKey).toLowerCase();
      let ok = false, why = "";
      if (!playableKey(mk)) why = "Winner markets are never played.";
      else if (!cat || !cat.known) {
        if (!o.listedFixture) {
          row.bookable = null;
          row.bookableLabel = "SportyBet offer not verified";
          return;
        }
        why = "SportyBet listing could not be verified for this game.";
      } else if (stale) why = "SportyBet listing is stale; not guessed.";
      else if (cat.offersMarket(mk)) ok = true;
      else why = "SportyBet does not list this market, and she only " +
        "plays there. The Bangbet line alone is not enough.";
      row.bookable = ok;
      row.bookableLabel = ok ? "Market listed on SportyBet" : "Market not offered on SportyBet";
      if (!ok && row.pick && row.pick !== "NO PLAY" &&
          row.pick !== "LINE UNAVAILABLE") {
        row.blockedPick = row.blockedPick || row.pick;
        row.pick = "NO PLAY"; row.noPlay = true; row.status = "NO PLAY";
        row.reason = String(row.reason || "") + " No pick: " + why;
      } else if (!ok && row.side) {
        row.reason = String(row.reason || "") + " " + why;
      }
    });
    return rows;
  }
  /* Rate-limit guard for SportyBet reads: cache first, daily budget,
     spacing, refusal backoff that stops calling until the window
     passes (degrade to cache; stale cache = NO PLAY above). Numbers
     are design budgets, not promised SportyBet limits. */
  function guard(opts) {
    const o = Object.assign({ dailyCap: 150, spacingMs: 60000,
      ttlMs: 240000, backoffMs: 900000 }, opts || {});
    let calls = [], lastCall = -Infinity, backoffUntil = 0, refusals = 0;
    const day = (t) => new Date(t).toISOString().slice(0, 10);
    return {
      shouldCall(now, cacheAt) {
        if (cacheAt && now - cacheAt < o.ttlMs) return { call: false, why: "cache" };
        if (now < backoffUntil) return { call: false, why: "backoff", retryAt: backoffUntil };
        if (calls.filter((t) => day(t) === day(now)).length >= o.dailyCap)
          return { call: false, why: "budget" };
        if (now - lastCall < o.spacingMs)
          return { call: false, why: "spacing", retryAt: lastCall + o.spacingMs };
        return { call: true, why: "stale" };
      },
      recordCall(now) { calls.push(now); lastCall = now; },
      recordRefusal(now) { refusals++;
        backoffUntil = now + Math.min(6 * 3600000, o.backoffMs * Math.pow(2, refusals - 1)); },
      recordOk() { refusals = 0; backoffUntil = 0; },
      state: () => ({ calls: calls.length, backoffUntil, refusals }) };
  }
  return { catalogue, playableKey, filterRows, guard, STALE_MS };
})();
/* page wiring: catalogue for the current fixture from the line stash;
   a bookmaker fixture with no verified SportyBet listing is NO PLAY
   per market, a hand-typed fixture keeps the not-verified label. */
function ihSportyFirstRows(rows) {
  try {
    const seen = typeof getCurrentFixtureMeta === "function"
      ? getCurrentFixtureMeta() || {} : {};
    const stash = window.__ihLineStash || {};
    const entry = Object.keys(stash).map((k) => stash[k])
      .filter((x) => x && x.lines && seen.eventId &&
        String(x.eventId) === String(seen.eventId))
      .sort((a, b) => b.at - a.at)[0] || null;
    return window.IHSportyFirst.filterRows(rows,
      window.IHSportyFirst.catalogue(entry),
      { listedFixture: !!seen.eventId });
  } catch (_e) { return rows; }
}
/* Saved-prediction correction to LOCKED #53 (owner, 1 Jan 2027): a tracked, shadow or
   learner row saved under the price rule is re-evaluated on the percentage edge (totals
   5% of the line, handicap 10%), every price field is removed, and the row is marked
   with the correction date. The original settlement (result, actual value, settled
   time, manual settlement) is never touched. A row that passed before and fails now
   says so in regradeWhy. Winner is never played. SportyBet listing is only judged
   when the saved row proves it (bookable true/false); unknown is said, not guessed.
   Without a saved projection/line the edge cannot be reworked honestly: unproven. */
window.IHRegradeSaved = (() => {
  const RULE_AT = Date.UTC(2027, 0, 1, 18, 21);
  const PRICE = ["paid", "price", "odds", "shadowPrice", "evMargin", "priceReceipt",
    "closingLine", "closingPrice", "clv", "paidAtPick", "superbetPrice"];
  const fin = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  const strip = (o) => { if (o && typeof o === "object") PRICE.forEach((k) => delete o[k]); };
  function regrade(row, opts) {
    opts = opts || {}; if (!row || typeof row !== "object") return row;
    const out = Object.assign({}, row);
    const hadPrice = PRICE.some((k) => k in out) ||
      (out.features && PRICE.some((k) => k in out.features));
    strip(out); strip(out.features); strip(out.godsEyeMemory);
    const made = Date.parse(out.createdAt || "") || Number(opts.capturedAtMs) || 0;
    const fresh = made >= RULE_AT && !hadPrice && fin(out.edgePctNeed);
    if (fresh && !out.correctedAt) return out;
    if (out.correctedAt && !hadPrice && out.regrade) return out;
    const now = Number(opts.now) || Date.now();
    const mk = String(out.marketKey || "").toLowerCase();
    if (out.wasGrade === undefined) out.wasGrade = String(out.confidenceGrade || out.confidence || "");
    if (out.wasDecision === undefined) out.wasDecision = String(out.decision || (out.pick && out.pick !== "NO PLAY" ? "PLAY" : "NO PLAY"));
    const line = fin(out.lineAtPick) ? Number(out.lineAtPick)
      : fin(out.line) ? Number(out.line) : fin(out.displayLineUsed) ? Number(out.displayLineUsed) : NaN;
    const proj = fin(out.projection) ? Number(out.projection)
      : fin(out.proj) ? Number(out.proj) : fin(out.marginProjection) ? Number(out.marginProjection) : NaN;
    let side = String(out.side || "").toUpperCase();
    if (!side && /over/i.test(String(out.pick || out.originalPick || ""))) side = "OVER";
    if (!side && /under/i.test(String(out.pick || out.originalPick || ""))) side = "UNDER";
    let edgeGoals = NaN;
    if (mk === "handicap") {
      if (fin(out.edgeGoals)) edgeGoals = Number(out.edgeGoals);
      else if (fin(proj) && fin(line) && (side === "TEAM_A" || side === "TEAM_B"))
        edgeGoals = (side === "TEAM_A" ? 1 : -1) * (proj + line);
    } else if (fin(proj) && fin(line) && (side === "OVER" || side === "UNDER")) {
      edgeGoals = side === "OVER" ? proj - line : line - proj;
    } else if (fin(out.edge) && mk !== "winner") edgeGoals = Number(out.edge);
    const E = window.IHEdgePct;
    const pct = E && fin(edgeGoals) && fin(line) ? E.pct(mk, edgeGoals, line) : NaN;
    const need = E ? E.need(mk) : NaN;
    out.regradeCatalogue = out.bookable === true ? "listed"
      : out.bookable === false ? "not_listed" : "unknown_saved_row";
    let fail = null;
    if (mk === "winner" || !E || !(mk in E.NEED)) fail = "winner_never_or_market_deleted";
    else if (out.regradeCatalogue === "not_listed") fail = "not_listed_sportybet";
    if (fin(pct)) {
      out.edgeGoals = Math.round(edgeGoals * 1e4) / 1e4;
      out.edgePctOfLine = Math.round(pct * 1e4) / 1e4;
      out.edgePctNeed = need;
      if (mk !== "handicap") { out.edge = out.edgeGoals; out.edgePct = out.edgePctOfLine; }
      const pass = !fail && pct >= need - 1e-9;
      const wp = fin(out.winProbability) ? Number(out.winProbability) : NaN;
      const push = fin(out.pushProbability) ? Number(out.pushProbability) : 0;
      const eff = fin(wp) ? wp / Math.max(1e-9, 1 - push) : NaN;
      const qLo = fin(out.qLo) ? Number(out.qLo) : NaN;
      const grade = !pass ? "" : fin(qLo)
        ? (qLo >= 0.65 ? "A" : qLo >= 0.58 ? "B" : "C")
        : fin(eff) ? (eff >= 0.65 ? "A" : eff >= 0.58 ? "B" : eff >= 0.55 ? "C" : "") : out.wasGrade;
      out.rulePass = pass && grade ? 1 : 0;
      out.confidence = out.confidenceGrade = grade || "";
      out.confidenceDisplay = grade || "NaN";
      out.regrade = out.rulePass ? "pass" : "fail";
      out.regradeWhy = out.rulePass ? ""
        : (fail || (pass ? "chance_below_grade_floor" : "edge_below_" + need + "pct")) +
          (out.wasDecision === "PLAY" || out.wasGrade ? ";passed_before_failed_now" : "");
      if (!out.rulePass) {
        if (out.pick && out.pick !== "NO PLAY") out.originalPick = out.originalPick || out.pick;
        if ("decision" in out) out.decision = "NO PLAY";
        if (out.gateClass === "PLAY" || out.gateClass === "AUTO_PAUSE") { out.wasGateClass = out.gateClass; out.gateClass = "EDGE"; }
        out.noPlay = true;
      } else if ("decision" in out && out.gateClass !== "AUTO_PAUSE") out.decision = "PLAY";
    } else {
      out.rulePass = fail ? 0 : null;
      out.regrade = fail ? "fail" : "unproven_no_projection";
      out.regradeWhy = fail || "no_projection_or_line_saved_edge_cannot_be_reworked";
      if (fail) { out.confidence = out.confidenceGrade = ""; out.confidenceDisplay = "NaN"; out.noPlay = true;
        if ("decision" in out) out.decision = "NO PLAY"; }
    }
    if (!out.correctedAt) out.correctedAt = new Date(now).toISOString();
    out.regradedAt = out.correctedAt;
    return out;
  }
  function batch(b, now) {
    if (!b || !Array.isArray(b.markets)) return false;
    let changed = false;
    b.markets = b.markets.map((m) => {
      const r = regrade(m, { now, capturedAtMs: b.capturedAtMs });
      if (JSON.stringify(r) !== JSON.stringify(m)) changed = true;
      return r;
    });
    return changed;
  }
  return { regrade, batch, RULE_AT };
})();
