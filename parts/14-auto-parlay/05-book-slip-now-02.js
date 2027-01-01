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

/* LOCKED NOTE #53 (1 Jan 2027): booking is a Bangbet code only, at
   most 50 legs; Diana converts it to SportyBet herself. Odds ride
   along only inside the Bangbet booking payload. */
async function bookSafe(accepted, skipped, say) {
  if (accepted.length > 50) throw new Error("one Bangbet code holds at most 50 games. Use Split into codes; nothing was sent");
  try {
    var r = await root.BangBook.make(accepted, { sport: 4, name: function (v) { return legName(v.game); } });
    (r.out || []).forEach(function (x) { skipped.push(x); });
    if (!r.legs.length) throw new Error("Bangbet left out every game; nothing is on a code");
    return { code: r.code, legs: r.legs, out: r.out || [], moved: r.moved || [], checked: r.checked };
  } catch (e) { (e && e.out || []).forEach(function (x) { skipped.push(x); }); throw e; }
}
async function bangCode(legs, label, batch) {
  try {
    var skipped = [], r = await bookSafe(legs, skipped);
    if (!codesLost.bk) bkLoad(); BK.codes = BK.codes.filter(function (c) { return c.code !== r.code; }); bkSave();
    bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, skipped, r.moved);
    return "Bangbet code " + r.code + " holds " + r.legs.length + " of " + legs.length + " game" + (legs.length === 1 ? "" : "s") + (r.checked ? "" : ", not opened again to check") + ": it is in Booked codes below, ready for the converter";
  } catch (e) { return "No Bangbet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""); }
}
function bangHtml(t) { return t ? '<div class="apMuted" data-bang="1" style="padding:2px 0">' + esc(t) + "</div>" : ""; }

function sortByKickoff(items, gameOf) {
  return items.map(function (x, i) { var t = startMs(gameOf(x)); return { x: x, i: i, t: isFinite(t) ? t : 9e15 }; })
    .sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); }).map(function (o) { return o.x; });
}
 
