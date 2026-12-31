/* PART of index.html. */
function ihCompetitionMatchesTrackedPick(pick, competition) {
  if (!pick || !competition) return false;
   
  const compLeague = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(competition.league || competition.leagueKey || competition._league || "") : String(competition.league || competition.leagueKey || competition._league || "").toLowerCase().trim());
  if (compLeague && (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league || "") : String(pick.league || "").toLowerCase().trim()) && compLeague !== (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league) : String(pick.league).toLowerCase().trim())) return false;
  const comps = Array.isArray(competition.competitors) ? competition.competitors : [];
  if (comps.length < 2) return true;  
  const [home, away] = ihTwoSides(comps);
  if (!home || !away || home === away) return false;
  const ids = [String(pick.homeId || pick.teamAId || ""), String(pick.awayId || pick.teamBId || "")].filter(Boolean);
   
  if (ids.length) {
    const feedIds = [home.id, away.id, home.team && home.team.id, away.team && away.team.id].map((v) => String(v ?? "")).filter(Boolean);  
    if (ids.every((id) => feedIds.includes(id)) && new Set(ids).size === ids.length) return true;
  }
  if (typeof ihScNameMatch !== "function") return false;
  const aNames = [pick.homeTeam, pick.teamAName, pick.teamA].filter(Boolean);
  const bNames = [pick.awayTeam, pick.teamBName, pick.teamB].filter(Boolean);
  const matches = (names, comp) => names.some((name) => ihScNameMatch(name, comp));
  const aHome = matches(aNames, home), aAway = matches(aNames, away);
  const bHome = matches(bNames, home), bAway = matches(bNames, away);
  return (aHome && bAway) || (aAway && bHome);
}
 
function settlePendingPicksFromCompetition(eventId, competition, gameFinal) {
  if (!eventId || !competition) return false;
   
  const explicitFinal = !!gameFinal && !ihCompetitionNotPlayed(competition.status);
  const settlementCompetition = explicitFinal && !ihIsCompetitionFinalStatus(competition)
    ? Object.assign({}, competition, { completed: true })
    : competition;
   
  competition = settlementCompetition;
  const eid = String(eventId);
  const active = Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks : [];
   
  const reopened = ihIsCompetitionFinalStatus(competition) ? [] : active.filter((p) => p && String(p.eventId || "") === eid && ihEarlyWrong(p, competition));
  const pending = active.filter(
    (p) =>
      p &&
      String(p.eventId || "") === eid &&
      String(p.resultStatus || "pending").toLowerCase() === "pending" &&
      ihCompetitionMatchesTrackedPick(p, competition),
  );
  const early = ihIsCompetitionFinalStatus(competition) ? active.concat(Array.isArray(g_trackerState?.archivedPicks) ? g_trackerState.archivedPicks : []).filter(p => (ihEarlySettled(p) || ihFinalSettled(p) && ihCompetitionMatchesTrackedPick(p, competition)) && String(p.eventId) === eid) : [];
  if (!pending.length && !early.length && !reopened.length) return false;
  let changed = reopened.length > 0;
  const changedPicks = reopened.slice();
  early.forEach((p) => { if (ihCheckWithFinal(p, competition)) { changed = true; changedPicks.push(p); } });
  const statusName = String(competition?.status?.type?.name || "");
  const period = Number(competition?.status?.period || 0);
   
  const _liveMetaHalf = typeof isCompetitionLive === "function"
    ? isCompetitionLive(competition && competition.status)
    : { half: false };
   
  const isHalf = !!_liveMetaHalf.half ||
    /INTERMISSION|END[ _]PERIOD|PAUSE/.test(String(statusName).toUpperCase()) ||
    /INTERMISSION|PAUSE/.test(String(competition?.status?.type?.description || "").toUpperCase());
   
  const completed = !ihCompetitionNotPlayed(competition?.status) && !!(gameFinal || ihIsCompetitionFinalStatus(competition));
   
  pending.forEach((pick) => {
    const mk = String(pick.marketKey || "").toLowerCase();
     
    const periodDone =
      completed ||
      (typeof isPickPeriodComplete === "function" &&
         
        isPickPeriodComplete(
          pick.marketKey,
          period,
          isHalf,
          completed,
          getLeagueRegulationPeriods(pick.league || ""),
          competition?.status?.displayClock,
          [statusName, competition?.status?.type?.description, competition?.status?.type?.shortDetail].filter(Boolean).join(" "),
        ));
    const _explicitVoid = ihSettleExplicitVoid(pick, competition);
    if (!_explicitVoid && !completed && !(isPeriodAutoSettleMarket(mk) && periodDone && ihEarlySure(eid, mk, competition))) {
      if (!ihSettleDecided(pick, competition)) return;
      changed = true;
      changedPicks.push(pick);
      trackerDebug("live-board settled pick", { eventId: pick.eventId, market: pick.marketKey, result: pick.resultStatus, actual: pick.soFar || pick.actualScore, source: "decided" });
      return;
    }
    const settled = settleTrackedPickFromCompetition(pick, competition, !completed);
     
    if (applyAutoSettleStatus(pick, settled, completed ? "api_scoreboard" : "api_period_live")) {
      changed = true;
      changedPicks.push(pick);
       
