/* PART of index.html. */
function ihSettleExplicitVoid(pick, competition) {
const kind = ihNotPlayedKind(competition && competition.status);
if (kind !== "wait") return kind === "now";
const raw = pick && (pick.eventDate || pick.gameDate || pick.startTime) || "", start = /^\d{10,13}$/.test(String(raw).trim()) ? Number(raw) * (String(raw).trim().length < 12 ? 1e3 : 1) : Date.parse(raw);
return Number.isFinite(start) && Date.now() - start > IH_SETTLE_POSTPONE_VOID_MS;
}
 
function ihSettleGate(pick, competition, allowPartialSettlement) {
  if (!pick || !competition) return { ok: false, reason: "no data" };
  const _mk = String(pick.marketKey || "").trim().toLowerCase();
  if (ihSettleIsH1Market(_mk) || _mk === "h2" || _mk === "htft") return { ok: false, reason: "half-time markets do not exist in ice hockey" };
   
  const _eligibility = getLeagueMarketEligibility(pick.league || "", _mk);
  if (!_eligibility.playable) return { ok: false, reason: _eligibility.reason || "market is not eligible for this league" };
  const final = ihIsCompetitionFinalStatus(competition);
  const sc = ihSettleScoresFromCompetition(pick, competition, allowPartialSettlement);
  if (!sc) return { ok: false, reason: "no competitors" };
  const _earlyPeriod = _mk === "p1" || _mk === "q1";
  if (!final && !(allowPartialSettlement && _earlyPeriod)) return { ok: false, reason: "not finished" };
  if (_earlyPeriod && !final) {
    const _cc = competition.competitors || [], [ _hh, _aa ] = ihTwoSides(_cc), _qi = Number(_mk.charAt(1)) - 1;
    const _g = (r) => { const x = r && r.linescores && r.linescores[_qi]; const raw = x && typeof x === "object" ? (x.value != null ? x.value : x.displayValue) : x; return ihStrictFinite(raw) ? Number(raw) : NaN; };
    const _qh = _g(_hh), _qa = _g(_aa);
    if (!Number.isFinite(_qh) || !Number.isFinite(_qa) || _qh < 0 || _qa < 0) return { ok: false, reason: "period score not yet available" };
    return { ok: true };
  }
  if ((_mk === "p1" || _mk === "q1") && ![0].every(function (i) { const cc = competition.competitors || []; return cc.length >= 2 && cc.every(function (c) { const x = c && c.linescores && c.linescores[i]; const raw = x && typeof x === "object" ? (x.value != null ? x.value : x.displayValue) : x; return raw != null && raw !== "" && Number.isFinite(Number(raw)) && Number(raw) >= 0; }); })) return { ok: false, reason: "first-period score unavailable" };
  if (ihPeriodMarketKey(_mk) && _mk !== "p1" && _mk !== "q1" && !ihPeriodGoalsFromCompetition(competition)) return { ok: false, reason: "period scores incomplete" };
  if (!(_mk === "p1" || _mk === "q1") && !ihSettleFtPlausible(sc.ftH, sc.ftA)) return { ok: false, reason: "implausible FT score " + sc.ftH + "-" + sc.ftA };
  return { ok: true };
}
 
function settleTrackedPickFromCompetition(pick, competition, allowPartialSettlement = false) {
  /* a pick that was NO PLAY when the game started never counts */
  if (pick && pick.nowOff === true) return "pending";
   
  if (pick && competition && ihSettleExplicitVoid(pick, competition)) {
    pick.actualScore = "VOID";
    pick.voidReason = String((competition.status && competition.status.type && (competition.status.type.description || competition.status.type.name)) || "cancelled");
    pick.engineResultStatus = "push";
    return "push";
  }
  const _gate = ihSettleGate(pick, competition, allowPartialSettlement);
   
  if (!_gate.ok) {
    try { trackerDebug("settle refused (stays pending)", { eventId: pick && pick.eventId, market: pick && pick.marketKey, reason: _gate.reason }); } catch (_d) {}
    return "pending";
  }
  const grade = _settleTrackedPickFromCompetitionCore(pick, competition, allowPartialSettlement);
   
  try {
     
    if (grade && grade !== "pending") {
      const sl = ihPeriodScorelineForPick(pick, competition, allowPartialSettlement);
       
      if (sl) {
        pick.actualScore = sl.text;
        pick.scoreOrientation = sl.orientation;
        if (sl.finalText) { pick.finalScore = sl.finalText; pick.actualScoreBasis = sl.regulation ? "regulation" : "final"; }
        else { delete pick.finalScore; pick.actualScoreBasis = sl.regulation ? "regulation" : "final"; }
      }
    }
  } catch (_sc) {}
  return grade;
}

 
 
