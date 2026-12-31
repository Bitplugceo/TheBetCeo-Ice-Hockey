/* PART of index.html. */
/* LOCKED INPUT ihSportyPageEvent: owner order, do not change. */
function ihSportyPageEvent(env, ev, fetchedAt) {
var d = env.data, flags = ihSportyEventFlags(env), qa = env.quoteAgeMs == null || env.quoteAgeMs === "" ? NaN : Number(env.quoteAgeMs);
var age = Number.isFinite(qa) && qa >= 0 ? qa : null;
var markets = d.markets.filter(function(m) {
return m && !ihSportyIsEstimatedMarket(m);
}).map(function(m) {
return {
id: m.id,
_rid: m._rid,
specifier: m.specifier,
status: m.status,
suspended: m.suspended === true,
cbMain: m.cbMain === true,
cbKey: m.cbKey,
desc: m.desc || m.name || m.description || "",
outcomes: ihBookmakerCompactOutcomes(m)
};
});
return {
ok: true,
event: ev,
quoteAgeMs: age,
stale: flags.stale,
marketsPartial: flags.partial,
source: flags.source,
marketsUnavailable: false,
marketCount: markets.length,
data: {
homeTeamName: d.homeTeamName || ev.homeTeamName || "",
awayTeamName: d.awayTeamName || ev.awayTeamName || "",
estimateStartTime: d.estimateStartTime || ev.estimateStartTime || null,
status: d.status || d.matchStatus || d.statusName || "",
markets: markets,
_ihFetchedAt: fetchedAt,
_linesStale: flags.stale === true,
_linesAgeMs: age,
_ihProvider: String(env.provider || d.provider || "")
}
};
}
/* END LOCKED INPUT */
