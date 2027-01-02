/* PART of index.html. Inside , piece 5 of 7. */
/* Design: before booking, each leg is matched once more to the listed game: same match, same line, same side. */
/* LOCKED INPUT ihBookmakerValidateLiveSelection: owner order, do not change. */
/* the lines with the pick's own number in the place of the main line: gives the market and the side of a pick that has no saved selection */
function ihLinesAt(b, lines) { var f = AP_FIELD[String(b.marketKey || "").toLowerCase()], r = lines[f], o = {}; if (r) o[f] = Object.assign({}, r, { line: usedLine(b), specifier: String(r.specifier || "").replace(/total=[^|&]*/, "total=" + usedLine(b)), ladder: [] }); return o; }
/* the lines the bookmaker lists now for the market of a pick, in the form SlipBook reads. The two sides are written as 12 (OVER) and 13 (UNDER). */
function ihBookRows(b, L) {
  var rec = L.lines[AP_FIELD[String(b.marketKey || "").toLowerCase()]], ok = {}; if (!rec) return [];
  [rec].concat(rec.ladder || []).forEach(function (r) { ok[String(r.specifier)] = 1; });
  return L.markets.filter(function (m) { return m && String(m._rid != null ? m._rid : m.id) === String(rec.marketId) && ok[String(m.specifier || "")]; }).map(function (m) {
    var o = ihBookmakerOutcomeIds(m), by = function (id, as) { var x = (m.outcomes || []).filter(function (y) { return y && String(y.id) === String(id); })[0]; return x && { id: as, isActive: x.isActive }; };
    return { id: rec.marketId, specifier: m.specifier, status: m.status, suspended: m.suspended, favourite: String(m.specifier) === rec.specifier ? 1 : 0, outcomes: [by(o.over, "12"), by(o.under, "13")].filter(Boolean) };
  });
}
function ihBookmakerValidateLiveSelection(g) {
  if (!g || !g.best) return { ok: false, reason: "no pick" };
  var L = linesOfGame(g), k = g.best.book || {};
  if (!L) return _ihSpListCache && _ihSpListCache.complete ? { ok: false, reason: "not in the line list (started or taken off)" } : k.eventId && k.marketId && k.specifier && k.outcomeId ? { ok: true, book: k } : { ok: false, reason: "the line list is not read yet, tap Book again" };
  var id = digitsId(L.sbId) || digitsId(k.eventId) || digitsId(g.value), leg = legOf(g.best, L.lines, id), sure = !!digitsId(L.sbId);
  /* Design (owner's order of 23 Dec 2026): a line that has moved is no reason to leave the game out. The leg goes to the bookmaker's line of now, and is named under the code. */
  var others = function () { var best = Object.assign({}, g.best, { book: Object.assign({}, leg || (k.marketId && k.specifier && k.outcomeId ? k : legOf(g.best, ihLinesAt(g.best, L.lines), id)), { eventId: "sr:match:" + id }) }); return id ? root.SlipBook.others(Object.assign({}, g, { best: best }), ihBookRows(g.best, L), function (x) { return { game: x, book: Object.assign({}, x.best.book), sr: sure, others: others }; }) : []; };
  if (leg) return { ok: true, game: g, book: leg, sr: sure, others: others };
  var moved = others()[0];
  return moved ? Object.assign({ ok: true }, moved) : { ok: false, reason: "line " + lineOf(g.best) + " is gone and no other line of this market fits our own number" };
}
/* END LOCKED INPUT */
 



function bookBaseUrl() { return (typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL) ? WORKER_BASE_URL : "https://thebetceo-icehockey.dianatiaseca06.workers.dev"; }
function legName(g) { return (g && g.home) + " vs " + (g && g.away); }
/* used in a random code: under the number of SportyBet, or under its own while that is not known yet */
function usedAlready(g) { return !!(g && (RND.used[bookIdOf(g)] || RND.used[g.key])); }
function bookIdOf(g) { var k = g && g.best && g.best.book; return String((k && k.eventId) || (g && g.key) || ""); }
function movedHtmlOf(moved) { return moved && moved.length ? '<div class="apMuted" style="padding:6px 0">Booked on the line of now: ' + moved.map(esc).join(" · ") + "</div>" : ""; }
function skipHtmlOf(skipped) { return skipped.length ? '<div class="apMuted" style="padding:6px 0">Not booked (skipped): ' + skipped.map(esc).join(" · ") + "</div>" : ""; }
 
