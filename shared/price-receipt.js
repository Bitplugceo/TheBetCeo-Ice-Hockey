/* === PRICE-RECEIPT BEGIN === */
/* the same text in ice hockey, American football, tennis and baseball: shared/price-receipt.js. Basketball had it first (its own parts); football keeps the same facts in its own short pick */
/* Design (owner's orders of 30 and 31 Dec 2026): every pick keeps a receipt of what it was made against: the bookmaker, the market, the line, both prices and when they were read, or PRICE_MISSING with the reason.
   It is written once, when the pick is made, and never changed: a moved line, a new prediction or the result does not touch it. Unknown stays unknown: nothing is filled in. The engine only knows it, no page shows a price;
   a page may say how many picks have one.
   make(x): the receipt; missing(p, reason); keep(old, x): a priced one is never replaced; clean(r): what a server takes from a phone; count(picks): { total, priced, missing, byBook, byReason }; words(picks) */
(function (root, make) { var m = make(); if (typeof module === "object" && module.exports) module.exports = m; root.PriceReceipt = m; })(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  var SCOPE = { ft: "full_game", handicap: "full_game", hcp: "full_game", ml: "full_game", tg: "full_game", gh: "full_game", team_a: "team_a_total", tth: "team_a_total", pa: "team_a_total", team_b: "team_b_total", tta: "team_b_total", pb: "team_b_total", p1: "period_1", h1: "first_half", fh: "first_set", sh: "second_set" };
  var SIDE = { over: "over", under: "under", home: "home", away: "away", team_a: "home", team_b: "away", a: "home", b: "away" };
  var WHY = ["PRICE_NOT_PUBLISHED", "LINE_MISSING", "SIDE_UNKNOWN", "MARKET_NOT_IN_STASH", "LINE_NOT_IN_LADDER", "NO_PRICE_PASS_RECEIPT", "NO_RECEIPT_RECORDED"], FIELDS = ["v", "status", "reason", "book", "marketKey", "scope", "marketId", "specifier", "outcomeId", "side", "line", "price", "oppositePrice", "mainLine", "quoteAt", "capturedAt", "snapshotAgeMs", "sourceRoute", "eventId"];
  function num(v) { return (typeof v === "number" || typeof v === "string" && v.trim() !== "") && isFinite(Number(v)) ? Number(v) : null; }
  function price(v) { v = num(v); return v !== null && v > 1 && v < 1000 ? v : null; }
  function text(v, n) { return v === null || v === undefined || String(v) === "" ? null : String(v).slice(0, n); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function book(v) { v = String(v == null ? "" : v).trim().toLowerCase(); return /sporty/.test(v) ? "sportybet" : v.slice(0, 40) || "unknown"; }
  function scope(mk) { mk = String(mk == null ? "" : mk).toLowerCase(); return has(SCOPE, mk) ? SCOPE[mk] : mk || "unknown"; }
  function side(v) { v = String(v == null ? "" : v).toLowerCase(); return has(SIDE, v) ? SIDE[v] : ""; }
  function why(v) { return WHY.indexOf(v) >= 0 ? v : WHY[0]; }
  function build(x, now) {
    x = x || {}; var p = price(x.price), t = num(x.quoteAt), mk = String(x.marketKey == null ? "" : x.marketKey).toLowerCase().slice(0, 24), l = num(x.line); t = t !== null && t > 0 ? t : null;
    return { v: 1, status: p !== null ? "PRICED" : "PRICE_MISSING", reason: p !== null ? null : why(x.reason), book: book(x.book), marketKey: mk, scope: scope(mk), marketId: text(x.marketId, 24), specifier: text(x.specifier, 80), outcomeId: text(x.outcomeId, 24), side: side(x.side),
      line: l === null ? null : l + 0 || 0, price: p, oppositePrice: price(x.oppositePrice), mainLine: typeof x.mainLine === "boolean" ? x.mainLine : null, quoteAt: t, capturedAt: now, snapshotAgeMs: t !== null ? Math.max(0, now - t) : null, sourceRoute: text(x.sourceRoute, 40) || "line-stash", eventId: text(x.eventId, 90) || "" };
  }
  function make(x) { return build(x, Date.now()); }
  function missing(p, reason) { p = p || {}; return make({ marketKey: p.marketKey, side: p.side, line: p.line, reason: reason, sourceRoute: "none" }); }
  function priced(r) { return !!r && typeof r === "object" && r.status === "PRICED" && price(r.price) !== null; }
  function keep(old, x) { return priced(old) ? old : make(x); }
  /* what comes from a phone: the same fields, each made again from what was sent, never longer than it has to be */
  function clean(r) {
    if (!r || typeof r !== "object" || Array.isArray(r)) return null; var at = num(r.capturedAt); if (!(at > 0)) return null;
    return build(r, at);
  }
  function count(picks) {
    var o = { total: 0, priced: 0, missing: 0, byBook: {}, byReason: {} };
    (Array.isArray(picks) ? picks : []).forEach(function (p) {
      if (!p || typeof p !== "object") return; o.total++; var r = p.priceReceipt && typeof p.priceReceipt === "object" ? p.priceReceipt : null, k;
      if (priced(r) || !r && (price(p.paidAtPick) || price(p.paid))) { o.priced++; k = r ? r.book : "unknown"; o.byBook[k] = (o.byBook[k] || 0) + 1; }
      else { o.missing++; k = r ? why(r.reason) : "NO_RECEIPT_RECORDED"; o.byReason[k] = (o.byReason[k] || 0) + 1; }
    });
    return o;
  }
  function words(picks) { var c = count(picks); return c.total ? " • priced receipts " + c.priced + "/" + c.total : ""; }
  /* the bookmaker and the time of every market of one game: { "id#specifier": { book, at } } */
  function key(id, spec) { return String(id == null ? "" : id) + "#" + String(spec == null ? "" : spec).replace(/&/g, "|"); }
  function sources(markets) { var o = {}; (Array.isArray(markets) ? markets : []).forEach(function (m) { if (m && m.book) o[key(m._rid != null ? m._rid : m.id, m.specifier)] = { book: String(m.book), at: num(m.at) }; }); return o; }
  function from(map, id, spec) { var k = key(id, spec); return map && typeof map === "object" && has(map, k) ? map[k] : null; }
  return { sources: sources, from: from, make: make, missing: missing, keep: keep, clean: clean, priced: priced, count: count, words: words, book: book, scope: scope, FIELDS: FIELDS, WHY: WHY };
});
/* === PRICE-RECEIPT END === */
