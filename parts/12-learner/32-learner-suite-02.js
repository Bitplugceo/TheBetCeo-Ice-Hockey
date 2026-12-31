/* PART of index.html. */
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
