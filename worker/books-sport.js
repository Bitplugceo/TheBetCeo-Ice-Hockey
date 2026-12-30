/* Design: what books.js has to know about ice hockey. The numbers are SportyBet's own (Sportradar's):
     18 total of regular time    19, 20 goals of the home and away team in regular time    446 total of a period    406 winner    410 handicap    412 total      these three with overtime and penalties */
const OU = ["12", "13"], HA = ["1714", "1715"], WIN = ["4", "5"];
export const PREFIX = "ih-books/v1/", SPORT = 4, PER_RUN = 4, BLOCKED = /simulated|\bsrl\b|virtual|e-?ice|esport|cyber/i;
/* how many hours ahead the timer reads, and after how many minutes a game that starts later than in 6 hours is read again. The page asks for a game that is opened, so the timer may take its time with those */
export const AHEAD_H = 24, FAR_MIN = 240;
export const MARKETS = { 18: [OU, "total"], 19: [OU, "total"], 20: [OU, "total"], 446: [OU, "total", "periodnr"], 412: [OU, "total"], 410: [HA, "hcp"], 406: [WIN, null] };
/* what the page is given, with the name of each market. H and A stand for the two teams, Q for "1st period" and so on. The total with overtime (412) is read but not given: the box is for regular time */
export const NAMES = { 18: "Total", 19: "H total", 20: "A total", 446: "Q - total", 410: "Handicap", 406: "Winner (incl. overtime and penalties)" };
export const SPORT_NAME = "Ice Hockey", PART_WORD = "period";
/* a game with this many of the usual markets needs no second bookmaker; the markets only a few leagues have are not counted */
export const FULL = 6, FEW = [];
export const SUPER = { sport: 3, markets: { 617: ["412", ""], 613: ["410", ""], 630: ["406", ""], 649: ["446", "first"] } };
/* where the app asks its server for games and lines; read by tools/lines-check.mjs */
export const APP = { list: "/sporty/list?page={page}", many: "/sporty/events?ids=", one: "/sporty/event?id=" };
