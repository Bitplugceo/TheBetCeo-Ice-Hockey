/* PART of index.html. */
  if (settledEdit) {
    const encoded = settledEdit.getAttribute("data-sig") || "";
    const sig = encoded ? ihSigDecode(encoded) : "";
    if (sig) settleTrackedPickManualFull(sig);
    return;
  }
  const btn = target.closest?.(".tracker-settle-btn");
  if (!btn) return;
  const resultStatus = String(btn.getAttribute("data-manual-settle") || "").toLowerCase();
  const encodedSig = String(btn.getAttribute("data-sig") || "");
  const signature = encodedSig ? ihSigDecode(encodedSig) : "";
  if (!signature || !["win", "loss", "push"].includes(resultStatus)) return;
  btn.disabled = true;
   
  const settle = async () => {
    g_manualSettleInFlight = true;
     
    try {

      const ok = await settleTrackedPick(signature, resultStatus);
       
      if (!ok) {
        trackerDebug("manual settle did not apply", { signature, result: resultStatus });
      }
    } finally {
      g_manualSettleInFlight = false;
    }
  };
   
  settle()
    .catch((err) => {
      console.error("[IH Engine] manual settle failed", err);
       
      trackerDebug("manual settle failed", {
        error: String(err?.message || err),
        result: resultStatus,
      });
    })
    .finally(() => {
      btn.disabled = false;
    });
}

 
 

