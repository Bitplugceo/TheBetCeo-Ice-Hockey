/* Design: Why a game whose prediction is saved is predicted again. The line recorder writes every move of the bookmaker's lines and every final score straight into the storage,
   so this costs no request: a game is due when its line moved, when a line came that was not there before, or when one of its teams has played since. A game
   where nothing happened waits for the usual time; a game that could not be checked has no saved prediction and is due anyway.
     saved: { at, f } of the game, g: the recorder's entry of the game (tools/lines-core.mjs) or null, last: team number -> end of its last finished game,
     missing: when the absences last changed the numbers of this game (the list may be 20 minutes old when a prediction reads it, so one made just after counts too) */
/* Design: the moment of the last fix that changes predictions. Every game still to start whose prediction is older is predicted once more, by the owner's order. After another
   such fix this time is set to the moment of that fix. */
/* the rule of shared/one-rule.js in Hard; a prediction made under another one is due too */
import { newStore, loadDay, foldPiece, packCloudbet, packSporty } from "./lines-core.mjs";
export const RULE = "meetings-form-1";
export const FIXED_AT_MS = Date.UTC(2026, 11, 29, 15, 0);
export const MARKETS = ["18", "410", "19", "20", "446.1"], SOON_MS = 9 * 60e3;
export function again(saved, g, last, now, formula, resave, fixedAt = FIXED_AT_MS, missing = 0) {
  const at = Number(saved && saved.at); if (!(at > 0) || at > now + 60e3 /* a time that is still to come is no proof */) return "not predicted yet"; if (saved.f !== formula) return "new formula"; if (at < fixedAt && now >= fixedAt || saved.mode !== RULE) return "engine fixed"; if (now - at >= resave) return "time is up"; if (missing > at - 20 * 60e3) return "players out"; if (!g || now - at < SOON_MS) return "";
  for (const src of ["sb", "cb"]) {
    const b = g[src]; if (!b || !b.m) continue; let came = false;
    for (const k of MARKETS) { const m = b.m[k]; if (!m) continue; if (Number(m.o && m.o[0]) > at) came = true; let line = null, open = null; for (const v of m.mv || []) { if (Number(v[0]) <= at) open = v[1]; line = v[1]; } if (open !== null && Math.abs(line - open) >= 0.5) return "line moved"; }
    if (came) return "a line came";
  }
  return [g.hi, g.ai].some((t) => t && last.get(Number(t)) > at) ? "a team has played" : "";
}
/* from the recorder's day files: the games by number, and when each team's last game ended (about: two hours and a half after its start) */
export function known(files) {
  const games = new Map(), last = new Map(); for (const f of files) for (const [id, g] of Object.entries((f && f.games) || {})) { games.set(id, g); if (g.r && g.r.s) for (const t of [g.hi, g.ai]) if (t) last.set(Number(t), Math.max(last.get(Number(t)) || 0, Number(g.t) + 9e6)); } return { games, last };
}
/* the day files, and on top of them the pieces the hourly job has not folded yet: they are only read here, never stored or deleted, so a look every ten minutes sees the line of now
   (owner's order of 30 December 2026). A piece that can not be read is left out; the hourly job tells it. */
export async function load(store, prefix, now) {
  const days = [-1, 0, 1, 2].map((d) => new Date(now + d * 864e5).toISOString().slice(0, 10)), files = await Promise.all(days.map((d) => store.json(prefix + "days/" + d + ".json.gz").catch(() => null)));
  if (!store.list || !store.text) return known(files);
  const at = (k) => Number((/-(\d+)\.json$/.exec(k) || [])[1]) || 0, st = newStore(); files.forEach((f, i) => { if (f) loadDay(st, days[i], f); });
  const keys = (await store.list(prefix + "raw/").catch(() => [])).filter(at).sort((a, b) => at(a) - at(b)); let n = 0;
  for (let i = 0; i < keys.length; i += 6) for (const text of await Promise.all(keys.slice(i, i + 6).map((k) => store.text(k).catch(() => null)))) try { const p = JSON.parse(text), x = p.src === "cb" ? packCloudbet(p.raw, p.at) : packSporty(p.raw, p.page, p.at); if (x) { foldPiece(st, x); n++; } } catch (_e) { /* left out */ }
  return Object.assign(known([...st.days.values()].map((games) => ({ games }))), { pieces: n });
}
