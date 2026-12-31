/* PART of index.html. */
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
