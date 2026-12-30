/* PART of index.html. Inside on-DOMContentLoaded, piece 2 of 2. */
   
  window.updateLeagueDropdownIndicators = function () {
    const selectElement = document.getElementById("leagueSelect");
    if (!selectElement) return;
    let verifiedTunings = {};
     
    try {
      verifiedTunings = JSON.parse(localStorage.getItem("IH_VERIFIED_TUNINGS")) || {};
    } catch (e) {
      engineDebug("IH_VERIFIED_TUNINGS load failed", { error: e?.message || String(e) });
    }
     
    Array.from(selectElement.options).forEach((option) => {
      const leagueValue = option.value;
       
      if (verifiedTunings[leagueValue] && verifiedTunings[leagueValue].verified) {
         
        if (!option.text.includes("✓")) {
          option.text = option.text + " ✓";
          option.style.color = "#3a9c35";
          option.style.fontWeight = "800";
        }
      } else if (/ ✓$/.test(option.text)) { option.text = option.text.replace(/ ✓$/, ""); option.style.color = ""; option.style.fontWeight = ""; } /* no longer verified: the tick goes */
    });
  };
  setTimeout(window.updateLeagueDropdownIndicators, 1000);
});
