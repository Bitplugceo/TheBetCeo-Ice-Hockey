/* PART of index.html. */
/* LOCKED INPUT ihAutoFetchLines: owner order, do not change. */
function ihAutoFetchLines() {
try {
const fs = document.getElementById("fixtureSelect");
const opt = fs && fs.selectedIndex >= 0 ? fs.options[fs.selectedIndex] : null;
if (!opt || !opt.value) return Promise.resolve({
ok: false,
reason: "no fixture"
});
const gen = window.__ihMatchGen || 0, fixtureVal = String(fs.value), league = String(document.getElementById("leagueSelect")?.value || "");
const engA = String(document.getElementById("teamAName")?.value || "").trim(), engB = String(document.getElementById("teamBName")?.value || "").trim();
if (!engA || !engB) return Promise.resolve({
ok: false,
reason: "no teams"
});
const startMs = typeof ihFixtureStartMs === "function" ? ihFixtureStartMs() || null : null;
const srId = String(opt.dataset && opt.dataset.srMatchId || "");
let _autoTimedOut = false;
const stale = () => _autoTimedOut || (window.__ihMatchGen || 0) !== gen || String(document.getElementById("fixtureSelect")?.value || "") !== fixtureVal || String(document.getElementById("leagueSelect")?.value || "") !== league;
const label = engA + " vs " + engB;
ihAutoLinesStatus("Fetching market lines…");
const work = (async () => {
const t0 = Date.now();
const r = await ihAutoResolveSportyEvent({
engA: engA,
engB: engB,
startMs: startMs,
league: league,
srId: srId
});
if (stale()) return {
ok: false,
stale: true
};
if (!r || !r.ok || !r.data) {
if (r && r.superseded) return { ok: false, stale: true };
const why = String(r && r.reason || "no market lines returned").slice(0, 160);
ihAutoLinesStatus("Market lines not auto-filled: " + why + " — enter them manually.", "warn");
try {
engineDebug("auto market lines: none", {
match: label,
league: league,
reason: why
});
} catch (_d) {}
return {
ok: false,
reason: why
};
}
const ap = ihAutoApplyEvent(r, league, engA, engB);
if (ap.skipped.indexOf("LINES_TOO_OLD") >= 0) {
ihAutoLinesStatus("Market lines not auto-filled: the last copy is too old — enter them manually.", "warn");
return {
ok: false,
reason: "the last copy is too old",
staleQuote: true
};
}
const filled = ap.filled.slice(), kept = ap.kept.slice();
if (filled.length) ihAutoLinesShowTag();
try {
engineDebug("auto market lines: applied", {
match: label,
league: league,
via: r.how || "",
ms: Date.now() - t0,
marketCount: ap.inventory.count,
filled: ap.filled,
kept: ap.kept,
skipped: ap.skipped,
missing: ap.missing,
swapped: !!r.swapped
});
} catch (_d) {}
const notInFeed = ihAutoNotInFeed(ap.missing, ap.inventory);
const evId = String(r.eventId || "");
if (stale()) return {
ok: false,
stale: true
};
try {
const diag = ihAutoParseDiag(ap.missing, r.data.markets, ihAutoInventory(r.data.markets));
if (ap.missing.length) engineDebug("auto market lines: still empty", {
match: label,
league: league,
missing: ap.missing,
notInFeed: notInFeed,
presentButUnread: diag
});
} catch (_d) {}
if (!filled.length && !kept.length) {
const none = "the line feed has this match but no open lines on it right now (" + ap.inventory.count + " markets)";
ihAutoLinesStatus("Market lines not auto-filled: " + none + " — enter them manually.", "warn");
return {
ok: false,
reason: none,
missing: ap.missing
};
}
