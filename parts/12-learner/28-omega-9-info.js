/* PART of index.html. Inside installIHOmega, piece 9 of 12. */
  const INFO = {
    decisionInventory: { title: "Decision categories", body: "<p>How many saved markets were played and how many each rule stopped. A stopped pick is checked against the real result too.</p>" },
    edgeLab: { title: "Edge Lab", body: "<p>Studies of the finished picks: how losses happened, pairs of teams, sizes of lines, rest days. They describe the past and change no pick.</p>" },
    engineHealthLearner: { title: "Engine health", body: "<p>The present state of the engine: feeds, saving and errors.</p>" },
    liveNow: { title: "What is live now", body: "<p>What the engine plays with at this moment: its rule, its formula, and every value it has learned and put to work by itself. Nothing waits for you.</p><ul><li><b>Projection corrections</b> move the engine's own number of a market.</li><li><b>Learned play minimums</b> make a league and market stricter or easier.</li><li><b>On hold</b>: a league or market that was losing; it comes back by itself.</li></ul>" },
    settleCoverage: { title: "Settlement coverage", body: "<p>Games whose saved predictions still wait for a final result. The server collects results around the clock and this page grades the predictions with them. A record without any result is kept as it is; a result is never made up.</p>" },
    overview: {
      title: "Autonomous learning brain — overview",
      body: `<p>This is OMEGA’s control room for background learning and self-audit jobs. It analyses eligible settled prediction rows and prior game facts, tests candidate settings against later unseen results, records the engine version, and reports data or grading problems. Research runs by itself; a button on this page starts a fresh run at once.</p><ul><li><strong>Autonomous walk-forward:</strong> the supervisor schedules fresh replay and validation cycles as verified captures, settlements and historical facts arrive. No page action is needed.</li><li><strong>Observe (level 1):</strong> records and evaluates evidence and changes nothing in live predictions.</li><li><strong>Levels 2 and 3:</strong> also correct the stated chances once that is proven on later games, and let the watchdog repair stored grades that contradict their own numbers. The formula itself is judged by the past seasons on the server, not here.</li></ul><p>The timestamp or message below the bar shows the latest job state. A completed run means the analysis completed; it does not automatically mean the extra policy beat the plain engine.</p><div class="ihom-info-note"><strong>Important:</strong> The learner’s historical results are evidence, not a guarantee of future outcomes. Keep checking sample sizes, later holdout results, data quality and the Watchdog findings.</div>`
    },
    settledRows: {
      title: "Settled rows tested",
      body: `<p>This number counts eligible settled market rows used in the latest OMEGA policy backtest. A row must contain usable settled outcome data and the relevant pre-game inputs, such as a line, projection and threshold.</p><ul><li>It counts <strong>market rows</strong>, not necessarily unique games. One game can contribute more than one market row.</li><li>The policy lab uses chronological training and later holdout samples; rows that lack required inputs are not part of this test.</li><li>The current policy lab needs at least 60 eligible rows before it searches candidate policies. That is a minimum for the search, not proof that the sample is large enough for a reliable conclusion.</li></ul><p>If this count is unexpectedly low, check that picks were captured before tip-off and that settlements, lines, projections and thresholds were saved.</p>`
    },
    gamesMemory: {
      title: "Games in memory",
      body: `<p>This is the number of unique historical game facts currently loaded into OMEGA’s memory fact base. Those facts support line-aware comparisons for matching teams and fixtures.</p><ul><li>The count is not the same as the number of settled prediction rows shown in the first card.</li><li>Memory can only help when the saved team names resolve to recognised teams and the available historical information predates the game being evaluated.</li><li>A low count, or zero, means the memory model has little or no game history available; the engine’s plain baseline can still be evaluated separately.</li></ul><p>To improve coverage, preserve usable score histories and consistent team naming. Never interpret a larger memory count by itself as proof of more accurate predictions.</p>`
    },
    memoryCoverage: {
      title: "Memory coverage",
      body: `<p>This percentage is the share of settled rows for which OMEGA could produce a usable prior-only memory estimate using its reference memory configuration. The calculation checks whether a memory estimate exists for each eligible row.</p><ul><li><strong>High coverage:</strong> the historical facts and team identities matched for more rows.</li><li><strong>Low coverage:</strong> many rows lacked a matching team/fixture history or enough usable prior facts.</li><li>Coverage is a data-availability measure. It is <strong>not</strong> a win rate, confidence score, probability, or proof that the memory estimate is accurate.</li></ul><p>The Watchdog raises a finding when enough rows exist and memory coverage falls below its configured 40% check.</p>`
    },
    policy: {
      title: "Policy status",
      body: `<p>This badge reports the current status of OMEGA’s line-aware memory and trap policy.</p><ul><li><strong>GATHERING:</strong> the test does not yet have the minimum evidence needed for a policy search; the main configuration stores this as OFF until there is enough data.</li><li><strong>OFF:</strong> no candidate passed the applicable checks, or the candidate did not beat the plain engine. The extra policy is not activated.</li><li><strong>PROMISING:</strong> a candidate was ahead on later data but statistical evidence was not strong enough. It remains in shadow rather than being treated as proven.</li><li><strong>ARMED:</strong> the candidate met the implementation’s holdout-size, changed-row and confidence-interval requirements to be eligible for activation when the selected autopilot level permits it.</li></ul><p>The badge is a status label, not a rating of a specific upcoming pick. Open the Policy Lab card to see the verdict and comparison figures.</p>`
    },
    policyLab: {
      title: "Policy Lab — line-aware memory + traps",
      body: `<p>The Policy Lab compares the plain engine with candidate add-on rules using settled rows arranged in time order. It uses the first 60% for candidate selection and tests the selected candidate on the later 40% that was held back from that search.</p><ul><li><strong>Verdict:</strong> why the current add-on policy was accepted, rejected, or left off.</li><li><strong>Settings it chose:</strong> memory weight, trap threshold, cold-streak limit and memory half-life for a promising or armed candidate.</li><li><strong>Plain engine, unseen games:</strong> holdout performance of the baseline on later games.</li><li><strong>With OMEGA, unseen games:</strong> later-game result using the candidate policy.</li><li><strong>Blend only / veto only:</strong> ablation checks that separate the contribution of the memory blend from trap/cold-streak vetoes.</li></ul><p>The search needs at least 60 rows. Activation requires stronger conditions than a positive training result; the implementation also checks later holdout size, enough changed decisions and a bootstrapped 95% interval. If the candidate does not hold up on unseen games, it is rejected.</p><div class="ihom-info-note">Plays, hit rate and units are historical sample summaries. They do not establish that the next pick has an edge, and small samples can vary substantially.</div>`
    },
    pastSeasons: {
      title: "Past seasons played again",
      body: `<p>Every day the server plays all stored past games again, each one with only what was known on the morning of that game, and writes down how far the formula was off. The first line names the version that plays now; the ratings are the strength numbers of every team, renewed each day.</p><ul><li><strong>Misses by:</strong> the average distance between the expected and the real number.</li><li><strong>Called / won:</strong> of all chances of 58% or more, how high they were called and how many came true. The two numbers should be close.</li><li><strong>Other settings that did better:</strong> settings that beat the live formula on the seasons before July 2025 and again on the games since.</li></ul>`
    },
    brainWatch: {
      title: "The brain on the server",
      body: `<p>The brain runs on the server every hour. It learns from how the bookmakers' lines move, and writes test picks down before the games start. Later they are held against the bookmaker's last line and the final score. It changes no pick in this app. It counts as proven only after 200 games with a finished test pick and a clear advantage over the bookmaker's own chance; when the advantage goes away, it goes back to testing by itself.</p>`
    },
    engineDna: {
      title: "Engine DNA — which formula is playing",
      body: `<p>Every pick carries the version of the formula that made it. A new version starts a new era: the learner then tests its settings on the picks of that version only, because what an older formula got right or wrong says nothing about the new one. The record keeps every pick.</p><ul><li><strong>Current era:</strong> its number and the day it began.</li><li><strong>Formula:</strong> the version that plays now.</li></ul>`
    },
    watchdog: {
      title: "Watchdog — automatic engine audit",
      body: `<p>The Watchdog scans stored results and operational state for issues that can distort learning or reporting. Each row names a finding, gives available detail and shows a severity tag.</p><ul><li><strong>Grading mismatch:</strong> compares stored OVER/UNDER results with their line and actual value. At eligible higher policy levels, mismatches can be re-graded while the prior result is retained for inspection.</li><li><strong>Edge/side contradiction:</strong> flags a played selection whose stored edge conflicts with its side.</li><li><strong>Late capture:</strong> detects predictions recorded at or after kickoff, which are excluded from safe learning to avoid result leakage.</li><li><strong>Stuck settlement:</strong> flags pending records whose event is more than two days old.</li><li><strong>Calibration / regime shift:</strong> checks stated probabilities and detects changes in projection-error behaviour when enough samples exist.</li><li><strong>Names, storage, database and runtime:</strong> highlights weak memory matching, storage pressure, non-persistent data and repeated runtime errors.</li></ul><p>Use each finding’s detail and suggested fix to investigate the cause. No findings means the current checks did not report a problem; it does not prove the engine is bug-free.</p>`
    },
    liveEvidence: {
      title: "Live forward evidence",
      body: `<p>This section summarises evidence gathered from live prediction records that later settled, rather than only from the current retrospective training search.</p><ul><li><strong>Would-veto plays that settled:</strong> count of stored plays on which a trap rule would have blocked the play, with the observed win fraction for those rows.</li><li><strong>Memory vs engine error:</strong> compares mean absolute error (MAE) from the base engine projection with error from the stored memory estimate over matched settled examples. Lower MAE is better on that sample.</li></ul><p>The section appears only when the learner has relevant records. Treat the sample count and comparability of the predictions as part of the interpretation; a small difference over few games is not conclusive proof.</p>`
    },
    log: {
      title: "Learner log",
      body: `<p>The log shows the most recent OMEGA events, such as completed backtests, policy state changes, settings promotions, repairs and job errors. The dashboard displays only the latest six entries to keep this panel compact.</p><p>Use it to understand what the learner just did and why a status changed. Detailed structured findings are in the Watchdog, and the policy’s latest comparison is in the Policy Lab.</p>`
    },
    hardcodePack: {
      title: "Hardcode pack — configuration snapshot",
      body: `<p>The Hardcode pack displays a text snapshot of OMEGA’s current policy values, applied core settings, test results and engine metadata. It is intended for review and controlled source-code updates when you decide that a learned setting should be frozen into defaults.</p><ul><li>Expand the panel to inspect the generated text.</li><li>Use <strong>Copy</strong> to copy the current pack to the clipboard where browser permissions allow.</li><li>Copying the pack does not edit the application source, apply a setting, or change a prediction by itself.</li></ul><div class="ihom-info-note">Review the evidence and keep a backup before making any hard-coded change. Do not promote a setting just because it appears in this snapshot.</div>`
    },
    learnerReport: {
      title: "Learner change report",
      body: `<p>A full, human-readable account of everything the learner changed automatically and why: the currently live policy, every per-league learned setting, the complete change history with the reason recorded for each automatic change, engine-settings timeline, applied scoped settings and open watchdog findings.</p><ul><li>Expand the panel to read it; use <strong>Copy report</strong> to paste it to a model to hardcode the changes into the real engine code (e.g. change the blend to a learned split for a league).</li><li>Section 7 tells the model exactly where each value lives in the code.</li></ul><div class="ihom-info-note">Reading or copying this report never changes the engine by itself.</div>`
    }
  };
  let lastInfoTrigger = null;
  function showInfo(key) {
    const overlay = document.getElementById("ihomInfoOverlay");
    const title = document.getElementById("ihomInfoTitle");
    const body = document.getElementById("ihomInfoBody");
    const d = INFO[key] || INFO.overview;
    if (!overlay || !title || !body) return;
    lastInfoTrigger = document.activeElement;
    title.textContent = d.title;
    body.innerHTML = d.body;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    const close = overlay.querySelector(".ihom-info-close");
    if (close) close.focus();
  }
  function closeInfo() {
    const overlay = document.getElementById("ihomInfoOverlay");
    if (!overlay) return;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    if (lastInfoTrigger && lastInfoTrigger.isConnected && typeof lastInfoTrigger.focus === "function") {
      try { lastInfoTrigger.focus(); } catch (_e) {}
    }
  }
  if (!window.__ihOmegaInfoKeysInstalled) {
    window.__ihOmegaInfoKeysInstalled = true;
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        const overlay = document.getElementById("ihomInfoOverlay");
        if (overlay && overlay.classList.contains("open")) closeInfo();
      }
    });
  }
   
  let _rejCache = { sig: "", out: null };
