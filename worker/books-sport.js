/* Design: what books.js has to know about ice hockey. The numbers are SportyBet's own (Sportradar's):
     18 total of regular time    19, 20 goals of the home and away team in regular time    446 total of a period    406 winner    410 handicap    412 total      these three with overtime and penalties */
const OU = ["12", "13"], HA = ["1714", "1715"], WIN = ["4", "5"];
export const PREFIX = "ih-books/v1/", SPORT = 4, PER_RUN = 4, BLOCKED = /simulated|\bsrl\b|virtual|e-?ice|esport|cyber/i;
export const MARKETS = { 18: [OU, "total"], 19: [OU, "total"], 20: [OU, "total"], 446: [OU, "total", "periodnr"], 412: [OU, "total"], 410: [HA, "hcp"], 406: [WIN, null] };
/* a game with this many of the usual markets needs no second bookmaker; the markets only a few leagues have are not counted */
export const FULL = 6, FEW = [];
export const SUPER = { sport: 3, markets: { 617: ["412", ""], 613: ["410", ""], 630: ["406", ""], 649: ["446", "first"] } };
