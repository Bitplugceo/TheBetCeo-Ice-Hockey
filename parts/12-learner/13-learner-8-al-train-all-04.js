/* PART of index.html. Inside installIHAutonomousLearner, piece 8 of 16. */
  const ihALTunH = new WeakMap();
  function ihALTunHash(arr) { let h = ihALTunH.get(arr); if (!h) { const j = JSON.stringify(arr); h = ihALHash(j) + "-" + j.length; ihALTunH.set(arr, h); } return h; }
  function ihALInternTunables(b, intern, reg) {
    const cs = b && b.configSnapshot; if (!cs) return;
    if (!Array.isArray(cs.tunables) && cs.tunablesHash && reg && reg[cs.tunablesHash]) cs.tunables = reg[cs.tunablesHash];
    if (!Array.isArray(cs.tunables) || !cs.tunables.length) return;
    const h = ihALTunHash(cs.tunables); cs.tunablesHash = h;
    const prev = intern.get(h); if (prev) cs.tunables = prev; else intern.set(h, cs.tunables);
  }
  async function ihALInternAll() { const intern = new Map(), L = g_ihAL.batches; for (let i = 0; i < L.length; i++) { ihALInternTunables(L[i], intern, null); if (i % 40 === 39) await ihALYieldToBrowser(); } }
  async function ihALStreamBatches(file, onHead, onBatch, CH) {
    const dec = new TextDecoder("utf-8"), size = file.size; CH = CH || 4 * 1048576;
    let pos = 0, pre = "", phase = 0, depth = 0, inStr = false, esc = false, partial = "", done = false, tail = "";
while (pos < size && !done) {
      const buf = await file.slice(pos, Math.min(size, pos + CH)).arrayBuffer(); pos += buf.byteLength;
      let t = dec.decode(buf, { stream: pos < size });
      if (phase === 0) {
        pre += t; const m = /"batches"\s*:\s*\[/.exec(pre);
        if (!m) { if (pre.length > 80e6) throw new Error("Backup header not found."); continue; }
        let head = {}; try { head = JSON.parse(pre.slice(0, m.index).replace(/,\s*$/, "") + "}"); } catch (_e) {}
        onHead(head); t = pre.slice(m.index + m[0].length); pre = ""; phase = 1;
      }
      let s = partial ? 0 : -1;
      for (let i = 0; i < t.length; i++) {
        const c = t.charCodeAt(i);
        if (inStr) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) inStr = false; continue; }
        if (c === 34 && depth > 0) { inStr = true; continue; }
        if (depth === 0 && c !== 123 && c !== 93 && c !== 44 && c > 32) throw new Error("The learner backup holds something that is not a prediction.");
        if (c === 123 || c === 91) { if (depth === 0 && c === 123) s = i; depth++; continue; }
        if (c === 125 || c === 93) {
          if (depth === 0) { if (c === 93) {
done = true;
tail = t.slice(i + 1);
break;
}
continue; }
          depth--;
          if (depth === 0 && c === 125) { const obj = partial + t.slice(s < 0 ? 0 : s, i + 1); partial = ""; s = -1; await onBatch(obj); }
        }
      }
      if (!done && s >= 0) partial += t.slice(s);
    }
if (done) {
while (pos < size) {
const buf = await file.slice(pos, Math.min(size, pos + CH)).arrayBuffer();
pos += buf.byteLength;
tail += dec.decode(buf, { stream: pos < size });
}
if (!/^\s*\}\s*$/.test(tail)) throw new Error("Learner backup is truncated or incomplete.");
}
if (!done || depth !== 0 || inStr || partial !== "") throw new Error("Learner backup is truncated or incomplete.");
  }
