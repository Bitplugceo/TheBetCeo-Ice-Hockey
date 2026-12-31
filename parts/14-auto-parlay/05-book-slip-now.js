/* PART of index.html. Inside , piece 5 of 7. */
  function slipSnapshotKey(sel) {
    return JSON.stringify((Array.isArray(sel) ? sel : []).map(function (g) {
      var b = g && g.best || {}, k = b.book || {};
      return [String(g && g.key || ""), String(g && g.home || ""), String(g && g.away || ""), String(g && g.eventDate || ""), String(b.marketKey || ""), String(b.pick || ""), String(b.line == null ? "" : b.line), String(k.eventId || ""), String(k.marketId || ""), String(k.specifier || ""), String(k.outcomeId || ""), String(b.market || ""), String(b.side || ""), String(b.grade || ""), b.win == null ? "" : Number(b.win).toFixed(4), String(b.reach == null ? "" : JSON.stringify(b.reach)), String(b.projection == null ? "" : b.projection)];
    }));
  }
   

  /* the slip holds as many games as "Parlay legs" says, from the top of the table; the split and random codes keep all of them */
function slipSel() { return (Array.isArray(ctx.tableSel) ? ctx.tableSel : []).slice(0, S.cfg.legs); }
function renderBook() {
    var bar = $("apBookBar"), out = $("apBookOut"), sum = $("apBookSum"); if (!bar) return;
    var sel = slipSel();
    var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
    if (ctx.bookKey !== key) { ctx.bookKey = key; if (out) out.innerHTML = ""; var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
    renderMultiTools((ctx.tableSel || []).length);
    var anyPlay = false;
    try { anyPlay = ctx.shown > 0 && scopeGames(dayKeyOf(S.cfg.day)).some(function (g) { return g && g.status === "play" && (g.best || (Array.isArray(g.alts) && g.alts.length)); }); } catch (_e) { anyPlay = false; }
    var layout = "restored-two-view-v2|" + (sel.length ? "slip" : "none") + "|" + (anyPlay ? "t" : "-");
    if (bar.dataset.h !== layout) {
      bar.dataset.h = layout;
      var toggle = anyPlay ? '<button type="button" class="apTool" id="apAllToggle" title="All predictions and backups" aria-label="All predictions and backups" aria-pressed="false"><span>☰</span><small>C</small></button>' : "";
      bar.innerHTML = (sel.length ? '<button type="button" class="apTool pri" id="apBook">🎫 Book on SportyBet</button>' + toggle + '<button type="button" class="apTool" id="apCopySlip">📋 Copy slip</button>' : toggle);
    }
    var tg = $("apAllToggle");
    if (tg) {
      var onNow = ctx.fullView === true;
      tg.className = "apTool" + (onNow ? " on" : "");
      tg.setAttribute("aria-pressed", onNow ? "true" : "false");
      tg.onclick = function () { ctx.fullView = ctx.fullView !== true; render(); };
    }
    if (!sel.length) { if (sum) sum.textContent = ""; return; }
    if (sum) sum.textContent = "Slip · " + snapshot.length + " leg" + (snapshot.length === 1 ? "" : "s");
    var bk = $("apBook");
    if (bk && ctx.bookBusy && !bk.disabled) { bk.disabled = true; bk.textContent = "Checking the legs…"; } /* made anew while a booking runs */
    if (bk) bk.onclick = function () { bookSlip(snapshot, bk, $("apBookOut"), key); };
    var cp = $("apCopySlip");
    if (cp) cp.onclick = function () { copyText(parlayText(sel, dayKeyOf(S.cfg.day)), function (ok) { cp.textContent = ok ? "✅ Copied" : "Copy not available"; clearTimeout(cp._back); cp._back = setTimeout(function () { cp.textContent = "📋 Copy slip"; }, 1800); /* only the newest tap turns the words back */ }); };
  }

   

   
   
  function slipStats(sel) {
    var combined = 1, raw = 1, groups = {};
     
    sel.forEach(function (g) {
      var c = g.cal || { p: g.best.win, raw: g.best.win, lg: g.league, dir: dirOfCand(g.best) };
      combined *= c.p; raw *= c.raw;
      var gk = String(c.lg || g.league) + "|" + String(c.dir || "");
      groups[gk] = (groups[gk] || 0) + 1;
    });
     
    var stress = sel.reduce(function (p, g) {
      var c = g.cal || { p: g.best.win, lg: g.league, dir: dirOfCand(g.best) }, k = groups[String(c.lg || g.league) + "|" + String(c.dir || "")] || 1;
      return p * Math.max(0, c.p - 0.02 - 0.01 * Math.min(k - 1, 3));
    }, 1);
    return { combined: combined, raw: raw, stress: stress };
  }
   
   
   
  function parlayText(sel, dk) {
    var st = slipStats(sel), lines = [];
    lines.push("AUTO PARLAY · " + (S && S.cfg && S.cfg.day === 1 ? "Tomorrow" : "Today") + " · " + sel.length + " leg" + (sel.length === 1 ? "" : "s"));
     
    sel.forEach(function (g, i) {
      var b = g.best;
      lines.push((i + 1) + ". " + fmtTime(g) + " · " + (g.leagueLabel || g.league) + " · " + g.home + " vs " + g.away);
      lines.push("   " + marketLabel(b, g) + ": " + pickLabel(b, g) + " · " + (b.grade ? "grade " + b.grade + " · " : "") + (fin(b.win) ? Math.round(Number(b.win) * 100) + "%" : "NaN"));
    });
     
    lines.push("Product of legs ≈ " + fmtPct(st.combined) + " (assumes independent legs; model " + fmtPct(st.raw) + ", stress " + fmtPct(st.stress) + ")");
    return lines.join("\n");
  }
 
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
 
/* what the bookmaker pays now for a leg, at its own line and side. The two sides of a total or a handicap are written as 12 and 13, whatever numbers the market has */
function ihPriceNow(v) {
  var L = linesOfGame(v.game), k = v.book, m = L && (L.markets || []).filter(function (x) { return x && String(x._rid != null ? x._rid : x.id) === String(k.marketId) && String(x.specifier || "").replace(/&/g, "|") === String(k.specifier || "").replace(/&/g, "|"); })[0]; if (!m) return null;
  var ids = ihBookmakerOutcomeIds(m), all = PriceRule.list([m]), out = String(k.outcomeId), at = function (id) { return id == null ? null : PriceRule.of(all, k.marketId, m.specifier, id); };
  return at(out) || (out === "12" ? at(ids && ids.over) : out === "13" ? at(ids && ids.under) : null);
}
async function validateLegs(candidates, skipped) {
  try { await ihSportyGetList(bookBaseUrl(), IH_SP_LOOKUP_PAGES, false); } catch (_e) {}
  var accepted = [];
  candidates.forEach(function (g) {
    var check = ihBookmakerValidateLiveSelection(g);
    if (!check.ok) skipped.push(legName(g) + " (" + check.reason + ")"); else accepted.push({ game: check.game || g, book: check.book, sr: check.sr === true, sure: check.sr === true, others: check.others });
  });
  return root.SlipBook.paying(accepted, ihPriceNow, function (v, why) { skipped.push(legName(v.game) + " (" + why + ")"); });
}
 
/* Design: SportyBet refuses a whole slip for one leg it does not take; that leg is looked for, left out and named, and the others are booked (SlipBook, the same in all engines). */
async function bookSafe(accepted, skipped, say) {
  try {
    var r = await root.SlipBook.run(accepted, { send: async function (part) { postBook.dropped = []; var c = await postBook(part); return { code: c, dropped: postBook.dropped }; }, name: function (v) { return v.label || legName(v.game); }, sure: function (v) { return v.sure === true; }, others: function (v) { return v.others ? v.others() : []; }, say: function (t) { if (say) say.innerHTML = '<div class="apMuted">' + esc(t) + "</div>"; } });
    r.out.forEach(function (t) { skipped.push(t); }); if (!r.legs.length) throw new Error("SportyBet left out every game; nothing is on a code"); r.moved = root.SlipBook.moved(r.legs, function (v) { return legName(v.game); }); return r;
  } catch (e) { (e && e.out || []).forEach(function (t) { skipped.push(t); }); throw e; }
}
/* Design (owner's order of 31 Dec 2026): the same games get a Bangbet code too, as a backup that the owner turns into a SportyBet code with the converter. It runs beside SportyBet, waits for nothing and
   stops nothing; the code stands in Booked codes as soon as it is there. Returns the words for the text above. */
async function bangCode(legs, label, batch) {
  try {
    var r = await root.BangBook.make(legs, { sport: 4, name: function (v) { return legName(v.game); } });
    if (!codesLost.bk) bkLoad(); BK.codes = BK.codes.filter(function (c) { return c.code !== r.code; }); bkSave(); /* the same slip has the same code: it stands in the list once */
    bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, r.out, r.moved);
    return "Bangbet code " + r.code + " holds " + r.legs.length + " of " + legs.length + " game" + (legs.length === 1 ? "" : "s") + (r.checked ? "" : ", not opened again to check") + ": it is in Booked codes below, ready for the converter";
  } catch (e) { return "No Bangbet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""); }
}
function bangHtml(t) { return t ? '<div class="apMuted" data-bang="1" style="padding:2px 0">' + esc(t) + "</div>" : ""; }
async function postBook(accepted) {
  /* sr: the number was read from SportyBet itself. Without it the server looks the game up by its teams and start. */
  var legs = accepted.map(function (v) { return Object.assign({ sr: v.sr === true, home: String(v.game.home || ""), away: String(v.game.away || ""), start: startMs(v.game) || null }, v.book); });
  var res = await ihFetchT(bookBaseUrl() + "/sporty/book", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ selections: legs }), cache: "no-store" }, 45000);
  var js = await res.json().catch(function () { return null; });
  var code = js && (js.bookingCode || js.code || js.shareCode || (js.data && js.data.shareCode));
  if (!res.ok || !code) throw root.SlipBook.no((js && (js.error || js.message)) || ("worker answered " + res.status), js, res.status);
