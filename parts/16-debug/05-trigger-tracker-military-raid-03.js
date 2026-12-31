/* PART of index.html. */
function getDebugSeverity(line) {
  const text = String(line || "").toLowerCase();
  if (!text) return "";
   
  if (
    text.includes("normal fallback") ||
    text.includes("worker path unavailable") ||
    text.includes("direct path miss") ||
    text.includes("short worker fallback") ||
    text.includes("direct allowlisted hosts") ||
    text.includes("worker fetch failed, trying direct")
  ) {
    /* the harmless words are taken out first; what is left decides */
    const rest = ["normal fallback", "worker path unavailable", "direct path miss", "short worker fallback", "direct allowlisted hosts", "worker fetch failed, trying direct"].reduce((t, w) => t.split(w).join(" "), text);
    if (/"[a-z0-9_]*(?:fail|error|mismatch|reject)[a-z0-9_]*"\s*:\s*(?:[1-9]\d*|true)/.test(rest) || /\b(critical|fatal|fail|failed|failure|error|mismatch|rejected|rejection)\b/.test(rest)) return "error";
    return "ok";
  }
   
  if (
    /\b(critical|fatal|fail|failed|failure|error|mismatch|rejected|rejection|runtime|uncaught|exception|invalid state|invalid operation|missing competition data)\b/.test(
      text,
    )
  ) {
    return "error";
  }
  if (/\b(warning|warn|fallback|watch|pending)\b/.test(text)) return "warn";
   
  if (/\b(settled|success|pass|snapshot|merged|response|push start|complete|verified)\b/.test(text))
    return "ok";
  return "";
}

 
 
function getDebugSeverityClass(line) {
  const severity = getDebugSeverity(line);
  if (severity === "error") return "debug-critical";
  if (severity === "warn") return "debug-warn";
  if (severity === "ok") return "debug-ok";
  return "";
}
 
function prioritizeDebugLines(lines = [], limit = 10) {
  const rank = { error: 0, warn: 1, ok: 2, "": 3 };
   
  return (Array.isArray(lines) ? lines : [])
    .filter((line) => {
      const text = line.toLowerCase();
       
      const isSpam =
        text.includes("push start") ||
        text.includes("flush save") ||
        text.includes("apply response") ||
        text.includes("settle/sync") ||
        text.includes("state found") ||
        text.includes("state loaded") ||
        text.includes("merged state");
       
      return (
        !isSpam || text.includes("error") || text.includes("failed") || text.includes("level 2")
      );
    })
    .map((line, index) => ({ line, index, severity: getDebugSeverity(line) }))
    .sort((a, b) => {
       
      if (a.line.toLowerCase().includes("level 2") && !b.line.toLowerCase().includes("level 2"))
        return -1;
       
      if (!a.line.toLowerCase().includes("level 2") && b.line.toLowerCase().includes("level 2"))
        return 1;
      const diff = (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9);
      return diff !== 0 ? diff : a.index - b.index;
    })
    .slice(0, limit)
    .map((row) => {
      const stackSplit = row.line.indexOf(" | Stack:");
       
      if (stackSplit !== -1) {
        const msgPart = row.line.substring(0, stackSplit);
         
        const stackPart = row.line
          .substring(stackSplit + 9)
          .trim()
          .replace(/\\n/g, "\n");
        return `${msgPart}\n\n${stackPart}`;
      }
      const jsonSplit = row.line.indexOf(" | {");
       
      if (jsonSplit !== -1) {
         
