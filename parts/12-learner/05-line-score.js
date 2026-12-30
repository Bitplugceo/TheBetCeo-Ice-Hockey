/* PART of index.html. */
/* Design: every learner judges a game from its line and the final score only. One score is shared by all of them: a win
   earns (1 - m) / m, a loss costs 1 and a push is 0, where m is the lowest win rate worth playing (IH_MIN_WIN_RATE).
   The total is therefore plays x (win rate - m), scaled: more plays help only while the win rate stays above m. */
/* LOCKED NOTE #26: chosen by the owner, see LOCKED-NOTES.md. */
window.IH_MIN_WIN_RATE = 0.55;
function ihLineScore(result) { var x = String(result || "").toUpperCase(), m = window.IH_MIN_WIN_RATE; return x === "WIN" ? (1 - m) / m : x === "LOSS" ? -1 : x === "PUSH" ? 0 : null; }
