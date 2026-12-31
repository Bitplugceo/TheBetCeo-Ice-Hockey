/* PART of index.html. */
/* PART of index.html. SportyBet-first (owner order 31 Dec 2026): she only
   plays on SportyBet. The SportyBet catalogue is seen FIRST, from the
   existing line stash read (no new scraping): market+line combinations
   whose source book is SportyBet define the prediction universe.
   Bangbet/Superbet only complete a line or confirm a price inside that
   universe; they never introduce a market SportyBet does not list.
   Not listed = NO PLAY. Stale catalogue = NO PLAY. Winner is never
   played even when SportyBet lists it. Price is never shown. */
window.IHSportyFirst = (() => {
  const FIELD = { ft: "ftMarket", p1: "p1Market", team_a: "teamAMarket",
    team_b: "teamBMarket", handicap: "handicapMarket" };
  const key = (k, line) => String(k) + "|" +
    (line === null || line === undefined ? "" : Number(line));
  const playableKey = (k) => !!FIELD[String(k || "").toLowerCase()];
  /* catalogue from the already-read stash: a market+line is SportyBet-
     listed only when its recorded source book is SportyBet. A line whose
     source is Bangbet/Superbet is fill, not a listing. No stash or no
     sources = unknown, never invented. */
  function catalogue(stash) {
    const keys = new Set(), markets = new Set();
    let known = false;
    const from = (stash && stash.from) || {};
    const bookOf = (rec) => {
      if (!rec) return null;
      const k = String(rec.marketId == null ? "" : rec.marketId) + "#" +
        String(rec.specifier == null ? "" : rec.specifier).replace(/&/g, "|");
      const s = from[k];
      return s && s.book ? String(s.book).toLowerCase() : null;
    };
    Object.keys(FIELD).forEach((mk) => {
      const rec = stash && stash.lines ? stash.lines[FIELD[mk]] : null;
      if (!rec) return;
      const rows = [rec].concat(Array.isArray(rec.ladder) ? rec.ladder : []);
      rows.forEach((row) => {
        const book = bookOf(row && row.marketId ? row : rec);
        if (book) known = true;
        if (book === "sportybet" && Number.isFinite(Number(row.line))) {
          keys.add(key(mk, row.line)); markets.add(mk);
        }
      });
    });
    return { known, keys, markets, at: (stash && stash.at) || null,
      offered: (k, line) => keys.has(key(String(k).toLowerCase(), line)),
      offersMarket: (k) => markets.has(String(k).toLowerCase()) };
  }
  const fillAllowed = (cat, k, line) =>
    !!(cat && cat.known && playableKey(k) && cat.offered(k, line));
  /* stale catalogue: older than 90 minutes the listing can no longer be
     trusted (same freshness bound as prices); stale + rate limit = the
     honest answer is NO PLAY, never a guessed listing. */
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
      else if (cat.offered(mk, row.line)) ok = true;
      else why = "This market/line is not listed on SportyBet, and she " +
        "only plays there. Other bookmakers only complete SportyBet lines.";
      row.bookable = ok;
      row.bookableLabel = ok ? "Bookable on SportyBet" : "Not offered on SportyBet";
      if (!ok && row.pick && row.pick !== "NO PLAY" &&
          row.pick !== "LINE UNAVAILABLE") {
        row.blockedPick = row.blockedPick || row.pick;
        row.pick = "NO PLAY"; row.noPlay = true; row.status = "NO PLAY";
        row.paid = null;
        row.reason = String(row.reason || "") + " No pick: " + why;
      } else if (!ok && row.side) {
        row.reason = String(row.reason || "") + " " + why;
      }
    });
    return rows;
  }
  /* Rate-limit guard for SportyBet reads: cache first, daily budget,
     spacing, refusal backoff that stops calling until the window passes
     (degrade to cache; stale cache = NO PLAY above). Numbers are design
     budgets, not promised SportyBet limits (terms unverified). */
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
  return { catalogue, playableKey, fillAllowed, filterRows, guard, STALE_MS };
})();
/* page wiring: catalogue for the current fixture from the line stash;
   a bookmaker fixture with no verified SportyBet listing is NO PLAY,
   a hand-typed fixture keeps the honest not-verified label. */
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