postBook.dropped = js && Array.isArray(js.dropped) ? js.dropped : [];
  return String(code);
}
 
function sortByKickoff(items, gameOf) {
  return items.map(function (x, i) { var t = startMs(gameOf(x)); return { x: x, i: i, t: isFinite(t) ? t : 9e15 }; })
    .sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); }).map(function (o) { return o.x; });
}
 
function splitIsCorrect(chunks, total, n) {
  var count = 0, prev = -1, seen = {};
  for (var c = 0; c < chunks.length; c++) {
    if (!chunks[c].length || chunks[c].length > n || (c < chunks.length - 1 && chunks[c].length !== n)) return false;
    for (var j = 0; j < chunks[c].length; j++) {
      var g = chunks[c][j].game, t = startMs(g), id = bookIdOf(g) + "|" + (g.best && g.best.book ? g.best.book.marketId + "|" + g.best.book.specifier + "|" + g.best.book.outcomeId : "");
      t = isFinite(t) ? t : 9e15;
      if (t < prev || seen[id]) return false;
      seen[id] = 1; prev = t; count++;
    }
  }
  return count === total;
}
function legLine(g) { return fmtTime(g) + " · " + legName(g) + " — " + marketLabel(g.best, g) + " " + pickLabel(g.best, g); }
 
