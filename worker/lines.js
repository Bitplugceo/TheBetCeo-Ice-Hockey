/* Design: Line recorder. Every line the three bookmakers show until a game begins is kept, so the learner can see a game's first line, each move and its last line. The Worker only puts away what was
   read, unread, which costs almost no computing time: SportyBet's page that the timer has just fetched, and what Bangbet and Superbet have just answered (books.js). No request is added.
   tools/lines-job.mjs takes the pieces apart every hour, adds the final scores and folds them into one file per game day. Nothing here is shown or used in a pick.
   The same file stands in the ice hockey, American football, tennis, baseball and football engines; what differs between them is in lines-sport.js. */
import { PREFIX } from "./lines-sport.js";
const JSON_TYPE = { httpMetadata: { contentType: "application/json" } };

/* SportyBet's page that the timer has just read, as { text, page, at } */
/* the moment stays the last thing in the name; a later page has its number in front of it, so two pages of one moment do not write over each other */
const piece = (bucket, src, at, head, text, page = 1) => bucket.put(PREFIX + "raw/" + src + (page > 1 ? "-p" + page : "") + "-" + at + ".json", '{"v":1,"src":"' + src + '","at":' + at + "," + head + ',"raw":' + text + "}", JSON_TYPE);
/* cut off or no list at all: such a text would make a piece that nobody can read */
const whole = (t) => t[0] === "{" && t.trimEnd().endsWith("}");
export async function linesPage(bucket, page) { if (!bucket || !page || !page.text || !whole(String(page.text))) return false; await piece(bucket, "sb", Number(page.at) || Date.now(), '"page":' + (Number(page.page) || 1), page.text, Number(page.page) || 1); return true; }

/* what Bangbet (bb) and Superbet (sp) have answered in this run: one piece for each. got: [[the kept answer, the game in its list], ...] */
export const BOOK_SRC = { bangbet: "bb", superbet: "sp" };
export async function linesBooks(bucket, got, now = Date.now()) {
  const out = {}; if (!bucket) return out;
  for (const book of Object.keys(BOOK_SRC)) { const list = (got || []).filter((x) => x && x[0] && x[0].book === book); if (!list.length) continue; await piece(bucket, BOOK_SRC[book], now, '"n":' + list.length, JSON.stringify(list)); out[BOOK_SRC[book]] = list.length; }
  return out;
}
