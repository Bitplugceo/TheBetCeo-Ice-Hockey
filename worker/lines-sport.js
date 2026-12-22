/* Design: What the line recorder has to know about ice hockey. The market numbers are SportyBet's own (Sportradar's), so a line of either bookmaker stands
   under the same number:
     18 total of regular time    19, 20 goals of the home and away team in regular time    446.1 to 446.3 total of a period    443.1 to 443.3 handicap of a period
     406 winner    410 handicap    412 total      these three with overtime and penalties */
export const PREFIX = "ih-lines/v1/", CLOUDBET = "ice_hockey", SPORTRADAR = 4;
const MAIN = ["totals", "handicap", "winner", "total", "team_total", "period_total", "period_handicap"];
export const READS = { next: [0, 3, 15, 5, MAIN], later: [3, 10, 45, 0, MAIN], night: [10, 20, 120, 0, MAIN], tomorrow: [20, 30, 120, 0, MAIN], days: [30, 78, 360, 0, MAIN] };
export const BLOCKED = /simulated|\bsrl\b|virtual|e-?ice|esport|cyber/i;
/* SportyBet's markets that are kept, and Cloudbet's names for them. line: the name of the line in its answer; part: the name of the period number */
export const SPORTY = ["18", "19", "20", "446", "443", "406", "410", "412"];
export const CLOUD = {
  winner: { to: "406" }, handicap: { to: "410", line: "handicap" }, totals: { to: "412", line: "total" }, total: { to: "18", line: "total" },
  team_total: { to: ["19", "20"], line: "total" }, period_total: { to: "446.", line: "total", part: "period" }, period_handicap: { to: "443.", line: "handicap", part: "period" },
};
/* markets seen from the home side, the pairs that change places when a bookmaker lists the teams the other way round, and the markets that say how early a game was seen.
   MOVE: a line that shifts less than this is no move */
export const SIDED = /^(406|410|443\.\d)$/, SWAP = { 19: "20", 20: "19" }, FULL = ["406", "410", "412", "18"], TOTAL = "18", MOVE = 0.04;
/* how a game can end (status in Sportradar's list): after regular time, after overtime, after penalties */
export const ENDED = [100, 110, 120, 125], VOID = [70, 80, 90, 91, 92, 93];
