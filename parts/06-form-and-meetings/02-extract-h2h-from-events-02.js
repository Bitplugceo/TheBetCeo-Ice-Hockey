/* PART of index.html. */
function _seriesDateCacheKey(side, marketKey, metric) {
  let league = "", team = "", eventId = "";
   
  try {
    const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
    league = String((fm && fm.league) || (typeof AppState !== "undefined" && AppState.context && AppState.context.data && AppState.context.data.league) || "");
    eventId = String((fm && (fm.eventId || fm.id)) || "");
    team = String(side || "");
    if (fm) team = String(side === "B" ? (fm.teamBId || fm.awayId || "B") : (fm.teamAId || fm.homeId || "A"));
  } catch (_e) {}
return [ league, team, eventId, marketKey, metric || "scored" ].join("|");
}
