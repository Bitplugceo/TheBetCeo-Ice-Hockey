/* Split part 1 of 3 of worker/books.js (maximum-split pilot; behaviour unchanged). */
import { PREFIX, SPORT, MARKETS, FULL, FEW, PER_RUN, BLOCKED, AHEAD_H, FAR_MIN } from "./books-sport.js";
/* Design (owner, 1 Jan 2027): lines come from Bangbet only. SportyBet
   is checked at market level only (its catalogue, read elsewhere);
   it supplies no line and no price to a decision. Bangbet names a
   game by the same number, so no game is matched by team names.
   The same file stands in all six engines; what differs between them is in books-sport.js. */
export const MIN = 60e3, HOUR = 36e5, LIST_MS = 72 * HOUR;
export const BOOKS = {
  bangbet: { list: "https://bet-api.bangbet.com/api/bet/match/list", event: "https://bet-api.bangbet.com/api/bet/match/odds", listEveryMs: 30 * MIN, perRun: PER_RUN, dailyCap: PER_RUN * 250 },
};
export const BOOKS_PREFIX = PREFIX, AHEAD_MS = AHEAD_H * HOUR, MAX_AGE_MS = 90 * MIN, MAX_BYTES = 1500000;
export const PAUSE0 = 15 * MIN, PAUSE_MAX = 6 * HOUR, own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
/* a game is read again after: close to the start sooner */
export const readEvery = (toStart) => (toStart <= 1.5 * HOUR ? 25 * MIN : toStart <= 6 * HOUR ? 55 * MIN : FAR_MIN * MIN);

