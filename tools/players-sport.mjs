/* Design: Who plays tonight, ice hockey: time on the ice and points (goals and assists) from the box scores of the NHL, and who stood in goal. */
import { SS_PREFIX } from "./season-store.mjs"; import { prepare, follow } from "./ratings-core.mjs"; import { joinGames } from "./past-lines.mjs"; import { minutes, column } from "./players-read.mjs";
/* a prediction is made once more when the absences moved its numbers by this many goals */
export const STEP = 0.1;
export const LEAGUES = [{ key: "nhl", name: "NHL", espn: "hockey/nhl", file: SS_PREFIX + "ut/234.json.gz", list: SS_PREFIX + "lines-nhl.json.gz" }], KEY = (L) => SS_PREFIX + "players-" + L.key + ".json.gz", NOW = SS_PREFIX + "players-now.json.gz", PLAY = SS_PREFIX + "players-play.json.gz";
/* one team's players: [player, 1 goalkeeper, minutes, points] */
export const readTeam = (groups) => groups.flatMap((g) => { const goal = /goal/i.test(String(g.name || g.type || "")) ? 1 : 0, m = column(g, "TOI"), p = column(g, "G"), q = column(g, "A"); return m < 0 ? [] : (g.athletes || []).map((a) => { const s = a.stats || []; return [Number(a.athlete && a.athlete.id), goal, minutes(s[m]), goal ? 0 : (Number(s[p]) || 0) + (Number(s[q]) || 0)]; }); });
/* the stored games beside our ratings, in goals of regular time: [{ id: the game in the box source, t, e: [real total - ours, real margin - ours] }], and the team of the box source -> ours */
export function misses(file, had) {
  const J = joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])), P = prepare(file), K = follow(P), at = new Map(had.list.map((g) => [g[0], g])), rows = [], team = new Map();
  P.rows.forEach((p, i) => { const ok = K.until(p.t), g = file.games[i], j = J.joined.get(p.id); if (!j) return; const l = at.get(j[0]); team.set(l[2], j[1] ? g[3] : g[2]); team.set(l[3], j[1] ? g[2] : g[3]); if (!ok || K.games(p) < 10) return; const o = K.rate(p), s = j[1] ? -1 : 1; rows.push({ id: j[0], t: p.t, e: [p.y[0] - o.t, s * (p.y[1] - o.d)] }); }); return { rows, team };
}
/* the app plays with the ratings, so its own numbers are judged by misses() already */
export const appRows = null;
