/* PART of index.html. */
  return {
    log,
    clear,
    copy,
    toggleFilter,
    open,
    close,
    runTestFetch,
    get isOpen() {
      return _isOpen;
    },
    get logs() {
      return _log;
    },
  };
})();
