/* PART of index.html. Inside , piece 6 of 7. */
async function runSplit() {
  var m = multiBegin(); if (!m) return;
  var n = multiN(), skipped = [];
  try {
    var pf = preflightLegs(m.snapshot); skipped = pf.skipped;
    m.out.innerHTML = '<div class="apMuted">Checking ' + pf.candidates.length + ' game' + (pf.candidates.length === 1 ? "" : "s") + '…</div>';
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipChanged(m)) { m.out.innerHTML = '<div class="apNote">The displayed slip changed while the lines were being checked. Review it and tap again; nothing was submitted.</div>'; return; }
    if (!accepted.length) { m.out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the line check.</div>' + skipHtmlOf(skipped); return; }
    accepted = sortByKickoff(accepted, function (v) { return v.game; });
    var chunks = []; for (var i = 0; i < accepted.length; i += n) chunks.push(accepted.slice(i, i + n));
    if (!splitIsCorrect(chunks, accepted.length, n)) { m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Split check failed: the codes were not in exact kickoff order, so nothing was booked.</div>' + skipHtmlOf(skipped); return; }
    var noTime = accepted.filter(function (v) { return !isFinite(startMs(v.game)); }).length;
    var bangs = [], told = 0, cards = [], failed = 0, gone = 0 /* refused while a code was booked */, okCodes = 0, batchId = "s" + Date.now() + "_" + (++bkBatchSeq);
    for (var c = 0; c < chunks.length; c++) {
      if (m.btn) m.btn.textContent = "Booking code " + (c + 1) + "/" + chunks.length + "…";
      var ch = chunks[c], times = function (l) { return l.length ? fmtTime(l[0].game) + (l.length > 1 ? " – " + fmtTime(l[l.length - 1].game) : "") : ""; }, range = times(ch);
      bangs.push(bangCode(ch, "Bangbet code " + (c + 1) + " of " + chunks.length + " (backup) · " + range, batchId));
      try {
        var booked = await bookSafe(ch, skipped, m.out), code = booked.code; gone += ch.length - booked.legs.length; ch = booked.legs; range = times(ch);
        okCodes++;
        bkAdd(code, "Split code " + (c + 1) + " of " + chunks.length + " · " + range, ch.map(function (v) { return legLine(v.game); }), batchId, skipped.slice(told), booked.moved); told = skipped.length;
      } catch (e) {
        failed++; told = skipped.length; /* its games belong to this code, not to the next */ cards.push('<div class="apNote" style="color:#d92d2a">Code ' + (c + 1) + " of " + chunks.length + " (" + ch.length + " games, " + esc(range) + ") could not be booked: " + esc(e && e.message ? e.message : e) + "</div>");
      }
      m.out.innerHTML = '<div class="apMuted" style="padding:4px 0">' + (accepted.length - gone) + " valid game" + (accepted.length - gone === 1 ? "" : "s") + " → " + okCodes + "/" + chunks.length + " code" + (chunks.length === 1 ? "" : "s") + " booked" + (skipped.length ? " · " + skipped.length + " skipped" : "") + (noTime ? " · " + noTime + " without a kickoff time placed last" : "") + (okCodes ? " · codes are in Booked codes below" : "") + "</div>" + goneOn(m) + cards.join("") + skipHtmlOf(skipped);
    }
    m.out.innerHTML += (await Promise.all(bangs)).map(bangHtml).join("");
  } catch (e) {
    m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not split: ' + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped);
  } finally { multiEnd(m); }
}
 
async function runRandom(allowPartial) {
  var m = multiBegin(); if (!m) return;
  var n = multiN(), skipped = [];
  try {
    var pf = preflightLegs(m.snapshot); skipped = pf.skipped;
    m.out.innerHTML = '<div class="apMuted">Checking ' + pf.candidates.length + ' game' + (pf.candidates.length === 1 ? "" : "s") + '…</div>';
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipChanged(m)) { m.out.innerHTML = '<div class="apNote">The displayed slip changed while the lines were being checked. Review it and tap again; nothing was submitted.</div>'; return; }
    var pool = accepted.filter(function (v) { return !usedAlready(v.game); });
    if (!accepted.length) { m.out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the line check.</div>' + skipHtmlOf(skipped); return; }
    if (!pool.length) { m.out.innerHTML = '<div class="apNote">All ' + accepted.length + ' valid games are already inside random codes. Tap <b>Clear random</b> to start over.</div>' + skipHtmlOf(skipped); return; }
    if (pool.length < n && !allowPartial) {
      m.out.innerHTML = '<div class="apNote">Only ' + pool.length + ' unused valid game' + (pool.length === 1 ? "" : "s") + ' left (you asked for ' + n + '). No code was booked.<div style="margin-top:8px"><button type="button" class="apTool pri" data-act="rand-partial" style="justify-content:center">🔀 Book the remaining ' + pool.length + '</button></div></div>' + skipHtmlOf(skipped);
      return;
    }
    var pick = shuffled(pool).slice(0, n);
    if (m.btn) m.btn.textContent = "Booking " + pick.length + " random leg" + (pick.length === 1 ? "" : "s") + "…";
    var bang = bangCode(pick, "Bangbet code (backup of a random code)", null).then(bangHtml);
    var asked = pick.length, booked = await bookSafe(pick, skipped, m.out).catch(async function (e) { m.bang = await bang; throw e; }), code = booked.code; pick = booked.legs;
    if (!codesLost.rnd) rndLoad(); /* another tab may have booked since: its codes stay */
    pick.forEach(function (v) { RND.used[bookIdOf(v.game)] = Date.now(); if (v.game && v.game.key) RND.used[v.game.key] = Date.now(); });
    RND.codes.push({ code: code, ts: Date.now(), legs: pick.map(function (v) { return legLine(v.game); }), out: skipped.slice(0, 50), moved: (booked.moved || []).slice(0, 50) });
    if (RND.codes.length > BK_MAX) RND.codes = RND.codes.slice(-BK_MAX);
    rndSave(); renderRand();
    var left = pool.length - asked; /* a game that SportyBet refused is not left over */
    m.out.innerHTML = '<div class="apMuted" style="padding:4px 0">Random code booked · ' + pick.length + ' game' + (pick.length === 1 ? "" : "s") + ' · ' + left + ' unused valid game' + (left === 1 ? "" : "s") + ' left' + (skipped.length ? " · " + skipped.length + " skipped" : "") + "</div>" + goneOn(m) + await bang + movedHtmlOf(booked.moved) + skipHtmlOf(skipped);
    updateMultiHint();
  } catch (e) {
    m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book random picks: ' + esc(e && e.message ? e.message : e) + "</div>" + (m.bang || "") + skipHtmlOf(skipped);
  } finally { multiEnd(m); }
}
