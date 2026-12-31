/* Batch 2 registries (owner approved all 22, 2026-12-31): canonical team identity
   and tournament/league editions, recorded from payloads already fetched.
   Recording only: nothing serves from these yet, unknown stays unknown, and a
   collision quarantines instead of merging silently. Ice hockey only.
   Live-immediately order: recording is live; later batches consume it and the
   proof bar governs demotion. Rollback: flag off below, rows stay unread. */

export const EVIDENCE_FLAGS = { identity: "live", tournaments: "live", predictions: "live", closing: "live", coverage: "live" };
export const EVIDENCE_RETENTION_DAYS = { predictions: 730, closing: 730, coverage: 400 };

/* stable content hash (FNV-1a over canonical JSON): ids and replay checks, not security */
export function hashOf(v) {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36) + "-" + s.length.toString(36);
}
export const nameKey = (v) => String(v || "").toLowerCase().normalize("NFD")
  .replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
/* canonical team id: sr:competitor:<n>; a bare number is the same id, anything
   else is not an id and the team stands provisional under its name key */
export const srTeamId = (v) => {
  const s = String(v == null ? "" : v).trim();
  if (/^sr:competitor:\d{1,12}$/.test(s)) return s;
  if (/^\d{1,12}$/.test(s)) return "sr:competitor:" + s;
  return null;
};
export const teamPidOf = (id, name) => srTeamId(id) || (nameKey(name) ? "name:" + nameKey(name) : null);

/* observations: [{id?, name, source, at}]. existing: a prior registry or null.
   Same id merges aliases; same name key under different ids quarantines both;
   same id with names sharing no word quarantines. Nothing is guessed. */
export function buildIdentityRegistry(observations, existing, now) {
  const teams = {};
  if (existing && existing.teams) for (const [pid, p] of Object.entries(existing.teams)) teams[pid] = JSON.parse(JSON.stringify(p));
  for (const o of Array.isArray(observations) ? observations : []) {
    if (!o || !o.name) continue;
    const pid = teamPidOf(o.id, o.name); if (!pid) continue;
    const at = Number(o.at) || Number(now) || null;
    let p = teams[pid];
    if (!p) p = teams[pid] = { pid, provisional: !srTeamId(o.id), names: [],
      sources: { gismo: srTeamId(o.id), sportybet: null, bangbet: null, superbet: null },
      status: "active", version: 1, firstAt: at, updatedAt: at };
    const seen = p.names.find((x) => x.name === String(o.name) && x.source === String(o.source || "unknown"));
    if (seen) seen.lastAt = at; else p.names.push({ name: String(o.name), source: String(o.source || "unknown"), firstAt: at, lastAt: at });
    if (p.sources && o.source && o.source in p.sources && srTeamId(o.id)) p.sources[o.source] = srTeamId(o.id);
    p.updatedAt = at;
  }
  const quarantine = [], byKey = new Map();
  for (const p of Object.values(teams)) {
    if (p.provisional) continue;
    for (const n of p.names) { const k = nameKey(n.name); if (!byKey.has(k)) byKey.set(k, new Set()); byKey.get(k).add(p.pid); }
    const keys = [...new Set(p.names.map((n) => nameKey(n.name)))];
    if (keys.length > 1) {
      const words = keys.map((k) => new Set(k.split(" ").filter(Boolean)));
      if (!words.every((w, i) => i === 0 || [...w].some((x) => words[0].has(x)))) {
        p.status = "quarantined";
        quarantine.push({ reason: "same_id_different_names", pids: [p.pid], names: p.names.map((n) => n.name) });
      }
    }
  }
  for (const [k, pids] of byKey) if (pids.size > 1) {
    const list = [...pids].sort();
    list.forEach((pid) => { teams[pid].status = "quarantined"; });
    quarantine.push({ reason: "same_name_different_ids", nameKey: k, pids: list });
  }
  for (const p of Object.values(teams)) if (p.status !== "quarantined") p.status = "active";
  return { v: 1, at: Number(now) || null, flags: { identity: EVIDENCE_FLAGS.identity }, teams, quarantine };
}
export function identityCounts(reg) {
  const ps = Object.values((reg && reg.teams) || {});
  return { teams: ps.length, resolved: ps.filter((p) => !p.provisional).length,
    provisional: ps.filter((p) => p.provisional).length,
    quarantined: ps.filter((p) => p.status === "quarantined").length,
    aliases: ps.reduce((s, p) => s + p.names.length, 0) };
}
