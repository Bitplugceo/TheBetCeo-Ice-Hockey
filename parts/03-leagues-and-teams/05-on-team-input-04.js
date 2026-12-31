/* PART of index.html. */
document.addEventListener("keydown", (e) => {
  if (!activeDropTeam) return;
  const dropId = activeDropTeam === "A" ? "dropA" : "dropB";
  const drop = document.getElementById(dropId);
  const items = [...drop.querySelectorAll("div:not(.group-label)")];
  if (!items.length) return;
  const current = drop.querySelector(".active");
  const idx = items.indexOf(current);
   
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (current) current.classList.remove("active");
    items[Math.min(idx + 1, items.length - 1)].classList.add("active");
  }   else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (current) current.classList.remove("active");
    items[Math.max(idx - 1, 0)].classList.add("active");
  }   else if (e.key === "Enter") {
     
    if (current) {
      e.preventDefault();
      current.dispatchEvent(new MouseEvent("mousedown"));
    }
  }   else if (e.key === "Escape") {
    closeDrop(dropId);
    activeDropTeam = null;
  }
});
