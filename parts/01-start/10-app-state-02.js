/* PART of index.html. */
  injuries: {
    get A() {
      return g_injA;
    },
    set A(v) {
      g_injA = v;
    },
    get B() {
      return g_injB;
    },
    set B(v) {
      g_injB = v;
    },
  },
   
  ui: {
     
    get modalView() {
      return g_trackerModalView;
    },
     
    set modalView(v) {
      g_trackerModalView = v;
    },
     
    get alertNeedsReview() {
      return g_engineAlertNeedsReview;
    },
     
    set alertNeedsReview(v) {
      g_engineAlertNeedsReview = v;
    },
     
    get alertLastLine() {
      return g_engineAlertLastLine;
    },
     
    set alertLastLine(v) {
      g_engineAlertLastLine = v;
    },
     
    get saveFailureCount() {
      return g_trackerSaveFailureCount;
    },
     
    set saveFailureCount(v) {
      g_trackerSaveFailureCount = v;
    },
     
    get inputErrors() {
      return g_fetchInputErrors;
    },
     
    set inputErrors(v) {
      g_fetchInputErrors = v;
    },
     
    get auditIssues() {
      return g_fetchAuditIssues;
    },
     
    set auditIssues(v) {
      g_fetchAuditIssues = v;
    },
  },
   
  context: {
    get data() {
      return g_massacreFetchContext;
    },
    set data(v) {
      g_massacreFetchContext = v;
    },
  },
   
  tracker: {
    get state() {
      return g_trackerState;
    },
    set state(v) {
      g_trackerState = v;
    },
    get derived() {
      /* Design: these numbers are worked out when a prediction or a page asks for them, not after every save. */
      if (g_ihDerivedStale) { g_ihDerivedStale = false; rebuildTrackerDerivedState(); }
      return g_trackerDerivedState;
    },
    set derived(v) {
      g_trackerDerivedState = v;
    },
  },
};
 