/* a match that stands twice in the slip is booked once: SportyBet refuses a slip with two legs of one match */
function onceEach(list, skipped) {
  var seen = Object.create(null); return list.filter(function (g) {
    var k = g && g.best && g.best.book, id = String(k && k.eventId || g && g.value || "").trim().replace(/^sr:match:/i, ""); if (!/\d$/.test(id)) return true;
    if (seen[id]) { skipped.push(legName(g) + " (stands twice in the slip)"); return false; } seen[id] = 1; return true;
  });
}
function preflightLegs(snapshot) {
  var candidates = [], skipped = [];
  snapshot.forEach(function (g) {
    var b = g && g.best, k = b && b.book, name = legName(g);
    if (!b) skipped.push(name + " (no pick)");
    else if (hasStarted(g)) skipped.push(name + " (already started)");
    else candidates.push(g);
  });
  return { candidates: onceEach(candidates, skipped), skipped: skipped };
}
 
async function validateLegs(candidates, skipped) {
  try { await ihSportyGetList(bookBaseUrl(), IH_SP_LOOKUP_PAGES, false); } catch (_e) {}
  var accepted = [];
  candidates.forEach(function (g) {
    var check = ihBookmakerValidateLiveSelection(g);
    if (!check.ok) skipped.push(legName(g) + " (" + check.reason + ")"); else accepted.push({ game: check.game || g, book: check.book, sr: check.sr === true, sure: check.sr === true, others: check.others });
  });
  return accepted; /* no price look: odds decide nothing (1 Jan 2027) */
}

/* LOCKED NOTE #56 (owner, 2 Jan 2027): book SportyBet directly.
   Bangbet picks are translated to SportyBet catalogue ids (event,
   market, specifier, outcome) and booked as one SportyBet code of at
   most 50 legs; no converter. The no-Bangbet-code part is superseded
   by #57: a double tap books Bangbet only instead (bangCode below).
   Main line/market only
   (#54): a refused leg may move only to the current main line, never
   an alternate, and winner/other markets never book. Odds are
   display only: shown beside the booked code when the catalogue
   carries them, never a gate, rank or stored pick field. */
var IH_CATALOGUE_MARKET = { "225": "18", "227": "19", "228": "20", "223": "410",
  "18": "18", "19": "19", "20": "20", "446": "446", "410": "410" };
function translateBook(k) {
  var marketId = IH_CATALOGUE_MARKET[String(k && k.marketId || "")];
  var specifier = String(k && k.specifier || "").replace(/&/g, "|").replace(/\|+$/, "");
  var outcomeId = String(k && k.outcomeId || "");
  if (marketId === "410" && outcomeId === "1") outcomeId = "1714";
  if (marketId === "410" && outcomeId === "2") outcomeId = "1715";
  if (!marketId || !outcomeId || !/(?:^|\|)(?:total|hcp)=[+-]?\d+(?:\.\d+)?(?:$|\|)/.test(specifier)) return null;
  if ((marketId !== "410" && outcomeId !== "12" && outcomeId !== "13") ||
      (marketId === "410" && outcomeId !== "1714" && outcomeId !== "1715")) return null;
  return { eventId: String(k.eventId || ""), marketId: marketId, specifier: specifier, outcomeId: outcomeId };
}
/* catalogue odds of this leg's main line, for display only; null when
   the catalogue carries none — the leg still books exactly the same */
