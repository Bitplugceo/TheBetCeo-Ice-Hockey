/* PART of index.html. */
    const fromText =
      typeof getPickSideFromText === "function"
        ? getPickSideFromText(pick.predictionText || pick.pick || "")
        : "";
    if (fromText) pickSide = String(fromText).toLowerCase();
  }
   
  if (!Number.isFinite(actual) || !Number.isFinite(marketLine)) {
    pick.engineResultStatus = "pending";
    return "pending";
  }
const said = /^(?:lean\s+)?(over|under)(?:\s*[+-]?\d+(?:\.\d+)?)?$/.exec(pickSide.trim());
const isOver = !!said && said[1] === "over";
const isUnder = !!said && said[1] === "under";
   
  if (!isOver && !isUnder) { pick.engineResultStatus = "invalid_side"; return "invalid_side"; }
  let engineGrade = "push";
   
  if (actual > marketLine) engineGrade = isOver ? "win" : "loss";
  else if (actual < marketLine) engineGrade = isUnder ? "win" : "loss";
  pick.engineResultStatus = engineGrade;
   
  return engineGrade;
}

 
 
/* Design: A result is asked for only when the game can be over, and not again within four minutes. */
const IH_GAME_CAN_END_MS = 75 * 60000, IH_RESULT_ASK_GAP_MS = 4 * 60000;
const g_ihResultAskedAt = new Map();
function ihTrackerResultDue(p, now) {
  const ts = safeParseDate(p && p.eventDate);
  return !!ts && now - ts >= IH_GAME_CAN_END_MS && now - (g_ihResultAskedAt.get(String(p.eventId)) || 0) >= IH_RESULT_ASK_GAP_MS;
}
