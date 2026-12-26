/* Design: Which names mean the same ice hockey team, and which entry of another list is the same game. The rule is basketball's (shared/bb-teams.js), with the
   club words of ice hockey. The server keeps its own older rule (new-worker.js, srmFind, locked); the hourly job (tools/lines-job.mjs) asks here when that rule
   finds nothing and hands the game's number on to the server.
   A game counts as the same when both teams fit, or when one surely fits, the other partly, and the start is the same: a team plays one game at a time. */
const set = (s) => new Set(s.split(" "));
/* words that only say "club" or "ice hockey" */
const CLUB = set("hc hk ehc ihc shc hkm hkk ik if bk kk ks mhk mhc mhk skp sc fc ac ec ev esv erc tsv tj ho sk ska the de del da di la le el and team club ice hockey hokej hokejovy eishockey sport sports sporting univ university vsk vik pwhl women w");
/* words that make another team of the same place */
const OTHER = set("state tech northern southern eastern western central north south east west");
const JUNIOR = /\bu\s?-?\d{2}\b|junior|junioren|youth|nachwuchs|\bmhl\b|\bnmhl\b|\bj18\b|\bj20\b|dorost/i, WOMEN = /\(w\)|\b(women|womens|ladies|frauen|damen|zeny|naiset|dam)\b|femin|femen|pwhl|zhhl|\sw$/i;
const CITY = { koln: "cologne", koeln: "cologne", wien: "vienna", moskva: "moscow", munchen: "munich", muenchen: "munich", nurnberg: "nuremberg", roma: "rome", milano: "milan", torino: "turin", napoli: "naples", venezia: "venice", firenze: "florence", lisboa: "lisbon", sevilla: "seville", bucuresti: "bucharest", bucharesti: "bucharest", warszawa: "warsaw", krakow: "cracow", praha: "prague", beograd: "belgrade", athina: "athens", saloniki: "thessaloniki", pireas: "piraeus", peiraias: "piraeus", kobenhavn: "copenhagen", goteborg: "gothenburg", geneve: "geneva", antwerpen: "antwerp", brugge: "bruges", kiev: "kyiv", lvov: "lviv", kharkov: "kharkiv", sofiya: "sofia", moskow: "moscow", petersburg: "peterburg", sankt: "saint", st: "saint", krasnoyarsk: "krasnojarsk", khabarovsk: "chabarovsk", chelyabinsk: "celjabinsk", bolzano: "bozen", merano: "meran", kosice: "kosice" };
const LETTER = { "ı": "i", "ø": "o", "ł": "l", "đ": "d", "ß": "ss", "æ": "ae", "œ": "oe", "þ": "th", "ð": "d" };
function near(x, y) {
  /* Northeastern and Northwestern differ in two letters and are two clubs */
  if (Math.min(x.length, y.length) < 5 || /^(north|south)(east|west)ern$/.test(x) && /^(north|south)(east|west)ern$/.test(y)) return false;
  var m = x.length, n = y.length, p = [], c, i, j;
  for (j = 0; j <= n; j++) p[j] = j;
  for (i = 1; i <= m; i++) { c = [i]; for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = c; }
  return 1 - p[n] / Math.max(m, n) >= 0.8;
}
export const norm = (s) => String(s == null ? "" : s).toLowerCase().replace(/[ıøłđßæœþð]/g, (c) => LETTER[c]).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’`´.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const age = (s) => (/\bu\s?-?(\d{2})\b/i.exec(String(s || "")) || [])[1] || "", second = (s) => /\s(b|ii|2)$/i.test(norm(s));
export const words = (s) => { const all = norm(String(s || "").replace(/\(w\)/ig, " ")).split(" ").filter((w) => w && !/^u\d{2}$/.test(w)).map((w) => CITY[w] || w), own = all.filter((w) => !CLUB.has(w)); return own.length ? own : all; };
const same = (x, y) => x === y || near(x, y) || (Math.min(x.length, y.length) >= 5 && Math.abs(x.length - y.length) <= 4 && (x.startsWith(y) || y.startsWith(x)));
/* 1 the same name, 0.9 one name holds the other, lower: only partly alike, 0 nothing in common, -1 surely another team */
export function nameScore(a, b) {
  if (second(a) !== second(b)) return 0; let A = words(a), B = words(b); if (!A.length || !B.length) return 0; if (A.join("") === B.join("")) return 1;
  const glue = (x, y) => { for (let i = 0; i + 1 < x.length; i++) if (y.includes(x[i] + x[i + 1])) return glue([...x.slice(0, i), x[i] + x[i + 1], ...x.slice(i + 2)], y); return x; }; A = glue(A, B); B = glue(B, A);
  const [S, L] = A.length <= B.length ? [A, B] : [B, A], used = new Set(); let hit = 0; for (const w of S) { const i = L.findIndex((x, k) => !used.has(k) && same(w, x)); if (i >= 0) { used.add(i); hit++; } }
  if (hit && L.some((w, i) => !used.has(i) && OTHER.has(w))) return -1; if (hit === S.length) return S.length === L.length ? 0.95 : 0.9;
  return S.some((w) => w.length >= 4 && !OTHER.has(w) && L.some((x) => same(w, x))) ? Math.max(0.3, 0.75 * hit / S.length) : 0;
}
/* surely another team, unless one of its names is exactly this one: a longer second name with "North" in it does not undo that */
/* LOCKED NOTE #652: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const best = (n, list, short) => { const all = list.filter(Boolean).map((x) => nameScore(n, x)), m = Math.max(0, ...all); if (m < 0.95 && all.some((s) => s < 0)) return -1; return m < 0.85 && short && short.length >= 3 && norm(n).split(" ")[0] === norm(short) ? 0.85 : m; };
/* the age group of a game and whether women play: said by a team's name or by the league's */
const kind = (h, a, league) => ({ age: age(h) || age(a) || age(league), junior: JUNIOR.test(h + " " + a + " " + league), women: WOMEN.test(h) || WOMEN.test(a) || WOMEN.test(league) });
/* pool: the other list's games { id, t, h, a, hn, an: [name, middle name, nickname, short], l, w }; g: { t, h, a, l, li }. All games that could be it, the best first */
export function candidates(pool, g) {
  const K = kind(g.h, g.a, g.l + " " + g.li), out = [];
  for (const x of pool) {
    const dt = Math.abs(x.t - g.t); if (!(dt <= 6 * 3600e3)) continue; const H = [x.h, ...(x.hn || []).slice(0, 2)], A = [x.a, ...(x.an || []).slice(0, 2)], k = kind(H.join(" "), A.join(" "), x.l || ""); if ((k.women || !!x.w) !== K.women) continue;
    if (k.age && K.age ? k.age !== K.age : k.junior !== K.junior && dt > 20 * 60e3) continue; const hs = (x.hn || [])[3], as = (x.an || [])[3];
    const p = [best(g.h, H, hs), best(g.a, A, as)], q = [best(g.h, A, as), best(g.a, H, hs)], swapped = q[0] + q[1] > p[0] + p[1] + 0.2, [y, z] = swapped ? q : p; out.push({ g: x, swapped, lo: Math.min(y, z), hi: Math.max(y, z), dt, score: y + z - dt / 36e6, plain: k.junior === K.junior });
  }
  return out.sort((x, y) => y.score - x.score);
}
export function findSame(pool, g) {
  const c = candidates(pool, g), [x, y] = c; if (!x) return null; const both = x.lo >= 0.5 && x.hi >= 0.75 && x.dt <= (x.lo >= 0.9 ? 6 * 3600e3 : 90 * 60e3), one = x.lo >= 0.3 && x.hi >= 0.9 && x.dt <= 20 * 60e3;
  if (!both && !one || !x.plain && !(x.lo >= 0.75) || y && x.score - y.score < 0.25) return null; return { g: x.g, swapped: x.swapped };
}
