/* Design: For the log of the line history: how SportyBet's list of ice hockey games is doing. */
import { soonTell } from "../worker/aim.js";
/* when SportyBet last answered the Worker: times and counts only */
export async function sportyHealth(store, now) {
  const m = (await store.json("ih-sb-snapshot/v1/meta.json")) || {}, i = (await store.json("ih-sb-snapshot/v1/index.json")) || {}, log = m.log || [], ago = (t) => (Number(t) > 0 ? Math.round((now - t) / 60e3) + " min ago" : "never");
  return "SportyBet list: asked " + ago(m.lastAt) + ", last answer " + ago(m.lastOkAt) + ", " + (m.dayCount || 0) + " reads today, " + (i.n || 0) + " games; last error " + (m.lastErr || "none") + "; answered " + log.filter((x) => !x.limited && !x.error).length + " of its last " + log.length + " reads. Markets: " + (i.marketIds || []).map((x) => x.id + " " + x.desc + (/total=|hcp=/.test(x.specifier || "") ? "" : " (no line)") + " " + x.n).join(" | ") + "\n" + soonTell(m, now);
}
