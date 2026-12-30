/* Design: What the line recorder has to know about ice hockey. The market numbers are SportyBet's own (Sportradar's), so a line of every bookmaker stands
   under the same number:
     18 total of regular time    19, 20 goals of the home and away team in regular time    446.1 to 446.3 total of a period    443.1 to 443.3 handicap of a period
     406 winner    410 handicap    412 total      these three with overtime and penalties */
export const PREFIX = "ih-lines/v1/", SPORTRADAR = 4;
export const BLOCKED = /simulated|\bsrl\b|virtual|e-?ice|esport|cyber/i;
/* the markets that are kept */
export const SPORTY = ["18", "19", "20", "446", "443", "406", "410", "412"];
/* markets seen from the home side, the pairs that change places when a bookmaker lists the teams the other way round, and the markets that say how early a game was seen.
   MOVE: a line that shifts less than this is no move */
export const SIDED = /^(406|410|443\.\d)$/, SWAP = { 19: "20", 20: "19" }, FULL = ["406", "410", "412", "18"], TOTAL = "18", MOVE = 0.04;
/* how a game can end (status in Sportradar's list): after regular time, after overtime, after penalties */
export const ENDED = [100, 110, 120, 125], VOID = [70, 80, 90, 91, 92, 93];
/* saved answers of the bookmaker that was read until 30 December 2026, which nothing uses any more */
export const OLD = [PREFIX + "raw/cb-", "icehockey-cloudbet/v1/", "ih-cb-list/v1/"];
