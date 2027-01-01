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
