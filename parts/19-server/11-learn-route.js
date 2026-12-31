/* PART of new-worker.js. */

var SB_SRGET_TTL_MS = 18e5;
var SB_SRGET_HISTORY_TTL_MS = 3e5;
var SB_SRGET_KEY_PREFIX = "srget/v1/";
var SB_SRGET_PREFIXES = ["stats_team_lastx/", "stats_team_versus/", "stats_season_fixtures2/", "unique_tournament_seasons/"];
function sbSrGetCacheKey(targetUrl) {
  try {
    const u = new URL(String(targetUrl || ""));
    if (u.hostname !== "stats.fn.sportradar.com") return null;
    const m = u.pathname.match(/gismo\/(.+)$/);
    if (!m) return null;
    const p = m[1];
    for (let i = 0; i < SB_SRGET_PREFIXES.length; i++) {
      if (p.indexOf(SB_SRGET_PREFIXES[i]) === 0) {
        const _hist = SB_SRGET_PREFIXES[i] === "stats_team_lastx/" || SB_SRGET_PREFIXES[i] === "stats_team_versus/";
        const usual = u.pathname === "/sportradar/en/Etc:UTC/gismo/" + p && !u.search;
        return { key: SB_SRGET_KEY_PREFIX + (usual ? "" : "q" + u.pathname.slice(0, -p.length)) + p + u.search, ttl: SB_SRGET_PREFIXES[i] === "stats_season_fixtures2/" ? 6e4 : _hist ? SB_SRGET_HISTORY_TTL_MS : SB_SRGET_TTL_MS };
      }
    }
    return null;
  } catch (_e) { return null; }
}

function getAllowedProxyConfig(targetUrl) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:")
    return null;
  const host = parsed.hostname.toLowerCase();
  if (host === "sofascore.com" || host.endsWith(".sofascore.com")) return null;
  if (host === "stats.fn.sportradar.com") return { sportradar: true };
  return null;
}

/* Design: Special-teams stats come free from Sportradar for every league it covers. */
var IH_ADV_PREFIX = "ihadv/v1/";
var IH_ADV_NONE_RETRY_MS = 12 * 3600 * 1000;
/* LOCKED INPUT ihAdvNum: owner order, do not change. */
function ihAdvNum(v) { const n = typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isFinite(n) && n >= 0 ? n : null; } /* nothing written is not zero */
/* END LOCKED INPUT */
/* LOCKED INPUT ihAdvSlim: owner order, do not change. */
function ihAdvSlim(doc) {
  const d = doc && doc.doc && doc.doc[0] && doc.doc[0].data, v = d && d.values;
  if (!v) return null;
  const side = (k) => { const x = v[k] && v[k].value; return x && typeof x === "object" ? x : null; };
  const ppg = side("1072"), pp = side("1075"), pen = side("1070"), pim = side("suspensionminutes"), pos = side("110"), shg = side("1073");
  if (!ppg || !pp) return null;
  const one = (w) => ({ ppg: ihAdvNum(ppg[w]), pp: ihAdvNum(pp[w]), pen: pen ? ihAdvNum(pen[w]) : null, pim: pim ? ihAdvNum(pim[w]) : null, pos: pos ? ihAdvNum(pos[w]) : null, shg: shg ? ihAdvNum(shg[w]) : null });
  const h = one("home"), a = one("away");
  if (h.ppg == null || h.pp == null || a.ppg == null || a.pp == null) return null;
  return { h: h, a: a };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihAdvRetireTick: owner order, do not change. */
async function ihAdvRetireTick(env) {
  const bucket = env && env.BRAIN_BUCKET;
  if (!bucket) return { ok: false };
  let cursor = null;
  try { const c = await bucket.get(IH_ADV_PREFIX + "_cursor"); if (c) cursor = (await c.text()) || null; } catch (_c) {}
  const page = await bucket.list(cursor ? { prefix: IH_ADV_PREFIX, cursor: cursor, limit: 1000 } : { prefix: IH_ADV_PREFIX, limit: 1000 });
  const cut = Date.now() - 120 * 86400000;
  const old = (page.objects || []).filter((o) => o.key !== IH_ADV_PREFIX + "_cursor" && o.uploaded && new Date(o.uploaded).getTime() < cut).map((o) => o.key);
  for (let i = 0; i < old.length; i += 100) await Promise.all(old.slice(i, i + 100).map((k) => bucket.delete(k).catch(() => null)));
  if (page.truncated && page.cursor) await bucket.put(IH_ADV_PREFIX + "_cursor", page.cursor); else await bucket.delete(IH_ADV_PREFIX + "_cursor").catch(() => null);
  return { ok: true, deleted: old.length };
}
/* END LOCKED INPUT */
/* Design: The numbers of the coming games (tools/ratings-job.mjs writes them every day). The stored file goes out as it is, so it costs no computing time. */