export const price = (v) => { const n = typeof v === "number" || typeof v === "string" && v.trim() ? Number(v) : NaN; return n > 1 && n < 1000 ? n : null; };
export const line = (v) => { const n = v == null || String(v).trim() === "" ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
/* a price is kept only as a whole market line with every side open. The key is the market's number, the part of the game when it has one, and the line: { "225|219.5": [over, under], "236:1|56.5": [over, under],
   "223|-9.5": [home, away], "219|": [home, away] } */
export function keep(out, key, sides, n) { const p = []; for (let i = 0; i < n; i++) p.push(price(sides[i])); if (p.every((x) => x !== null)) out[key] = p; }

/* Bangbet: the same market and outcome numbers as SportyBet. MARKETS: { number: [outcome numbers, name of the line or null, name of the part or null, what else has to stand there: { name: value }] }. A market with
   two lines at once, a total and a handicap, has both names in a list, and its key has both: "1174|226.5,-4.5" */
export function bangbetPrices(body, shut = {}) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.marketList) ? body.data.marketList : [];
  const each = (m) => {
    if (!m || typeof m !== "object") return;
    if (!Array.isArray(m.outcomes)) { for (const k of Object.keys(m)) if (Array.isArray(m[k])) m[k].forEach(each); return; }
    const M = own(MARKETS, String(m.id)); if (!M) return; const [ids, ln, part, set] = M, all = ln ? [].concat(ln) : [];
    const spec = {}; for (const x of String(m.specifiers || "").split(/[&|]/)) { const at = x.indexOf("="); if (at > 0) spec[x.slice(0, at)] = x.slice(at + 1); }
    if (Object.keys(spec).some((k) => !all.includes(k) && k !== part && !(set && set[k] === spec[k])) || set && Object.keys(set).some((k) => spec[k] !== set[k])) return; /* a line of something else */
    const ls = all.map((k) => line(spec[k])), l = ls.includes(null) ? null : ls.join(","), q = part ? (/^[1-9]$/.exec(spec[part] || "") || [])[0] : ""; if (l === null || q === undefined) return;
    const key = m.id + (q ? ":" + q : "") + "|" + l, side = (id) => m.outcomes.find((x) => x && String(x.id) === id);
    if (m.active !== false) keep(out, key, ids.map((id) => { const o = side(id); return o && o.active !== false ? o.odds : null; }), ids.length);
    if (!out[key] && ids.every(side)) shut[key] = 1; /* closed for the moment: the line is known, a price is not */
  };
  groups.forEach(each); return out;
}
/* SportyBet's stored copy in the same shape */
export const sportyPrices = (markets) => bangbetPrices({ data: { marketList: (Array.isArray(markets) ? markets : []).filter((m) => m && m.suspended !== true && (m.status == null || String(m.status) === "0")).map((m) => ({ id: m.id, specifiers: m.specifier, outcomes: (Array.isArray(m.outcomes) ? m.outcomes : []).map((o) => (o ? { id: o.id, odds: o.odds != null ? o.odds : o.paid, active: !(o.isActive === false || String(o.isActive) === "0") } : null)) })) } });
/* one game: start, both teams, league, and the numbers of the country, the league and the teams */
export const last = (v) => (/(\d+)$/.exec(String(v == null ? "" : v)) || [])[1] || "";
export const gameOf = (m, at) => ({ at, h: String(m.homeTeamName || ""), a: String(m.awayTeamName || ""), l: String(m.tournamentName || ""), c: last(m.categoryId), t: last(m.tournamentId), hi: last(m.homeTeamId), ai: last(m.awayTeamId) });
export function bangbetGames(body, now) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.data) ? body.data.data : null; if (!groups) return null;
  for (const g of groups) for (const m of g && Array.isArray(g.matchVoList) ? g.matchVoList : []) {
    const id = (/^sr:match:(\d{1,12})$/.exec(String(m && (m.betradarId || m.id) || "")) || [])[1], at = Number(m && m.scheduledTime);
    if (!id || !(at > now) || m.virtualTag || m.simTag || BLOCKED.test(String(m.tournamentName || ""))) continue;
    out[id] = gameOf(m, at);
  }
  return out;
}
export const stamp = (ms) => new Date(ms).toISOString().slice(0, 16).replace("T", " ") + ":00";
export async function ask(deps, url, init) {
  let r; try { r = await deps.fetch(url, init); } catch (e) { return { error: "no_answer" }; }
  if (r.status !== 200) return { error: "http_" + r.status, refused: r.status === 403 || r.status === 429 || r.status === 451 };
  const text = await r.text(); if (text.length > MAX_BYTES) return { error: "too_large" };
  try { return { body: JSON.parse(text) }; } catch (_e) { return { error: "not_json", refused: /<html|<!doctype/i.test(text.slice(0, 200)) }; }
}
export const POST = (o) => ({ method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(o) });
export const listOf = {
  bangbet: async (deps, now, page) => { const r = await ask(deps, BOOKS.bangbet.list, POST({ sportId: "sr:sport:" + SPORT, pageNo: page, pageSize: 300 })); return r.error ? r : { games: bangbetGames(r.body, now), more: Number(r.body.data && r.body.data.total) > page * 300 }; },
};
export const readOf = {
  bangbet: async (deps, id) => { const r = await ask(deps, BOOKS.bangbet.event, POST({ sportId: "sr:sport:" + SPORT, matchId: "sr:match:" + id, producer: 3 })); if (r.error) return r; const d = r.body && r.body.data; if (!d || String(d.betradarId || d.id) !== "sr:match:" + id) return { error: "other_game" }; const shut = {}, p = bangbetPrices(r.body, shut); return { p, shut, g: gameOf(d, Number(d.scheduledTime)) }; },
};
export const boxes = (p) => new Set(Object.keys(p || {}).map((k) => k.split("|")[0]).filter((k) => !FEW.includes(k))).size;
/* which games are asked now: not read lately, soonest first */
export function nextGames(games, now, n, wanted) {
  return Object.keys(games || {}).filter((id) => { const g = games[id], left = g.at - now; return left > 0 && left <= AHEAD_MS && now - (Number(g.r) || 0) >= readEvery(left) - 30e3 && (!wanted || wanted(id, g)); })
    .sort((x, y) => games[x].at - games[y].at || (Number(games[x].r) || 0) - (Number(games[y].r) || 0)).slice(0, n);
}
