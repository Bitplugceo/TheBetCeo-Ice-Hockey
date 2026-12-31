/* PART of index.html. Inside ihEdgeLabModule, piece 1 of 3. */
  var sigMemo = null;
function scopeSig() {
var s = alState(), batches = s && Array.isArray(s.batches) ? s.batches : [];
if (!(sigMemo && sigMemo.of === batches && sigMemo.n === batches.length && Date.now() - sigMemo.at >= 0 && Date.now() - sigMemo.at < 1000)) sigMemo = { of: batches, n: batches.length, at: Date.now(), sig: scopeSigNow(batches) };
return sigMemo.sig + "@" + releaseEpoch() + "@" + relStore().rev;
}
function scopeSigNow(batches) {
    var tokens = [];
    batches.forEach(function (b) {
      if (!b) return;
      var ms = Array.isArray(b.markets) ? b.markets : [];
      ms.forEach(function (m) {
        if (!m) return;
        tokens.push([ b.league, b.eventDateMs, b.eventDateVerified, b.eventIdVerified, b.eventIdentityVerified, b.homeAwayReversedWarning, m.line, m.pushProbability, m.confidence, m.edge, b.eventKey || b.eventId || "", m.marketKey || "", m.decision || "", m.gateClass || "", m.side || "",
          m.result || "", m.settledAt || "", m.actualValue == null ? "" : m.actualValue,
          m.winProbability == null ? "" : m.winProbability, b.capturedAtMs || ""].map(String).join("|") );
      });
    });
    tokens.sort(); var hash = 2166136261, body = tokens.join("\n");
    for (var i = 0; i < body.length; i++) { hash ^= body.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return batches.length + "@" + (hash >>> 0).toString(16) + "@" + releaseEpoch() + "@" + relStore().rev;
  }
  function releaseAll() {
    var at = Date.now();
    try { localStorage.setItem(RELEASE_KEY, String(at)); } catch (e) {}
    scopeCache = { sig: "", at: 0, map: new Map() };
    return at;
  }
  var scopeCache = { sig: "", at: 0, map: new Map() };
  var asyncRefresher = null;
  function scopes(force) {
    var s = alState(), sig = scopeSig(), now = Date.now();
    if (!force && scopeCache.sig === sig && now - scopeCache.at < 90000) return scopeCache.map;
    var had = parseInt(scopeCache.sig, 10) || 0, has = parseInt(sig, 10) || 0;
    if (!force && scopeCache.at && asyncRefresher && had * 10 >= has * 9) { try { asyncRefresher(); } catch (_e) {} return scopeCache.map; }
    var map = new Map();
    try { map = computeScopes(ownRows(s), now); } catch (e) { try { console.warn("edge-lab scopes failed", e); } catch (_e) {} scopeCache = { sig: "", at: 0, map: scopeCache.good ? scopeCache.map : new Map(), good: scopeCache.good === true, error: true }; return scopeCache.map; }
    scopeCache = { sig: sig, at: now, map: map, good: true };
    return map;
  }
  function trialOf(lg, rows) {
    var T = TRIAL[lg]; if (!T) return null;
    var list = rows.filter(function (r) { return r.league === lg && r.settled >= T.from && r.result !== "PUSH"; }).sort(function (a, b) { return a.settled - b.settled || a.t - b.t; }), seen = {}, games = 0, won = 0, open = false, next = T.games;
    list.forEach(function (r, i) {
      if (!seen[r.game]) { seen[r.game] = 1; games++; } if (r.result === "WIN") won++;
      if (!open && games >= next && (i + 1 === list.length || list[i + 1].game !== r.game)) { if (won / (i + 1) - 0.5 / Math.sqrt(games) >= T.won) open = true; else next = games + T.step; }
    });
    return { league: lg, name: T.name, open: open, games: games, need: next, n: list.length, won: won, share: list.length ? won / list.length : null, from: T.from,
      reason: "on trial until its own games prove it: " + games + " of " + next + " new games judged" + (list.length ? ", " + pct(won / list.length) + " of " + list.length + " picks won" : "") + "; clearly more than " + pct(T.won) + " is needed" };
  }
