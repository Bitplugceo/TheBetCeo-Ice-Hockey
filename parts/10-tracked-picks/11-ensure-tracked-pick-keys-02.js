/* PART of index.html. */
function getConfidenceRank(grade = "") {
  const raw = typeof ihNormalizeGradeLabel === "function" ? ihNormalizeGradeLabel(grade) : String(grade || "").trim().toUpperCase();
  if (raw === "A") return 4;
  if (raw === "B") return 3;
  if (raw === "C") return 2;
  return 0;
}
 

 
 
function ihTrackedEdgeGoalsText(p) {
  const _e = p && (p.edgeGoals != null ? p.edgeGoals : p.edge);
  let e = _e == null || _e === "" ? NaN : Number(_e);
  if (!ihStrictFinite(e)) { const a = getTrackedPickEdgeAbsPoints(p || {}), pc = Number(p && p.edgePct); e = ihStrictFinite(a) && ihStrictFinite(pc) ? (pc < 0 ? -a : a) : NaN; }
  return ihStrictFinite(e) ? (e > 0 ? "+" : "") + e.toFixed(2) : "NaN";
}
function getTrackedPickEdgeAbsPoints(pick = {}) {
  const edge = pick?.edge == null ? NaN : Number(pick.edge);
  if (ihStrictFinite(edge)) return Math.abs(edge);
  const line = Number(pick?.lineAtPick ?? pick?.line);
const raw = [ pick?.edgePct, pick?.godsEyeMemory?.edgePct ].find(v => ihStrictFinite(v)), pct = Number(raw === undefined ? NaN : raw) * (String(pick?.edgePctUnit || pick?.godsEyeMemory?.edgePctUnit || "percent").toLowerCase() === "fraction" ? 100 : 1);
if (ihStrictFinite(pct) && ihStrictFinite(line) && line > 0) return Math.abs((pct / 100) * line);
  return NaN;
}
 
function getEdgeBucketSortRank(key = "") {
   
  const map = {
    micro: 0,
    small: 1,
    medium: 2,
    strong: 3,
    extreme: 4,
    unknown: 9,
  };
  return map[String(key || "unknown").toLowerCase()] ?? 9;
}

 
 
function labelFromKeyMap(key, map, fallback) {
  const clean = String(key || "").toLowerCase();
  return Object.prototype.hasOwnProperty.call(map, clean) ? map[clean] : fallback;
}

 
 
function getTrackedPickEdgeBucketLabel(key = "") {
   
  return labelFromKeyMap(
    key || "unknown",
    {
      micro: "0–3% edge",
      small: "3–5% edge",
      medium: "5–7.5% edge",
      strong: "7.5–10% edge",
      extreme: "10%+ edge",
    },
    "Unknown edge"
  );
}
 
function getTrackerImpactKeyFromPickLike(pick = {}) {
const reasons = Array.isArray(pick?.trackerSoftInfluence?.reasons) ? pick.trackerSoftInfluence.reasons : [];
if (reasons.includes("tracker no-play block")) return "would_block";
  if (reasons.includes("tracker weak market")) return "weak";
  if (reasons.includes("tracker strong market")) return "strong";
  if (pick?.lockRestricted) return "restricted";
  return "none";
}
 
function getTrackerImpactLabel(key = "") {
   
  return labelFromKeyMap(
    key || "none",
    {
      would_block: "Would have been blocked",
      weak: "Weak market",
      strong: "Strong market",
      restricted: "Lock restricted",
    },
    "No tracker note"
  );
}
 
/* the line the pick was first published at: the main line it was decided on, else its first line, else its own */
const ihPublishedLine = (p) => { const v = [p && p.midLine, p && p.openLine, p && p.lineAtPick, p && p.line].find((x) => ihStrictFinite(x)); return v === undefined ? NaN : Number(v); };
function getLatestSeenLineForTrackedPick(pick = {}) {
  const cl = Number(pick?.closingLine);
  return ihStrictFinite(cl) && cl > 0 ? cl : null;
}
 