function displayOddsOf(v) {
  try {
    var L = linesOfGame(v.game), k = translateBook(v.book); if (!L || !k) return null;
    var m = (L.markets || []).filter(function (x) {
      var id = String(x && (x._rid != null ? x._rid : x.id) || "");
      return (id === k.marketId || IH_CATALOGUE_MARKET[id] === k.marketId) &&
        String(x.specifier || "").replace(/&/g, "|").replace(/\|+$/, "") === k.specifier;
    })[0]; if (!m) return null;
    var ids = ihBookmakerOutcomeIds(m);
    var want = k.outcomeId === "12" ? ids.over : k.outcomeId === "13" ? ids.under : k.outcomeId;
    var o = (m.outcomes || []).filter(function (x) { return x && (String(x.id) === String(want) || String(x.id) === k.outcomeId); })[0];
    var odds = o ? Number(o.odds != null ? o.odds : o.paid) : NaN;
    return odds > 1 && odds < 1000 ? odds : null;
  } catch (_e) { return null; }
}
function oddsTextOf(booked) {
  var rows = (booked && booked.legs || []).map(function (v) {
    var o = v.displayOdds; return o ? legName(v.game) + " @ " + Number(o).toFixed(2) : "";
  }).filter(Boolean);
  return rows.length ? "Odds (display only): " + rows.join(" · ") : "";
}
async function postBook(part) {
  /* sr: the number was read from SportyBet itself. Without it the
     worker finds the game by its teams and start, and translates the
     ids again before SportyBet sees them. */
  var legs = part.map(function (v) {
    return Object.assign({ sr: v.sr === true, home: String(v.game.home || ""),
      away: String(v.game.away || ""), start: startMs(v.game) || null }, translateBook(v.book));
  });
  var res = await ihFetchT(bookBaseUrl() + "/sporty/book",
    { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ selections: legs }), cache: "no-store" }, 45000);
  var js = await res.json().catch(function () { return null; });
  var code = js && (js.bookingCode || js.code || js.shareCode || (js.data && js.data.shareCode));
  if (!res.ok || !code) throw root.SlipBook.no((js && (js.error || js.message)) || ("worker answered " + res.status), js, res.status);
  postBook.dropped = js && Array.isArray(js.dropped) ? js.dropped : [];
  return String(code);
}
async function bookSafe(accepted, skipped, say) {
  if (accepted.length > 50) throw new Error("one SportyBet code holds at most 50 games. Use Split into codes; nothing was sent");
  var legs = [], out = [];
  accepted.forEach(function (v) {
    if (translateBook(v.book)) legs.push(v);
    else out.push(legName(v.game) + " (not a SportyBet catalogue main market/line)");
  });
  out.forEach(function (x) { skipped.push(x); });
  if (!legs.length) { var none = new Error("SportyBet has none of these selections in its catalogue"); none.out = out; throw none; }
  try {
    var r = await root.SlipBook.run(legs, {
      send: async function (part) { postBook.dropped = []; var c = await postBook(part);
        return { code: c, dropped: postBook.dropped }; },
      name: function (v) { return legName(v.game); },
      sure: function (v) { return v.sure === true; },
      others: function (v) { return v.others ? v.others() : []; },
      say: function (t) { if (say && say.innerHTML !== undefined) say.innerHTML = '<div class="apMuted">' + esc(t) + "</div>"; }
    });
    (r.out || []).forEach(function (x) { skipped.push(x); });
    if (!r.legs.length) throw new Error("SportyBet left out every game; nothing is on a code");
    r.legs.forEach(function (v) { v.displayOdds = displayOddsOf(v); }); /* display only */
    r.moved = root.SlipBook.moved(r.legs, function (v) { return legName(v.game); });
    r.out = out.concat(r.out || []); r.oddsText = oddsTextOf(r);
    return r;
  } catch (e) { (e && e.out || []).forEach(function (x) { skipped.push(x); }); throw e; }
}

/* Owner 2 Jan 2027 (#57): Bangbet code only on a double tap of Book on
   SportyBet; a single tap books SportyBet only and no Bangbet backup is
   made beside it (Split/Random stay SportyBet only too). Bangbet sport
   id 4 is this engine's own, from its history (4069631). The shared
   slip-bangbet.js asks Slip.worth on a moved line; odds decide nothing
   here (#53), so worth is handed in as always-empty: a moved line is
   taken when the pick still holds on it, never priced. */
async function bangCode(legs, label, batch) {
  try {
    var skipped = [];
    var slip = Object.assign({}, root.SlipBook, { worth: function () { return ""; } });
    var r = await root.BangBook.make(legs, { sport: 4, slip: slip, name: function (v) { return legName(v.game); } });
    (r.out || []).forEach(function (x) { skipped.push(x); });
    if (!r.legs.length) throw new Error("Bangbet left out every game; nothing is on a code");
    bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, skipped, r.moved);
    return "Bangbet code " + r.code + " holds " + r.legs.length + " of " + legs.length + " game" + (legs.length === 1 ? "" : "s") + (r.checked ? "" : ", not opened again to check") + ": it is in Booked codes below";
  } catch (e) { return "No Bangbet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""); }
}
function bangHtml(t) { return t ? '<div class="apMuted" data-bang="1" style="padding:2px 0">' + esc(t) + "</div>" : ""; }

function sortByKickoff(items, gameOf) {
  return items.map(function (x, i) { var t = startMs(gameOf(x)); return { x: x, i: i, t: isFinite(t) ? t : 9e15 }; })
    .sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); }).map(function (o) { return o.x; });
}
 
