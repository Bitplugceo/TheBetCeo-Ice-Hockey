/* PART of index.html. */

 
 

 
 


 
 
 

 
 
 

 
 
 
 

 
 

 

 

 
 

 

 
 

 

 
 
 

 
 
 

 
 
 
 

 
 
 

 
 

 
 

 
 
 
const FIELD_GROUPS = {
  markets: [
    "ftMarket", "p1Market", "teamAMarket", "teamBMarket", "handicapMarket",
    "teamAQ1Market", "teamBQ1Market",
    "q1Market", "q2Market", "q3Market", "q4Market", "hqMarket", "lqMarket"],
  teamAOverall: ["aFTScored"],
  teamBOverall: ["bFTScored"],
  h2h: [
    "aFTH2H",
    "bFTH2H"],
  autoTags: ["aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag"],
  periodInputs: [],
};
 
function setFieldValues(ids, value = "") {
   
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = value;
  });
}
 
function setDisplayValues(ids, displayValue) {
   
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = displayValue;
  });
}
 
function hideInjuryBox() {}

