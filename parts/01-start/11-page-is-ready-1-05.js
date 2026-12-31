/* PART of index.html. Inside on-DOMContentLoaded, piece 1 of 2. */
            return {
              market: pk.marketKey || pk.name,
              pick: pk.pick,
              reason: pk.noPlayReason || pk.playReason || pk.whyPick || ("") || null,
              copyLog: pk.copyLog || null,
            };
          });
        }
      } catch (_np) {}
      const text = JSON.stringify(out, null, 2);
       
      const setFb = (ok) => {
        inputsCopyBtn.textContent = ok ? "✅" : "❌";
         
        setTimeout(() => {
          inputsCopyBtn.textContent = "🗒️";
        }, 1800);
      };
      copyTextToClipboard(text, setFb);
    });
  }
