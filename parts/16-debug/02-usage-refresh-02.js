/* PART of index.html. */
function hockeyIsEvent(ev) {
  if (!ev || typeof ev !== "object") return false;
  const sportSlug = String(
    ev?.tournament?.category?.sport?.slug || ev?.sport?.slug || ev?.category?.sport?.slug || "",
  ).toLowerCase().replace(/_/g, "-");
  if (sportSlug && sportSlug !== "ice-hockey" && sportSlug !== "icehockey") return false;
  return ev.homeTeam?.id != null && ev.awayTeam?.id != null;
}

/* LOCKED INPUT hockeyFinalGoals: owner order, do not change. */
function hockeyFinalGoals(scoreObj) {
  if (!scoreObj || typeof scoreObj !== "object") return NaN;
  const candidates = [scoreObj.current, scoreObj.display, scoreObj.normaltime];
  for (const value of candidates) {
    if (value === null || value === undefined || value === "") continue;
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0 && Number.isInteger(n)) return n;
  }
  return NaN;
}
/* END LOCKED INPUT */
