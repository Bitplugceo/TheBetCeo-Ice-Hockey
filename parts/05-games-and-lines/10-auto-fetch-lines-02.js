/* PART of index.html. */
const say = x => {
const absent = ihAutoNotInFeed(x.missing, x.inventory), unread = x.missing.filter(id => absent.indexOf(id) < 0);
ihAutoLinesStatus([ ihAutoLoadedText(), absent.length ? "Not in the line feed for this game: " + ihAutoMissingLabels(absent).join(", ") + "." : "", unread.length ? "In the line feed, but could not be read: " + ihAutoMissingLabels(unread).join(", ") + "." : "" ].filter(Boolean).join(" "), x.missing.length ? "warn" : "");
};
say(ap);
/* Design: the lines above are used as they are. A copy older than a minute, or one with a box still empty, is read once more
   beside them; when a line moved, a prediction already on screen is made again at the new line. */
if (evId && (ap.ageMs > 6e4 || ap.missing.length)) (async () => {
const res = await ihSportyFetchEvent(r.hit.event, r.hit.memKey), d = res && res.data;
if (!d || stale()) return;
const again = ihAutoApplyEvent({ data: d, eventId: evId, swapped: ihBookmakerEngineSidesReversed(d.homeTeamName, d.awayTeamName, engA, engB, r.swapped) }, league, engA, engB, true);
if (again.skipped.indexOf("LINES_TOO_OLD") >= 0) return;
if (again.filled.length) ihAutoLinesShowTag();
say(again);
if (again.filled.length && window.__lastRunFinalPicks && !window.__engineRunInProgress) runEngine();
})().catch(() => {});
return {
ok: true,
filled: filled,
kept: kept,
skipped: ap.skipped,
missing: ap.missing
};
})();
let timer = 0;
const timeout = new Promise(res => {
timer = setTimeout(() => res({
ok: false,
reason: "timeout"
}), IH_AUTO_LINES_TIMEOUT_MS);
});
return Promise.race([ work, timeout ]).then(out => {
clearTimeout(timer);
if (out && out.reason === "timeout" && !stale()) ihAutoLinesStatus("Market lines timed out — enter them manually.", "warn");
if (out && out.reason === "timeout") _autoTimedOut = true;
return out;
}, err => {
clearTimeout(timer);
try {
if (!stale()) ihAutoLinesStatus("Market lines unavailable — enter them manually.", "warn");
engineDebug("auto market lines: failed", {
match: label,
error: String(err && err.message || err).slice(0, 200)
});
} catch (_d) {}
return {
ok: false,
reason: "error"
};
});
} catch (e) {
return Promise.resolve({
ok: false,
reason: "error"
});
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSportyQxSanity: owner order, do not change. */
function ihSportyQxSanity(parsed) {
  var skipped = [], ft = parsed && parsed["FT total"] && Number(parsed["FT total"].r.line);
  if (!(ft > 0)) return skipped;
  var avg = ft / 3;
  [["P1 total", .5, 1.5], ["P2 total", .5, 1.5], ["P3 total", .5, 1.5], ["OT total", .05, .6], ["Highest Period", .9, 1.7], ["Lowest Period", .3, 1.1]].forEach(function (c) {
    var e = parsed[c[0]];
    if (!e) return;
    var ln = Number(e.r.line);
    if (!(ln >= avg * c[1] && ln <= avg * c[2])) {
      skipped.push(c[0] + " " + ln);
      delete parsed[c[0]];
    }
  });
  if (parsed["Highest Period"] && parsed["Lowest Period"] && Number(parsed["Highest Period"].r.line) <= Number(parsed["Lowest Period"].r.line)) {
    skipped.push("Highest " + parsed["Highest Period"].r.line + " / Lowest " + parsed["Lowest Period"].r.line + " (highest must be above lowest)");
    delete parsed["Highest Period"];
    delete parsed["Lowest Period"];
  }
  return skipped;
}
/* END LOCKED INPUT */
