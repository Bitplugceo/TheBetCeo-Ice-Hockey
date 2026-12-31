/* PART of index.html. */
/* Batch 1 correctness (owner approved all 22 recommendations, 2026-12-31):
   league scope, absolute line bounds, earned verified, price freshness with
   push counted. Unknown league = NO PLAY, never guessed. Placeholder
   numbers are labelled placeholder until live evidence fits them. */
(function () {
  "use strict";
  var norm = function (v) {
    return String(v == null ? "" : v).toLowerCase().normalize("NFD")
      .replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  };
  /* Playable named scope. Aliases match real category/tournament strings
     from gismo/books (e.g. USA — NHL, Sweden — SHL). Category guards stop
     same-name leagues in other countries (Slovak Extraliga, French NL). */
  var SCOPE = [
    { group: "NHL", names: ["nhl", "national hockey league"], cats: null },
    { group: "AHL", names: ["ahl", "american hockey league"], cats: null },
    { group: "ECHL", names: ["echl"], cats: null },
    { group: "PWHL", names: ["pwhl", "professional womens hockey league", "professional women s hockey league"], cats: null },
    { group: "KHL", names: ["khl", "kontinental hockey league"], cats: null },
    { group: "SHL", names: ["shl", "swedish hockey league"], cats: ["sweden", ""] },
    { group: "ALLSVENSKAN", names: ["hockeyallsvenskan", "allsvenskan"], cats: ["sweden", ""] },
    { group: "LIIGA", names: ["liiga", "sm liiga"], cats: ["finland", ""] },
    { group: "MESTIS", names: ["mestis"], cats: ["finland", ""] },
    { group: "DEL", names: ["del", "deutsche eishockey liga"], cats: ["germany", ""] },
    { group: "CZECH_EXTRALIGA", names: ["extraliga", "czech extraliga", "tipsport extraliga"], cats: ["czech republic", "czechia", "czech"] },
    { group: "SWISS_NL", names: ["national league", "swiss national league", "nl"], cats: ["switzerland", "swiss"] },
    { group: "ICEHL", names: ["ice hockey league", "icehl", "win2day ice hockey league", "bet at home ice hockey league"], cats: null }
  ];
  var BLOCKED = /\b(simulated|srl|virtual|esport|e sport|cyber|e ice|exhibition|friendly|all star|junior|juniors|u16|u17|u18|u20|ohl|whl|qmjhl|ushl|nahl|chl)\b/;
  function scope(name, category) {
    var n = norm(name), c = norm(category);
    /* a combined "Category — Name" string is split by the caller when known;
       here a leading category word is harmless because names match whole. */
    if (!n) return { playable: false, group: null, reason: "Unknown league: NO PLAY until identified." };
    if (BLOCKED.test(n + " " + c)) return { playable: false, group: null, reason: "Blocked league type (simulated/junior/exhibition): NO PLAY." };
    for (var i = 0; i < SCOPE.length; i++) {
      var s = SCOPE[i];
      if (s.names.indexOf(n) < 0) continue;
      if (s.cats && s.cats.indexOf(c) < 0) continue;
      return { playable: true, group: s.group, reason: "" };
    }
    return { playable: false, group: null, reason: "League outside the named scope: NO PLAY until identified." };
  }
  var groups = {};
  SCOPE.forEach(function (s) { groups[s.group] = s.group; });

  /* Absolute line-sanity bounds per market; quarter steps allowed.
     Bounds are sanity rails, not model claims: outside = impossible line. */
  var BOUNDS = { ft: [2.5, 12.5], team_a: [0.5, 7.5], team_b: [0.5, 7.5], p1: [0.5, 4.5], q1: [0.5, 4.5], handicap: [-9.5, 9.5] };
  function lineSane(market, line) {
    var b = BOUNDS[String(market || "").toLowerCase()], l = Number(line);
    if (!b || !Number.isFinite(l)) return false;
    if (Math.abs(l * 4 - Math.round(l * 4)) > 1e-9) return false; /* quarter step */
    return l >= b[0] && l <= b[1];
  }

  /* Earned verified (tennis pattern): alone or any other book within
     1 goal = verified; all others 1-2 away = widen (placeholder 0.05);
     every other book >2 away = extreme disagreement, NO PLAY. */
  function verified(others, line) {
    var vals = others && typeof others === "object"
      ? Object.keys(others).map(function (k) { return Number(others[k]); }).filter(Number.isFinite) : [];
    if (!vals.length) return { ok: true, widen: 0, why: "alone" };
    var d = vals.map(function (v) { return Math.abs(v - Number(line)); });
    if (Math.min.apply(null, d) <= 1) return { ok: true, widen: 0, why: "confirmed" };
    if (Math.min.apply(null, d) <= 2) return { ok: true, widen: 0.05, why: "disagreeing books: uncertainty widened (placeholder)" };
    return { ok: false, widen: 0, why: "Books disagree extremely on this line: NO PLAY." };
  }

  /* EV with push counted: EV = (1-push) * (pSide*price - 1), pSide is the
     conditional (push-removed) win chance the engine already carries. */
  function ev(pSide, push, price) {
    var p = Number(pSide), q = Number(push) || 0, o = Number(price);
    if (!(p > 0 && p <= 1) || !(o > 1) || q < 0 || q >= 1) return NaN;
    return (1 - q) * (p * o - 1);
  }
  var STALE_EV = 0.02; /* placeholder, labelled: 30-90min quotes need this */
  function priceGate(o) {
    o = o || {};
    var now = Number(o.now) || Date.now(), q = o.quoteAt == null ? NaN : Number(o.quoteAt);
    if (!Number.isFinite(q)) return "No bookmaker shows a price for this pick now, so it is no pick.";
    var age = now - q;
    if (age < -5 * 60e3 || age > 90 * 60e3) return "The price for this pick is too old to trust, so it is no pick.";
    var e = ev(o.win, o.push, o.price);
    if (!Number.isFinite(e)) return "No bookmaker shows a price for this pick now, so it is no pick.";
    var need = age > 30 * 60e3 ? STALE_EV : 0;
    return e > need ? "" : "The bookmaker pays too little for this pick: at its own win chance it would not earn money over time.";
  }

  /* Settlement basis per market (book's own rule stored on the pick):
     totals/team/period = regulation; handicap = overtime-inclusive. */
  function basis(market) {
    return String(market || "").toLowerCase() === "handicap" ? "ot-inclusive" : "regulation";
  }
  function voidStatus() { return "void"; } /* void is not push */

  var api = { scope: scope, groups: groups, lineSane: lineSane, verified: verified,
    ev: ev, priceGate: priceGate, basis: basis, voidStatus: voidStatus, STALE_EV: STALE_EV };
  if (typeof window !== "undefined") window.IHBatch1 = api;
  if (typeof globalThis !== "undefined") globalThis.IHBatch1 = api;
})();
