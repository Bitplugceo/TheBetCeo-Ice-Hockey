/* PART of index.html. */
function ihVenueSkipNotice(side, text) {
  try {
    const prefix = String(side).toUpperCase() === "A" ? "a" : "b";
    const mks = ["FT", "1H", "2H", "Q1", "Q2", "Q3", "Q4"];
    const inputs = [];
    mks.forEach((mk) => ["Scored", "Allowed"].forEach((m) => ["Home", "Away"].forEach((r) => {
      const el = document.getElementById(prefix + mk + m + r);
      if (el) inputs.push(el);
    })));
    const noteId = prefix + "VenueSkipNote";
    let note = document.getElementById(noteId);
    if (!text) {
      if (note && note.parentNode) note.parentNode.removeChild(note);
      inputs.forEach((el) => { if (el.parentElement && el.parentElement.dataset.venueSkip === "1") { el.parentElement.style.display = ""; delete el.parentElement.dataset.venueSkip; } });
      return;
    }
    inputs.forEach((el) => { if (el.parentElement) { el.parentElement.style.display = "none"; el.parentElement.dataset.venueSkip = "1"; } });
    const anchor = document.getElementById(prefix + "FTScored") || inputs[0];
    if (!note && anchor && anchor.parentElement && anchor.parentElement.parentElement) {
      note = document.createElement("div");
      note.id = noteId;
      note.style.cssText = "grid-column:1 / -1;font-size:11px;color:#888;padding:4px 2px;";
      anchor.parentElement.parentElement.appendChild(note);
    }
    if (note) note.textContent = text;
  } catch (_vs) {}
}
