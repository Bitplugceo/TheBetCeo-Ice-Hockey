/* PART of index.html. */
        });
      });
    }).catch(function (e) {
      status.errors.push(oldName + " -> " + newName + ": " + String(e && e.message || e));
      return false;
    });
  }

  migrateLocalStorage();
  window.__ihNamespaceMigration = (function () {
    if (!window.indexedDB) return Promise.resolve(status);
    return DB_MOVES.reduce(function (p, move) {
      return p.then(function () {
        return move.old.reduce(function (q, oldName) { return q.then(function (copied) { return copied ? true : copyDb(oldName, move.next); }); }, Promise.resolve(false)).then(function (copied) { if (copied) status.databasesCopied.push(move.next); });
      });
    }, Promise.resolve()).then(function () { return status; }, function (e) { status.errors.push(String(e && e.message || e)); return status; });
  })();
})();
