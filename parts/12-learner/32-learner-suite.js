/* PART of index.html. */
 
(function () {
  "use strict";
  function setSuiteStatus(message) {
    window.__ihLearningSuiteStatusText = String(message || "");
    try { const el=document.getElementById("ihCompleteSuiteStatus"); if(el) el.textContent=window.__ihLearningSuiteStatusText; } catch(_e) {}
  }
  function sleep(ms) { return new Promise(resolve=>setTimeout(resolve,ms)); }
  function fallbackCopy(payload) {
    const ta=document.createElement("textarea"); ta.value=payload; ta.setAttribute("readonly","");
    ta.style.cssText="position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(ta); let ok = false;
    try { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); ok = document.execCommand("copy"); } catch (_e) { ok = false; } finally { ta.remove(); }
    return ok;
  }
   
  function ihCopyControlText(type, value, checked, selectedTexts) {
    const t = String(type || "").toLowerCase();
    if (t === "file" || t === "button" || t === "submit" || t === "reset" || t === "image" || t === "hidden" || t === "password") return null;
    if (t === "checkbox" || t === "radio") return checked ? "[x]" : "[ ]";
    if (t === "select-one" || t === "select-multiple") return (selectedTexts || []).join(", ");
    return String(value == null ? "" : value);
  }
   
  window.ihCopyEntireLearningPage = async function(button, opts) {
    const panel=document.getElementById("trackerAnalyticsPanel");
    if(!panel) { if(typeof alert==="function") alert("Open the Learning page first."); return false; }
    if(window.__ihCopyPageBusy) return {ok:false,busy:true};
    window.__ihCopyPageBusy=true;
    const doneLabel="Copied complete page ✓";
    if(button && button.dataset.ihCopyPrior==null) { try { button.dataset.ihCopyPrior=button.textContent; } catch(_e) {} }
    const prior=button ? (button.dataset && button.dataset.ihCopyPrior!=null ? button.dataset.ihCopyPrior : button.textContent) : null;
    /* the page is drawn anew while it is copied: the answer belongs on the button that stands there now */
    const tell=label=>{
      const how=button.getAttribute("onclick"), b=button.isConnected||!how ? button : Array.from(panel.querySelectorAll("button")).find(x=>x.getAttribute("onclick")===how) || button;
      b.dataset.ihCopyPrior=prior; b.textContent=label;
      if(b.__ihCopyTimer) clearTimeout(b.__ihCopyTimer);
      b.__ihCopyTimer=setTimeout(()=>{ b.textContent=prior; },1800);
    };
    const buildPayload=async()=>{
      const legacy=panel.querySelector("#ihLegacyLedgerDetails");
      if(legacy && window.ihLegacyLedgerEnsureLoaded) {
        const ok=await window.ihLegacyLedgerEnsureLoaded(legacy,true);
        if(!ok) throw new Error("The Legacy ledger could not be fully loaded for copying.");
      }
      await sleep(60);
      const clone=panel.cloneNode(true);
      clone.querySelectorAll("details").forEach(d=>{d.open=true; d.removeAttribute("closed");});
      const live=Array.from(panel.querySelectorAll("input,select,textarea")), cl=Array.from(clone.querySelectorAll("input,select,textarea"));
      for(let i=0;i<cl.length;i++) {
        const el=cl[i], srcEl=live.length===cl.length?live[i]:el, tag=String(el.tagName||"").toLowerCase();
        let text;
        if(tag==="select") text=ihCopyControlText(srcEl.multiple?"select-multiple":"select-one",null,false,Array.from(srcEl.options||[]).filter(o=>o.selected).map(o=>String(o.textContent||"").trim()));
        else if(tag==="textarea") text=String(srcEl.value==null?"":srcEl.value);
        else text=ihCopyControlText(srcEl.type,srcEl.value,srcEl.checked,null);
        if(text===null) { el.remove(); continue; }
        const span=document.createElement("span"); span.textContent=" "+text+" "; el.replaceWith(span);
      }
      clone.querySelectorAll("script,style,input[type=file]").forEach(el=>el.remove());
      clone.querySelectorAll("button").forEach(el=>el.remove());
      clone.style.cssText+=";position:fixed!important;left:-100000px!important;top:0!important;width:"+Math.max(320,panel.clientWidth||900)+"px!important;height:auto!important;max-height:none!important;overflow:visible!important;opacity:0!important;pointer-events:none!important";
      document.body.appendChild(clone);
      let body=String(clone.innerText||clone.textContent||"").trim();
      clone.remove();
      if(!body) throw new Error("No copyable page text was found.");
      const titleEl=document.getElementById("trackerHeadTitle");
      const title=titleEl&&titleEl.textContent?titleEl.textContent.trim():"THEBETCEO Learning page";
      return title+"\n"+"=".repeat(Math.min(60,Math.max(8,title.length)))+"\n"+body;
    };
    try {
       
      const canItem=!!(navigator.clipboard&&typeof navigator.clipboard.write==="function"&&typeof window.ClipboardItem==="function");
      const p=buildPayload();
      if(opts&&opts.download) {
        const payload=await p;
        let downloaded=false;
        try {
          const stamp=new Date().toISOString().replace(/[:.]/g,"-").slice(0,19);
          const blob=new Blob([payload],{type:"text/plain;charset=utf-8"});
          const url=URL.createObjectURL(blob);
          const a=document.createElement("a");
          a.href=url;
          a.download="ih-learning-page-"+stamp+".txt";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(()=>{try{URL.revokeObjectURL(url);}catch(_eR){}},4000);
          downloaded=true;
        } catch(_eDl) {}
        if(button) tell(downloaded?"Downloaded ✓":"Download failed");
        return {ok:downloaded,characters:payload.length,downloaded:downloaded};
      }
      let ok=false;
      if(canItem) {
        try { await navigator.clipboard.write([new window.ClipboardItem({"text/plain":p.then(t=>new Blob([t],{type:"text/plain"}))})]); ok=true; } catch(_e) { ok=false; }
      }
      const payload=await p;
      if(!ok) { try { if(navigator.clipboard&&typeof navigator.clipboard.writeText==="function") { await navigator.clipboard.writeText(payload); ok=true; } } catch(_e) { ok=false; } }
      if(!ok) ok=fallbackCopy(payload);
      if(!ok) throw new Error("Safari did not grant clipboard access. Use the page Copy button from the open page and allow clipboard access.");
      if(button) tell(doneLabel);
      return {ok:true,characters:payload.length,includesCollapsedDetails:true};
    } catch(e) {
      if(button&&prior!=null) button.textContent=prior;
      if(typeof alert==="function") alert("Full Learning-page copy failed: "+String(e&&e.message||e));
      return {ok:false,error:String(e&&e.message||e)};
    } finally { window.__ihCopyPageBusy=false; }
  };
  window.ihDownloadEntireLearningPage = function(button) { return window.ihCopyEntireLearningPage(button, { download: true }); };

  window.ihRunCompleteLearningSuite = async function(button) {
    return { ok: false, automatic: true, reason: "The learning suite is automatic; the Learning page is a read-only dashboard." };
  };
   
  try {
    const KEY="IH_COMPLETE_LEARNING_SUITE_V1", raw=localStorage.getItem(KEY);
    if(raw){
      const prior=JSON.parse(raw), cnt=(st)=>(prior.stages||[]).filter(x=>x.status===st).length;
      if(prior&&prior.running===true&&!prior.finishedAt){
        const cut=(prior.stages||[]).find(x=>x.status==="running");
        (prior.stages||[]).forEach(x=>{if(x.status==="running")x.status="interrupted";});
        prior.running=false;prior.ok=false;prior.interrupted=true;prior.interruptedDetectedAt=new Date().toISOString();
        prior.error="Run did not finish in this page (reload, tab suspension or another tab)"+(cut?" while running: "+cut.name:"")+".";
        try{localStorage.setItem(KEY,JSON.stringify(prior));}catch(_e){}
        window.__ihCompleteLearningSuiteState=prior;
        setSuiteStatus("Last suite run did not finish"+(cut?" (stopped during: "+cut.name+")":"")+" · "+cnt("complete")+" stage(s) had completed. Review them, then run again to retry.");
      } else if(prior&&prior.finishedAt) {
        setSuiteStatus((prior.ok?"Last full suite completed ":"Last suite stopped ")+prior.finishedAt+" · "+cnt("complete")+" complete / "+cnt("partial")+" partial / "+cnt("skipped")+" skipped of 7 stages.");
      }
    }
  } catch(_e){}
})();
