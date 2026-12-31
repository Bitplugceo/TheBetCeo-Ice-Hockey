/* PART of index.html. Inside on-DOMContentLoaded, piece 1 of 2. */
 
document.addEventListener("DOMContentLoaded", () => {
  if (ensureFreshBuild()) return;
  makeSectionsCollapsible();
   
  const headerErrorBtn = document.getElementById("headerErrorBtn");
   
  if (headerErrorBtn) {
    headerErrorBtn.style.display = "none";
    headerErrorBtn.classList.remove("active");
  }
  const trackerToggleBtn = document.getElementById("trackerToggleBtn");
   
  if (trackerToggleBtn)
     
    trackerToggleBtn.addEventListener(
      "click",
      withErrorBoundary(openTrackerModal, "openTrackerModal"),
    );
  const trackerMilitaryRaidBtn = document.getElementById("trackerMilitaryRaidBtn");
   
  if (trackerMilitaryRaidBtn) {
    let raidTap = 0;
    trackerMilitaryRaidBtn.addEventListener("click", () => { clearTimeout(raidTap); raidTap = setTimeout(() => triggerTrackerMilitaryRaid(), 300); }); /* a double tap is not a raid */
    trackerMilitaryRaidBtn.addEventListener("dblclick", (e) => { e.stopImmediatePropagation(); clearTimeout(raidTap); toggleTrackerDebugView(); });
  }
  const trackerConfigBtn = document.getElementById("trackerConfigBtn");
  if (trackerConfigBtn) trackerConfigBtn.addEventListener("click", toggleTrackerConfigsView);
  const trackerCloseBtn = document.getElementById("trackerCloseBtn");
  if (trackerCloseBtn) trackerCloseBtn.addEventListener("click", closeTrackerModal);
  const trackerDeleteCancelBtn = document.getElementById("trackerDeleteCancelBtn");
  const trackerDeleteOkBtn = document.getElementById("trackerDeleteOkBtn");
   
  if (trackerDeleteCancelBtn)
     
    trackerDeleteCancelBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideTrackerDeleteConfirm(false);
    });
   
  if (trackerDeleteOkBtn)
     
    trackerDeleteOkBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideTrackerDeleteConfirm(true);
    });
  const trackerDeleteConfirm = document.getElementById("trackerDeleteConfirm");
   
  if (trackerDeleteConfirm)
     
    trackerDeleteConfirm.addEventListener("click", (e) => {
       
      if (e.target === trackerDeleteConfirm) {
        e.preventDefault();
        e.stopPropagation();
        hideTrackerDeleteConfirm(false);
      }
    });
  const trackerCopyDataBtn = document.getElementById("trackerCopyDataBtn");
   
  if (trackerCopyDataBtn)
     
    trackerCopyDataBtn.addEventListener("click", function () {
      if (isTrackerConfigsView()) {
        if (window.ihCopyEntireLearningPage) window.ihCopyEntireLearningPage(trackerCopyDataBtn);
        else copyConfigsData();
      } else copyTrackerData();
    });
  const trackerHeadTitle = document.getElementById("trackerHeadTitle");
   
  if (trackerHeadTitle)
     
    trackerHeadTitle.addEventListener("click", () => {
      if (!isTrackerPicksView()) setTrackerModalView("picks");
    });
  const trackerModal = document.getElementById("trackerModal");
   
  if (trackerModal) {
     
    trackerModal.addEventListener("click", (e) => {
      if (e.target !== trackerModal) return;
      if (Date.now() < g_trackerIgnoreBackdropUntil) return;
      if (document.getElementById("trackerDeleteConfirm")?.classList.contains("open")) return;
      closeTrackerModal();
    });
  }
  const trackedPicksBody = document.getElementById("trackedPicksBody");
   
  if (trackedPicksBody)
     
    trackedPicksBody.addEventListener(
      "click",
      withErrorBoundary(handleTrackedPicksActionClick, "handleTrackedPicksActionClick"),
    );
  const leagueSelect = document.getElementById("leagueSelect");
  if (leagueSelect) leagueSelect.addEventListener("change", onLeagueChange);
  const fixturesTodayBtn = document.getElementById("fixturesTodayBtn");
   
