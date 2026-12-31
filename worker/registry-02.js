/* Batch 2 tournament registry: the 13 named scoped leagues from Batch 1 plus
   explicit unknown. An edition outside the scope is recorded as group
   "unknown", playable false — never guessed into a league. Format/venue fill
   only from an observation that carries them, with provenance. */
import { EVIDENCE_FLAGS, nameKey } from "./registry-01.js";

/* mirrors the page scope in parts/03-leagues-and-teams/08-ih-scope.js;
   category guards stop same-name leagues in other countries */
export const SCOPE = [
  { group: "NHL", names: ["nhl", "national hockey league"], cats: null },
  { group: "AHL", names: ["ahl", "american hockey league"], cats: null },
  { group: "ECHL", names: ["echl"], cats: null },
  { group: "PWHL", names: ["pwhl", "professional womens hockey league", "professional women s hockey league"], cats: null },
  { group: "KHL", names: ["khl", "kontinental hockey league"], cats: null },
  { group: "SHL", names: ["shl", "swedish hockey league"], cats: ["sweden", ""] },
  { group: "ALLSVENSKAN", names: ["hockeyallsvenskan", "allsvenskan"], cats: ["sweden", ""] },
  { group: "LIIGA", names: ["liiga", "sm liiga"], cats: ["finland", ""] },
  { group: "MESTIS", names: ["mestis"], cats: ["finland", ""] },
  { group: "DEL", names: ["del", "deutsche eishockey liga"], cats: ["germany", ""] },
  { group: "CZECH_EXTRALIGA", names: ["extraliga", "czech extraliga", "tipsport extraliga"], cats: ["czech republic", "czechia", "czech"] },
  { group: "SWISS_NL", names: ["national league", "swiss national league", "nl"], cats: ["switzerland", "swiss"] },
  { group: "ICEHL", names: ["ice hockey league", "icehl", "win2day ice hockey league", "bet at home ice hockey league"], cats: null },
];
export const SCOPE_GROUPS = SCOPE.map((s) => s.group);
const BLOCKED = /\b(simulated|srl|virtual|esport|e sport|cyber|e ice|exhibition|friendly|all star|junior|juniors|u16|u17|u18|u20|ohl|whl|qmjhl|ushl|nahl|chl)\b/;

/* a combined "Category - Name" string is split when the tail matches a scope
   name; otherwise the whole string must match. Unknown is explicit. */
export function scopeOf(name, category) {
  let n = nameKey(name), c = nameKey(category);
  if (n && !c) {
    const parts = String(name || "").split(/\s+[-—]\s+/);
    if (parts.length > 1) {
      const tail = nameKey(parts[parts.length - 1]);
      if (SCOPE.some((s) => s.names.includes(tail))) { c = nameKey(parts.slice(0, -1).join(" ")); n = tail; }
    }
  }
  if (!n || BLOCKED.test(n + " " + c)) return { group: "unknown", playable: false };
  for (const s of SCOPE) {
    if (!s.names.includes(n)) continue;
    if (s.cats && !s.cats.includes(c)) continue;
    return { group: s.group, playable: true };
  }
  return { group: "unknown", playable: false };
}

const edition = (tid, name, cat, source, at) => {
  const sc = scopeOf(name, cat);
  return { tid, name: name || "", cat: cat || "unknown", group: sc.group, playable: sc.playable,
    periods: "unknown", overtime: "unknown",
    venue: { name: null, city: null, country: null, provenance: null },
    version: 1, updatedAt: at,
    provenance: { name: { source, observedAt: at }, group: { source: "scope-2026-12-31", observedAt: at } } };
};

/* observations: [{tid?, name, cat, periods?, overtime?, venue?, source, at}] */
export function buildTournamentRegistry(observations, existing, now) {
  const editions = {};
  if (existing && existing.editions) for (const [tid, e] of Object.entries(existing.editions)) editions[tid] = JSON.parse(JSON.stringify(e));
  const at0 = Number(now) || null;
  for (const o of Array.isArray(observations) ? observations : []) {
    if (!o || (!o.tid && !o.name)) continue;
    const tid = o.tid ? String(o.tid) : "name:" + nameKey(o.cat) + "|" + nameKey(o.name);
    const at = Number(o.at) || at0, src = String(o.source || "unknown");
    let e = editions[tid];
    if (!e) e = editions[tid] = edition(tid, o.name, o.cat, src, at);
    const fill = (field, value) => {
      if (value !== undefined && value !== null && value !== "unknown") {
        e[field] = value; e.provenance[field] = { source: src, observedAt: at };
      }
    };
    if (o.name && !e.name) fill("name", String(o.name));
    if (Number(o.periods) === 3) fill("periods", 3);
    if (typeof o.overtime === "boolean") fill("overtime", o.overtime);
    if (o.venue && (o.venue.city || o.venue.name)) fill("venue",
      { name: o.venue.name || null, city: o.venue.city || null, country: o.venue.country || null, provenance: src });
    /* scope is recomputed from the best name/category known, never loosened by hand */
    const sc = scopeOf(e.name, e.cat === "unknown" ? "" : e.cat);
    e.group = sc.group; e.playable = sc.playable;
    e.updatedAt = at;
  }
  return { v: 1, at: at0, flags: { tournaments: EVIDENCE_FLAGS.tournaments }, groups: SCOPE_GROUPS.slice(), editions };
}
export function tournamentCounts(reg) {
  const es = Object.values((reg && reg.editions) || {});
  const byGroup = {};
  for (const e of es) byGroup[e.group] = (byGroup[e.group] || 0) + 1;
  return { editions: es.length, scoped: es.filter((e) => e.playable).length,
    unknown: es.filter((e) => e.group === "unknown").length, byGroup,
    periodsKnown: es.filter((e) => e.periods !== "unknown").length,
    venueKnown: es.filter((e) => e.venue && (e.venue.city || e.venue.name)).length };
}