function bindCopyBox(el) {
  if (!el || el._ihCopyBound) return; el._ihCopyBound = true;
  el.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-copy]") : null; if (!b) return;
    var code = b.getAttribute("data-copy"), label = "📋 Copy code";
    copyText(code, function (ok) { b.textContent = ok ? "✅ Copied" : "Copy not available"; clearTimeout(b._back); b._back = setTimeout(function () { b.textContent = label; }, 1800); });
  });
}
async function bookSlip(sel, btn, out, expectedKey) {
/* the running booking is remembered here, not in its button: the button is made anew when the list changes */
if (!out) return;
if (ctx.bookBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
if (ctx.multiBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
ctx.bookBusy = true;
try { return await bookSlipNow(sel, btn, out, expectedKey); } finally { ctx.bookBusy = false; var nowBk = $("apBook"); if (nowBk && nowBk !== btn) { nowBk.disabled = false; nowBk.textContent = "🎫 Book on SportyBet"; } }
}
async function bookSlipNow(sel, btn, out, expectedKey) {
  if (!out) return;
  var snapshot = Object.freeze((Array.isArray(sel) ? sel : []).slice());
  var snapshotKey = expectedKey || slipSnapshotKey(snapshot);
  if (slipSnapshotKey(makeSlipSnapshot(slipSel())) !== snapshotKey) {
    out.innerHTML = '<div class="apNote">The displayed slip changed before validation. Review it and tap Book again; nothing was submitted.</div>'; return;
  }
  bindCopyBox(out);
  var old = btn ? btn.textContent : ""; if (btn) { btn.disabled = true; btn.textContent = "Checking lines…"; }
  var pf = preflightLegs(snapshot), skipped = pf.skipped;
  if (!pf.candidates.length) {
    out.innerHTML = '<div class="apNote">Nothing to book: none of the ' + snapshot.length + ' displayed games has a complete, not-started SportyBet selection.</div>' + skipHtmlOf(skipped);
    if (btn) { btn.disabled = false; btn.textContent = old; }
    return;
  }
  out.innerHTML = '<div class="apMuted">Checking the match, line and side…</div>';
  var bang = null, batch = "";
  try {
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipSnapshotKey(makeSlipSnapshot(slipSel())) !== snapshotKey) {
      out.innerHTML = '<div class="apNote">The displayed slip changed while the lines were being checked. Review it and tap Book again; nothing was submitted.</div>';
      return;
    }
    if (!accepted.length) {
      out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the line check.</div>' + skipHtmlOf(skipped);
      return;
    }
    btn && (btn.textContent = "Booking " + accepted.length + " valid leg" + (accepted.length === 1 ? "" : "s") + "…");
    batch = "b" + Date.now() + "_" + (++bkBatchSeq); bang = bangCode(accepted, "Bangbet code (backup)", batch);
    var booked = await bookSafe(accepted, skipped, out), code = booked.code; accepted = booked.legs;
    bkAdd(code, "SportyBet booking code", sortByKickoff(accepted, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, skipped, booked.moved);
    out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked · ' + accepted.length + " leg" + (accepted.length === 1 ? "" : "s") + (skipped.length ? " · " + skipped.length + " skipped" : "") + " · code is in Booked codes below</div>" + bangHtml(await bang) + movedHtmlOf(booked.moved) + skipHtmlOf(skipped);
  } catch (e) {
    out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book on SportyBet: ' + esc(e && e.message ? e.message : e) + "</div>" + bangHtml(bang && await bang) + skipHtmlOf(skipped);
  } finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
}

 
var BK = { codes: [] }, BK_KEY = "IH_AP_BOOKINGS_V1", BK_MAX = 60, bkBatchSeq = 0;
/* what the storage gives back is not trusted: texts are texts and lists are lists */
function bkClean(c) {
  var list = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }).slice(0, 51) : []; };
  return { code: c.code, ts: Number.isFinite(Number(c.ts)) ? Number(c.ts) : 0, batch: String(c.batch || c.ts || ""), label: typeof c.label === "string" ? c.label : "Booking code", legs: list(c.legs), out: list(c.out), moved: list(c.moved) };
}
