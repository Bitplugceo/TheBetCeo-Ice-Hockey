/* PART of index.html. */

 
 
function ihAutoMetaOfNow() {
const m = typeof window !== "undefined" ? window.__autoFetchEventMeta : null;
if (!m) return null;
const both = (x, y, h, a) => !!x && !!y && (x === h && y === a || x === a && y === h), ids = typeof selectedTeamIds !== "undefined" && selectedTeamIds || {};
if (both(String(ids.A || ""), String(ids.B || ""), String(m.homeId || ""), String(m.awayId || ""))) return m;
const typed = id => normalizeTeamName(document.getElementById(id)?.value.trim() || "");
return both(typed("teamAName"), typed("teamBName"), normalizeTeamName(m.homeTeam || ""), normalizeTeamName(m.awayTeam || "")) ? m : null;
}
function getCurrentFixtureMeta() {
  const fixtureSelect = document.getElementById("fixtureSelect");
   
  const selectedOpt =
    fixtureSelect && fixtureSelect.selectedIndex >= 0
      ? fixtureSelect.options[fixtureSelect.selectedIndex]
      : null;
  const allOpts = fixtureSelect ? [...fixtureSelect.options].filter((o) => o && o.value) : [];
  const teamAName = document.getElementById("teamAName")?.value.trim() || "";
  const teamBName = document.getElementById("teamBName")?.value.trim() || "";
  const normA = normalizeTeamName(teamAName);
  const normB = normalizeTeamName(teamBName);
   
  const matchedOpt = (() => {
     
    if (selectedOpt && selectedOpt.value) {
      const optHome = selectedOpt.dataset.home || "";
      const optAway = selectedOpt.dataset.away || "";
       
      const sameByIds =
        String(selectedOpt.dataset.homeId || "") !== "" &&
        String(selectedOpt.dataset.awayId || "") !== "" &&
        String(selectedOpt.dataset.homeId || "") === String(selectedTeamIds.A || "") &&
        String(selectedOpt.dataset.awayId || "") === String(selectedTeamIds.B || "");
       
      const sameByNames =
        normA !== "" && normB !== "" && normalizeTeamName(optHome) === normA && normalizeTeamName(optAway) === normB;
      if (sameByIds || sameByNames) return selectedOpt;
    }
     
    return (
      allOpts.find(
        (opt) =>
          normA !== "" && normB !== "" &&
          normalizeTeamName(opt.dataset.home || "") === normA &&
          normalizeTeamName(opt.dataset.away || "") === normB,
      ) || null
    );
  })();
   
  const autoFetchMeta =
    !matchedOpt &&
    String(selectedTeamIds.A || "") &&
    String(selectedTeamIds.B || "")
      ? ihAutoMetaOfNow()
      : null;
  let homeAwayReversedWarning = false;
   
  try {
     
    const reversedOpt = allOpts.find(
      (opt) =>
        normA !== "" && normB !== "" &&
        normalizeTeamName(opt.dataset.home || "") === normB &&
        normalizeTeamName(opt.dataset.away || "") === normA,
    );
    if (reversedOpt && !matchedOpt) homeAwayReversedWarning = true;
  } catch (_r) {}
   
  if (homeAwayReversedWarning && typeof engineDebug === "function") {
     
    engineDebug("HOME/AWAY REVERSED WARNING: typed Team A/B appear swapped vs schedule", {
      teamAName,
      teamBName,
    });
  }
   
  return {
     
    eventId: matchedOpt
      ? matchedOpt.value || ""
      : autoFetchMeta?.eventId ||
        (normA && normB ? `manual-${normA}-vs-${normB}-${(d => [ d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0") ].join("-"))(new Date)}` : ""),
     
    eventDate: (() => {
       
      if (matchedOpt) {
        const raw = matchedOpt.dataset.eventTimestamp || matchedOpt.dataset.startTimestamp || matchedOpt.dataset.eventDate || "";
        const r = extractSourceEventTimestamp({ startTimestamp: matchedOpt.dataset.eventTimestamp || matchedOpt.dataset.startTimestamp, eventDate: raw });
        return r.value || null;
      }
      const r = extractSourceEventTimestamp(autoFetchMeta || {});
      return r.value || null;
    })(),
     
    eventDateAvailable: (() => {
       
      const raw = matchedOpt
        ? (matchedOpt.dataset.eventTimestamp || matchedOpt.dataset.startTimestamp || matchedOpt.dataset.eventDate || "")
        : (autoFetchMeta?.startTimestamp || autoFetchMeta?.timestamp || autoFetchMeta?.eventDate || "");
      return !!extractSourceEventTimestamp({ startTimestamp: matchedOpt?.dataset?.eventTimestamp || matchedOpt?.dataset?.startTimestamp, eventDate: raw }).value;
    })(),
     
    eventDateSourceField: matchedOpt
      ? (matchedOpt.dataset.eventTimestamp ? "startTimestamp" : matchedOpt.dataset.startTimestamp ? "startTimestamp" : matchedOpt.dataset.eventDate ? "eventDate" : null)
      : (autoFetchMeta?.startTimestamp ? "startTimestamp" : autoFetchMeta?.timestamp ? "timestamp" : autoFetchMeta?.eventDate ? "eventDate" : null),
     
    homeTeam: matchedOpt ? matchedOpt.dataset.home || teamAName : teamAName,
     
    awayTeam: matchedOpt ? matchedOpt.dataset.away || teamBName : teamBName,
     
    homeId: matchedOpt
      ? matchedOpt.dataset.homeId || String(selectedTeamIds.A || "")
      : String(selectedTeamIds.A || ""),
     
    awayId: matchedOpt
      ? matchedOpt.dataset.awayId || String(selectedTeamIds.B || "")
      : String(selectedTeamIds.B || ""),
     
    homeAwayReversedWarning: !!homeAwayReversedWarning,
     
    seasonType: ihCoerceSeasonType(matchedOpt ? matchedOpt.dataset.seasonType : autoFetchMeta?.seasonType),
    competitionId: matchedOpt ? (matchedOpt.dataset.competitionId || null) : (autoFetchMeta?.competitionId || null),
    competitionName: matchedOpt ? (matchedOpt.dataset.competitionName || null) : (autoFetchMeta?.competitionName || null),
    seasonId: matchedOpt ? (matchedOpt.dataset.seasonId || null) : (autoFetchMeta?.seasonId || null),
    tournamentId: matchedOpt ? (matchedOpt.dataset.tournamentId || null) : (autoFetchMeta?.tournamentId || null),
    venueName: matchedOpt ? (matchedOpt.dataset.venueName || "") : (autoFetchMeta?.venueName || ""),
    venueCity: matchedOpt ? (matchedOpt.dataset.venueCity || "") : (autoFetchMeta?.venueCity || ""),
    venueState: matchedOpt ? (matchedOpt.dataset.venueState || "") : (autoFetchMeta?.venueState || ""),
    venueCountry: matchedOpt ? (matchedOpt.dataset.venueCountry || "") : (autoFetchMeta?.venueCountry || ""),
    neutralSite: matchedOpt ? String(matchedOpt.dataset.neutralSite || "").toLowerCase() === "true" : !!autoFetchMeta?.neutralSite,
  };
}
