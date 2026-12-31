/* PART of index.html. */
function ihLast5CutoffMs() {
  const hasState = typeof AppState !== "undefined";
  const asOf = hasState ? AppState.context?.asOf : undefined, data = hasState ? (AppState.context?.data || null) : null;
  const c = typeof ihResolvePredictionCutoffMs === "function" ? ihResolvePredictionCutoffMs(asOf, data) : NaN;
  if (Number.isFinite(c)) return c;
  let ctxAsOf = null;
  try { ctxAsOf = typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(null, data) : null; } catch (_eLast5Cut) {}
  const noAsOf = (asOf == null || String(asOf) === "") && (ctxAsOf == null || String(ctxAsOf) === "");
  const replayMode = hasState && !!(AppState.replayMode || AppState.ui?.replayMode);
  return noAsOf && !replayMode ? Date.now() : NaN;
}
function ihLast5LeagueKey() {
  const selected = String(document.getElementById("leagueSelect")?.value || "").trim();
  if (selected) return selected;
  return typeof AppState !== "undefined" ? String(AppState.context?.data?.league || AppState.context?.data?.leagueKey || "") : "";
}
