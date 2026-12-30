/* Design: How the line history finds ice hockey games: the server's own name rule (new-worker.js) first, then the better one (tools/team-names.mjs). */
import { soonTell } from "../worker/aim.js";
import { srmFind, srmTeamScore } from "../new-worker.js"; import { findSame, candidates } from "./team-names.mjs";
const team = (n, own) => ({ name: (n && n[0]) || own || "", mediumname: (n && n[1]) || "", nickname: (n && n[2]) || "", abbr: (n && n[3]) || "" }), WOMEN = /women|womens|ladies|\(w\)/i;
export function findGame(pool, g, sure) {
  const w = WOMEN.test(g.l + " " + g.li), h = w && !WOMEN.test(g.h) ? g.h + " (W)" : g.h, a = w && !WOMEN.test(g.a) ? g.a + " (W)" : g.a;
  const games = pool.map((x) => ({ _id: x.id, _dt: { uts: x.t / 1000 }, __w: !!x.w, teams: { home: team(x.hn, x.h), away: team(x.an, x.a) } }));
  if (sure && games.length === 1) { const T = games[0].teams, y = games[0].__w, fit = (p, q) => srmTeamScore(p, T.home, y) + srmTeamScore(q, T.away, y); return { g: pool[0], swapped: fit(a, h) > fit(h, a) + 0.3 }; }
  const one = srmFind(games, h, a, g.t), hit = one || srmFind(games, a, h, g.t); return hit ? { g: pool.find((x) => x.id === hit.id), swapped: !one } : findSame(pool, g);
}
/* the numbers the server found already: Cloudbet's -> Sportradar's */
export async function known(store) { const f = await store.json("srid/v1/cbmap.json"), out = {}; for (const [k, v] of Object.entries((f && f.map) || {})) { const n = /(\d+)$/.exec(String((v && v.sb) || "")); if (n) out[k] = n[1]; } return out; }
/* the coming games with both numbers go into the server's own list, where it lacks them. pairs: [Cloudbet's number, Sportradar's number] */
export async function tell(store, pairs, now) {
  const f = (await store.json("srid/v1/cbmap.json")) || {}, map = f.map || {}; let n = 0; for (const [cb, sr] of pairs) { const have = map[cb] && map[cb].sb; if (have) continue; map[cb] = { sb: "sr:match:" + sr, at: now }; n++; }
  if (n) await store.save("srid/v1/cbmap.json", { v: 1, at: now, map }); return "Told the server the game of " + n + " more Cloudbet games.";
}
/* when SportyBet last answered the Worker: times and counts only */
export async function sportyHealth(store, now) {
  const m = (await store.json("ih-sb-snapshot/v1/meta.json")) || {}, i = (await store.json("ih-sb-snapshot/v1/index.json")) || {}, log = m.log || [], ago = (t) => (Number(t) > 0 ? Math.round((now - t) / 60e3) + " min ago" : "never");
  return "SportyBet list: asked " + ago(m.lastAt) + ", last answer " + ago(m.lastOkAt) + ", " + (m.dayCount || 0) + " reads today, " + (i.n || 0) + " games; last error " + (m.lastErr || "none") + "; answered " + log.filter((x) => !x.limited && !x.error).length + " of its last " + log.length + " reads. Markets: " + (i.marketIds || []).map((x) => x.id + " " + x.desc + (/total=|hcp=/.test(x.specifier || "") ? "" : " (no line)") + " " + x.n).join(" | ") + "\n" + soonTell(m, now);
}
/* for the log: the nearest games of one that was not found */
export const nearest = (pool, g) => candidates(pool, g).filter((x) => x.dt <= 3 * 3600e3).slice(0, 2).map((x) => x.g.h + " - " + x.g.a + " (" + x.g.l + ", " + Math.round(x.dt / 60e3) + " min, " + x.lo.toFixed(2) + "/" + x.hi.toFixed(2) + ")");
