/* PART of index.html. Inside , piece 2 of 4. */


  function eventKeyOf(b) {
    var lg = lower(b && b.league) || "unknown";
    var id = b && (b.eventIdVerified && b.eventId ? b.eventId : b.eventKey || b.eventId || b.id);
    if (id != null && String(id).trim() !== "") return lg + "|" + String(id);
    var a = normName(b && b.teamAName), c = normName(b && b.teamBName), t = num(b && b.eventDateMs);
    return a && c && isMs(t) && t < 8e15 ? lg + "|" + a + "~" + c + "|" + new Date(t).toISOString().slice(0, 10) : "";
  }
  function competitionOf(b) {
    var c = b && (b.competitionId != null ? b.competitionId : b.fixtureMeta && (b.fixtureMeta.competitionId || b.fixtureMeta.tournamentId));
    return c == null || c === "" ? null : String(c);
  }
  function resultOf(m) {
    var r = String(m && m.result || "").toUpperCase();
    return r === "WIN" || r === "LOSS" || r === "PUSH" ? r : null;
  }
  function sideOf(m) {
    var s = String(m && (m.side || "") || "").toUpperCase();
    if (s === "OVER" || s === "UNDER" || s === "A" || s === "B" || s === "HOME" || s === "AWAY") return s;
    var p = String(m && (m.originalPick || m.pick) || "").toUpperCase();
    if (/\bOVER\b/.test(p)) return "OVER";
    if (/\bUNDER\b/.test(p)) return "UNDER";
    return s || null;
  }
  /* two lists of the same games; a list that is not there at all takes nothing from the other */
  function pairClean(x, y) {
    if (!Array.isArray(x) || !Array.isArray(y) || !x.length || !y.length) return [finiteList(x), finiteList(y)];
    var a = [], b = [];
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var u = num(x[i]), w = num(y[i]); if (u !== null && w !== null) { a.push(u); b.push(w); } }
    return [a, b];
  }
  function seriesOf(b, mk) {
    var s = b && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk];
    if (!s || typeof s !== "object") return null;
    var a = pairClean(s.aS, s.aA), b2 = pairClean(s.bS, s.bA), h = pairClean(s.aH, s.bH);
    return { aS: a[0], aA: a[1], bS: b2[0], bA: b2[1], aH: h[0], bH: h[1] };
  }
  function seriesDepth(s) {
    if (!s) return 0;
    return Math.min(s.aS.length, s.aA.length, s.bS.length, s.bA.length);
  }

  function classifyRecord(b, m) {
    var reasons = [], hard = [], partial = [];
    var mk = lower(m && m.marketKey);
    var cap = num(b && b.capturedAtMs), ev = num(b && b.eventDateMs);
    if (!isMs(ev) && !(b && b.eventId)) return { status: STATUS.UNREPAIRABLE, reasons: ["no_event_date_and_no_event_id"] };
    if (!isMs(cap)) hard.push("capture_time_missing");
    if (isMs(cap) && isMs(ev) && cap >= ev) hard.push("captured_at_or_after_start");
    if (b && b.homeAwayReversedWarning) hard.push("home_away_reversed_warning");
    if (b && normName(b.teamAName) && normName(b.teamAName) === normName(b.teamBName)) hard.push("team_a_equals_team_b");
    if (!mk || mk === "unknown") hard.push("market_unknown");
    var res = resultOf(m), act = num(m && m.actualValue), line = num(m && m.line), side = sideOf(m);
    if (res && act === null) hard.push("result_without_actual_value");
    if (res && act !== null && line !== null && (side === "OVER" || side === "UNDER") && String(m.decision || "").toUpperCase() !== "NO PLAY") {
      var expect = act === line ? "PUSH" : ((side === "OVER") === (act > line) ? "WIN" : "LOSS");
      if (expect !== res) hard.push("grading_mismatch");
    }
    if (!isMs(ev)) partial.push("event_date_missing");
    if (!(b && b.eventIdentityVerified === true)) partial.push("event_identity_unverified");
    if (!competitionOf(b)) partial.push("competition_id_missing");
    if (res && act !== null && side !== "OVER" && side !== "UNDER" && mk !== "w_ou" && String(m.decision || "").toUpperCase() !== "NO PLAY") { var ownSide = side === "TEAM_A" || side === "TEAM_B", d = mk === "handicap" ? (line === null ? null : act + line) : mk === "winner" ? act : null, fits = !ownSide || d === null ? null : Math.abs(d) < 1e-9 ? "PUSH" : (side === "TEAM_A") === (d > 0) ? "WIN" : "LOSS"; if (fits && fits !== res) hard.push("grading_mismatch"); }
    if (line === null && mk !== "winner") partial.push("no_market_line");
    var s = seriesOf(b, mk), depth = seriesDepth(s);
    if (!s) partial.push("no_captured_input_series");
    else if (depth < WINDOW) partial.push("series_short");
    if (hard.length) return { status: STATUS.QUARANTINED, reasons: hard.concat(partial) };
    reasons = partial;
    return { status: reasons.length ? STATUS.PARTIAL : STATUS.VERIFIED, reasons: reasons, seriesDepth: depth };
  }