function ihScNorm(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
 
function ihScNameMatch(pickName, comp) {
  const p = ihScNorm(pickName);
  if (!p || !comp) return false;
  const t = comp.team || {};
   
   
  const names = [t.displayName, t.shortDisplayName, t.name, t.nickname, t.abbreviation, comp.name, comp.displayName]
    .map(ihScNorm).filter(Boolean);
  return names.some((n) => n === p);
}
 
 

 
 

function ihPeriodScorelineForPick(pick, competition, allowPartialSettlement = false) {
  if (ihPeriodMarketKey(pick && pick.marketKey) || /^q1_team_[ab]$/.test(String(pick && pick.marketKey || "").toLowerCase())) return null;  
  const comps = (competition && competition.competitors) || [];
  const [ home, away ] = ihTwoSides(comps);
  if (!home || !away) return null;
   
const val = v => ihWholeScore(v);
  const per = "ft";
  let h = NaN, a = NaN;
  const fh = val(home.score), fa = val(away.score);
  const mkS = String(pick && pick.marketKey || "").toLowerCase();
  const regMarket = mkS === "ft" || mkS === "team_a" || mkS === "team_b";
  if (regMarket) { const _rg = ihRegulationGoals(competition); h = _rg ? _rg.h : NaN; a = _rg ? _rg.a : NaN; }
  else { h = fh; a = fa; }
  if (!Number.isFinite(h) || !Number.isFinite(a)) return null;

  let aIsHome = null, orientation = "unresolved";
  const hid = String(pick.homeId || pick.teamAId || "");
   
  if (hid && String(home.id ?? "") === hid) { aIsHome = true; orientation = "id"; }
   
  else if (hid && String(away.id ?? "") === hid) { aIsHome = false; orientation = "id"; }
   
  else {
    const teamAName = String(pick.homeTeam || pick.teamAName || pick.teamA || "").trim();
    const teamBName = String(pick.awayTeam || pick.teamBName || pick.teamB || "").trim();
    const aHome = !!teamAName && ihScNameMatch(teamAName, home), aAway = !!teamAName && ihScNameMatch(teamAName, away);
    const bHome = !!teamBName && ihScNameMatch(teamBName, home), bAway = !!teamBName && ihScNameMatch(teamBName, away);
    const direct = aHome && bAway && !aAway && !bHome;
    const reversed = aAway && bHome && !aHome && !bAway;
    if (direct !== reversed) { aIsHome = direct; orientation = "name"; }
    else if (!teamBName && !!teamAName && (aHome !== aAway)) { aIsHome = aHome; orientation = "name"; }
    else if (!teamAName && !!teamBName && (bHome !== bAway)) { aIsHome = bAway; orientation = "name"; }
  }
  if (aIsHome === null) return null;
  const ta = aIsHome ? h : a, tb = aIsHome ? a : h;
  const fA = aIsHome ? fh : fa, fB = aIsHome ? fa : fh;
  const finalText = Number.isFinite(fA) && Number.isFinite(fB) && (fA !== ta || fB !== tb) ? Math.round(fA) + " - " + Math.round(fB) : null;
  return { a: ta, b: tb, period: per, orientation, text: ta + " - " + tb, regulation: regMarket, finalText: finalText };
}
 
/* a text that says "it is over" and nothing else: Final, Ended, Final/OT, Finished after overtime */
function ihFinalWord(v) {
return /^(?:final|finished|completed?|ended)(?:[^a-z0-9]*(?:after |in )?(?:\d*\s*ot|aot|overtime)[^a-z0-9]*)?$/i.test(String(v || "").trim());
}
function ihIsCompetitionFinalStatus(competition) {
  if (!competition || typeof competition !== "object") return false;
  var status = competition.status || {}, isStatusObject = status && typeof status === "object";
  var type = isStatusObject && status.type && typeof status.type === "object" ? status.type : {};
  if (typeof ihCompetitionNotPlayed === "function" && ihCompetitionNotPlayed(status)) return false;
  if (competition.completed === true || (isStatusObject && status.completed === true) || type.completed === true) return true;
  var statusText = typeof status === "string" ? status : "";
  var state = String(type.state || (isStatusObject ? status.state : "") || statusText).trim().toLowerCase();
  var name = String(type.name || (isStatusObject ? status.name : "") || statusText).trim().toLowerCase();
  
  if (["post", "final", "finished", "complete", "completed", "ended", "status_final"].includes(state)) return true;
  if (["status_final", "final", "finished", "completed", "complete", "ended"].includes(name)) return true;
  if ([ "pre", "in", "live" ].includes(state)) return false;
return [ type.description, type.shortDetail, isStatusObject ? status.description : "", isStatusObject ? status.shortDetail : "", competition.statusDescription, statusText ].some(ihFinalWord);
}
