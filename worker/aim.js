/* LOCKED INPUT FILE. This code reads market lines. It is changed only when the owner asks for that change in their own words; tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed.
   The same text stands in ice hockey, tennis and football; basketball has its own in worker/bb-snapshot.js. */
/* Design (owner's order of 30 Dec 2026: the lines of games that start soon may not be too old): when SportyBet's list fills two pages or more, reads are aimed at the games of the next hours, which fit on
   one page. No read is added: an aimed read takes the place of a read of a page. A page that was not asked for in an hour goes first, at every second read, so the later games are read too. */
const H = 3600e3, DAY = 24 * H;
export const SOON = "soon", SOON_H = 6, SOON_MIN_H = 1.5, SOON_PAGES = 2, SOON_PAGE_OLD_MS = H, NEAR_KEEP_MS = 4 * H, FAR_KEEP_MS = 8 * H, SOON_PIECE = 99; /* the recorder writes a number for the page */
const hoursOf = (m) => Number(m && m.soon && m.soon.h) || SOON_H, pageOf = (m) => Number(m && m.soon && m.soon.p) || 1;
/* the address of an aimed read: the ordinary one, with the hours */
export const soonPath = (path, m) => path(pageOf(m)) + "&timeline=" + hoursOf(m);
/* an answer that did not fit is asked for again after a day */
export const soonMay = (nPages, m, now) => Number(nPages) >= SOON_PAGES && !(m && m.soon && m.soon.unknown && now - (Number(m.soon.at) || 0) < DAY);
/* is the next read an aimed one? oldest: when the page that waits longest was asked for */
export const soonNext = (nPages, m, oldest, now) => soonMay(nPages, m, now) && !(m && m.soonLast && now - (Number(oldest) || 0) >= SOON_PAGE_OLD_MS);
/* a copy of a game that starts within the next hours counts four hours, of a later game eight */
export const soonYoung = (readAt, start, now) => now - (Number(readAt) || 0) <= (start - now <= SOON_H * H ? NEAR_KEEP_MS : FAR_KEEP_MS);
/* what came back? "soon": the games of the next hours; "page": SportyBet did not know the question and sent its ordinary first page; "none": nothing. m.soon is written for the next time.
   known: how many games of these hours are known already; whole: every game of these hours is in the answer */
export function soonAnswer(m, text, total, size, known, now) {
  const h = hoursOf(m), p = pageOf(m), starts = Array.from(String(text || "").matchAll(/"estimateStartTime"\s*:\s*"?(\d{12,14})/g), (x) => Number(x[1])), n = starts.length, all = Math.max(Number(total) || 0, n), end = now + h * H;
  if (!n) { m.soon = p > 1 ? { h, p: 1, n: 0, at: now } : known > 2 ? { unknown: true, h, at: now } : { h: Math.min(24, h * 2), n: 0, at: now }; return { kind: "none", hours: h, end, whole: false }; }
  if (starts.some((s) => s > end + H)) { m.soon = { unknown: true, h, at: now }; return p > 1 ? { kind: "none", hours: h, end, whole: false } : { kind: "page", hours: h, end, whole: false }; }
  const more = all > size, least = h <= SOON_MIN_H;
  m.soon = { h: more && !least ? Math.max(SOON_MIN_H, h / 2) : !more && all < size / 2 ? Math.min(SOON_H, h * 2) : h, n: all, at: now }; if (more && least && p * size < all) m.soon.p = p + 1; /* more games than fit, also in the fewest hours: the next aimed read asks for the next page of them */
  return { kind: "soon", hours: h, end, whole: p === 1 && !more && n * 2 >= known }; /* an answer with less than half of the known games takes nothing off */
}
/* a game of these hours that is not in a whole answer was taken off */
export const soonGone = (a, start, now) => a.whole && start > now && start < a.end - 10 * 60e3;
/* one line for the report. m.soonAsked: when an aimed read was last sent, answered or refused */
export function soonTell(m, now) { const s = m && m.soon; return "SportyBet aimed reads (the games starting soon): " + (!s ? "none yet" : (s.unknown ? "NOT understood, the answer was kept as page 1" : "window " + s.h + " h, " + s.n + " games") + ", " + Math.round((now - s.at) / 60e3) + " min ago") + (m && m.soonAsked && !(s && s.at >= m.soonAsked) ? "; asked " + Math.round((now - m.soonAsked) / 60e3) + " min ago without an answer" : "") + "."; }
