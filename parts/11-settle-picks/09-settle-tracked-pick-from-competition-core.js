/* PART of index.html. */

 
 
 
function _settleTrackedPickFromCompetitionCore(pick, competition, allowPartialSettlement = false) {
  if (!pick || !competition) return "pending";
  if (ihCompetitionNotPlayed(competition?.status)) return "pending";
   
  const completed = ihIsCompetitionFinalStatus(competition);
  const state = String(competition?.status?.type?.state || "");
  const status = String(competition?.status?.type?.name || "");
   
  const competitors = Array.isArray(competition.competitors) ? competition.competitors : [];
  const [ home, away ] = ihTwoSides(competitors);
if (!home || !away) return "pending";
   
  if (allowPartialSettlement && !completed) {
    if (["handicap"].includes(String(pick.marketKey || "").toLowerCase())) return "pending";
    const _curPeriod = Number(competition?.status?.period || 0);
     
    const _liveMeta = typeof isCompetitionLive === "function"
      ? isCompetitionLive(competition && competition.status)
      : { half: /INTERMISSION|END[ _]PERIOD|PAUSE/.test(String(status).toUpperCase()) };
     
    const _feedRegP = getLeagueRegulationPeriods(pick.league);
     
     
    if (!isPickPeriodComplete(
      pick.marketKey,
      _curPeriod,
      !!_liveMeta.half,
      false,
      _feedRegP,
      competition?.status?.displayClock,
      [status, competition?.status?.type?.description, competition?.status?.type?.shortDetail].filter(Boolean).join(" "),
    )) return "pending";
  }   else if (!allowPartialSettlement) {
    if (!completed && state !== "post" && status !== "STATUS_FINAL") return "pending";
  }
   
  const getVal = v => ihWholeScore(v);
  const sHome = getVal(home.score);
  const sAway = getVal(away.score);
  if (completed && (!Number.isFinite(sHome) || !Number.isFinite(sAway))) return "pending";
  let lsHome = home.linescores || [];
  let lsAway = away.linescores || [];
const market = String(pick.marketKey || "").trim().toLowerCase();
