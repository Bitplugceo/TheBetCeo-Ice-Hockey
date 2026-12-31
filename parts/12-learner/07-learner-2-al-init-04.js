/* PART of index.html. Inside installIHAutonomousLearner, piece 2 of 16. */
            try {
              if (window.ihDurable) setTimeout(function () {
                window.ihDurable.syncLedger({
                  getBatches: function () { return g_ihAL.batches; },
                  add: function (b) { g_ihAL.batches.push(b); ihALPutBatch(b); },
                  mergeMeta: function (m) { ihALMergeMeta(m); },
                  finish: function (n) { ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty(); g_ihAL.lastNotice = "Recovered " + n + " runs from the durable copy."; ihALSaveMeta(); ihALNotify(); }
                });
              }, 1200);
            } catch (_ds) {}
            resolve(true);
          };
          mr.onsuccess = function () { metaVal = mr.result || null; metaDone = true; done(); };
          mr.onerror = function () { readFailed = true; metaDone = true; done(); };
          br.onsuccess = function () {
            const cursor = br.result;
            if (cursor) {
              batchesVal.push(cursor.value);
              cursor.continue();
            } else {
              batchesDone = true;
              done();
            }
          };
          br.onerror = function () { readFailed = true; batchesDone = true; done(); };
        } catch (_e) {
          ihALNotRead(resolve);
        }
      };
    }));
    return ihALInitPromise;
  }
