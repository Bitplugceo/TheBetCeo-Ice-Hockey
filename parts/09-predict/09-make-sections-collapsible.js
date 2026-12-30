/* PART of index.html. */

 
 
function makeSectionsCollapsible() {
   
  document.querySelectorAll(".section").forEach((section) => {
    if (section.dataset.collapsibleReady === "1") return;
    const heading = section.querySelector("h3");
    if (!heading) return;
    section.dataset.collapsibleReady = "1";
    const titleHTML = heading.innerHTML;
    const body = document.createElement("div");
    body.className = "section-body";
    const children = [...section.childNodes];
     
    children.forEach((node) => {
      if (node !== heading) body.appendChild(node);
    });
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "section-toggle"; btn.setAttribute("aria-expanded", "false");
    const titleSpan = document.createElement("span");
    titleSpan.className = "toggle-title";
    titleSpan.innerHTML = titleHTML;
    const iconSpan = document.createElement("span");
    iconSpan.className = "toggle-icon";
    iconSpan.innerHTML = "&#9662;";
    btn.appendChild(titleSpan);
    btn.appendChild(iconSpan);
     
    btn.addEventListener("click", (ev) => {
      const ae = document.activeElement;
       
      if (ae && section.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      section.classList.toggle("collapsed"); btn.setAttribute("aria-expanded", section.classList.contains("collapsed") ? "false" : "true");
    });
    section.innerHTML = "";
    section.appendChild(btn);
    section.appendChild(body);
    section.classList.add("collapsed");
  });
}
