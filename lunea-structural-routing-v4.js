'use strict';

/* Loader shim: luminous silver-lavender UI theme + screenshot-refined mobile layout + final opal polish + top spacing polish + shared dynamic Gemini model picker + full reading-flow redesign + one-draw-per-day DAILY ORBIT lock + safe slower tarot flip / Moon Dial timing redesign + celestial-object home portal + final home/timing polish + category artwork thumbnails + mobile reading action/timing-card usability + opal moonlight reading polish + reading readability/A-B symmetry repair + unified Timing Moon Dial visuals + persistent A/B Timing inline results + static PNG Home Screen icon + sequential whole-reading reveal + Structural V4 + Manual Spread + reusable library + last-reading recovery + reading journal/verification + archive advanced search/date filters + question casebook/web patterns/ranker + local user-correction learning + optional private cloud learning sync + AI question preflight/preview + extended Transit range + resumable long Transit runner + Astro calculation queue + iOS sheet scroll fix + all-category manual entry + Horary multi-target guard + A/B Timing Oracle + final Timing prompt repair + optional Thai Taksa tarot bridge V32.1 + Thai Taksa period calendar V33 + final evidence/Saju prompt priority + manual spreads up to 20 cards + single Horary Balance V3.1 bridge V19.5 + category tarot card-back restore V19 + universal category AI spread studio / opal light V20 + INTIMACY 18+ tarot layer / AI bridge V34 + original 9-card intimacy restore / cabinet polish V35.1 + INTIMACY mobile readability / icon repair V36 + post-draw learning success gate + six-axis DAILY ORBIT / weekday trading V21 + cinematic celestial Daily home V22 + persistent Transit/Return auto-resume V23 + standalone Thai Maha Taksa home V24 + generated Thai celestial artwork V25 + small-tile Thai artwork polish V26 + mobile long-question / journal visual repair V27 + subtle sector color identity V28 + flicker-free boot reveal V29 + fixed-spread depth V30.3 + final GENERAL priority order V30.5 + stale Timing Oracle reading-boundary reset V31.3 + stable reading action order V33. */
(() => {
  const W = window;
  const loadSequential = (sources) => sources.reduce((p, src) => p.then(() => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Failed to load ' + src));
    document.head.appendChild(script);
  })), Promise.resolve());

  const featureGroups = Object.freeze({
    message: [
      './lunea-message-oracle-v1.js?v=103',
      './lunea-message-oracle-ui-v1.js?v=20260915-golden-2'
    ]
  });
  const featureGroupPromises = new Map();
  const previousFeatureLoader = typeof W.LUNEA_LOAD_FEATURE_GROUP === 'function' ? W.LUNEA_LOAD_FEATURE_GROUP : null;
  W.LUNEA_LOAD_FEATURE_GROUP = function loadFeatureGroup(name) {
    if (!Object.hasOwn(featureGroups, name)) {
      return previousFeatureLoader ? previousFeatureLoader(name) : Promise.resolve(false);
    }
    if (featureGroupPromises.has(name)) return featureGroupPromises.get(name);
    const promise = loadSequential(featureGroups[name]).then(() => true).catch(err => {
      featureGroupPromises.delete(name);
      console.error('[LUNEA feature group]', name, err);
      return false;
    });
    featureGroupPromises.set(name, promise);
    return promise;
  };
  W.LUNEA_FEATURE_GROUPS = Object.freeze([...new Set([...(W.LUNEA_FEATURE_GROUPS || []), ...Object.keys(featureGroups)])]);

  if (document.readyState === 'loading') {
    document.write('<script src="./lunea-luminous-theme-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-luminous-layout-v2.js?v=202"><\/script>');
    document.write('<script src="./lunea-luminous-polish-v3.js?v=301"><\/script>');
    document.write('<script src="./lunea-top-spacing-v4.js?v=401"><\/script>');
    document.write('<script src="./lunea-gemini-model-picker-v1.js?v=103"><\/script>');
    document.write('<script src="./lunea-structural-routing-v4-base.js?v=412"><\/script>');
    document.write('<script src="./lunea-manual-structure-v1.js?v=105"><\/script>');
    document.write('<script src="./lunea-manual-everywhere-v1.js?v=103"><\/script>');
    document.write('<script src="./lunea-manual-library-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-reading-draft-v1.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-reading-attachments-v1.js?v=20260915-golden-1"><\/script>');
    document.write('<script src="./lunea-message-oracle-support-v1.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-journal-performance-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-reading-journal-v2.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-archive-search-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-flip-all-fix-v1.js?v=102"><\/script>');
    document.write('<script src="./lunea-question-casebook-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-question-casebook-web-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-question-casebook-ranker-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-user-spread-learning-v1.js?v=109"><\/script>');
    document.write('<script src="./lunea-learning-cloud-sync-v1.js?v=104"><\/script>');
    document.write('<script src="./lunea-ai-spread-preflight-v2.js?v=110"><\/script>');
    document.write('<script src="./lunea-reading-flow-v5.js?v=502"><\/script>');
    document.write('<script src="./lunea-transit-range-v1.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-transit-long-run-v1.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-astro-job-queue-v1.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-sheet-scroll-fix-v1.js?v=106"><\/script>');
    document.write('<script src="./lunea-horary-ab-v1.js?v=a1b210261026"><\/script>');
    document.write('<script src="./lunea-timing-ab-v1.js?v=102"><\/script>');
    document.write('<script src="./lunea-timing-prompt-repair-v1.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-timing-result-copy-v35.js?v=3501"><\/script>');
    document.write('<script src="./lunea-thai-tarot-bridge-v32.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-thai-range-v33.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-final-prompt-priority-v1.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-daily-lock-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-card-motion-timing-v7.js?v=701"><\/script>');
    document.write('<script src="./lunea-home-portal-v8.js?v=801"><\/script>');
    document.write('<script src="./lunea-home-timing-polish-v9.js?v=901"><\/script>');
    document.write('<script src="./lunea-category-art-v10.js?v=1001"><\/script>');
    document.write('<script src="./lunea-mobile-reading-controls-v12.js?v=1201"><\/script>');
    document.write('<script src="./lunea-opal-light-polish-v13.js?v=1301"><\/script>');
    document.write('<script src="./lunea-reading-polish-v14.js?v=20261026-ab24-preflight3"><\/script>');
    document.write('<script src="./lunea-timing-moondial-sync-v15.js?v=1502"><\/script>');
    document.write('<script src="./lunea-timing-ab-inline-v16.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-manual-limit20-v17.js?v=1705"><\/script>');
    document.write('<script src="./lunea-horary-balance-v19-5.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-cardback-restore-v19.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-universal-ai-opal-v20.js?v=20261221intent"><\/script>');
    document.write('<script src="./lunea-intimacy-v34.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-intimacy-ai-bridge-v34.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-intimacy-legacy-v35.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-intimacy-readability-v36.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-learning-success-gate-v1.js?v=101"><\/script>');
    document.write('<script src="./lunea-daily-orbit6-v21.js?v=2102"><\/script>');
    document.write('<script src="./lunea-daily-celestial-v22.js?v=2201"><\/script>');
    document.write('<script src="./lunea-astro-resume-v23.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-thai-standalone-v24.js?v=2402"><\/script>');
    document.write('<script src="./lunea-thai-art-v25.js?v=2501"><\/script>');
    document.write('<script src="./lunea-thai-art-polish-v26.js?v=2603"><\/script>');
    document.write('<script src="./lunea-mobile-journal-polish-v27.js?v=2701"><\/script>');
    document.write('<script src="./lunea-sector-color-system-v28.js?v=2801"><\/script>');
    document.write('<script src="./lunea-fixed-spread-depth-v30.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-general-order-v30-5.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-reading-boundary-reset-v31.js?v=3103"><\/script>');
    document.write('<script src="./lunea-reading-action-order-v33.js?v=1ebe06f3160d"><\/script>');
    document.write('<script src="./lunea-boot-reveal-v29.js?v=1ebe06f3160d"><\/script>');
    return;
  }

  loadSequential([
    './lunea-luminous-theme-v1.js?v=101',
    './lunea-luminous-layout-v2.js?v=202',
    './lunea-luminous-polish-v3.js?v=301',
    './lunea-top-spacing-v4.js?v=401',
    './lunea-gemini-model-picker-v1.js?v=103',
    './lunea-structural-routing-v4-base.js?v=412',
    './lunea-manual-structure-v1.js?v=105',
    './lunea-manual-everywhere-v1.js?v=103',
    './lunea-manual-library-v1.js?v=101',
    './lunea-reading-draft-v1.js?v=1ebe06f3160d',
    './lunea-reading-attachments-v1.js?v=20260915-golden-1',
    './lunea-message-oracle-support-v1.js?v=1ebe06f3160d',
    './lunea-journal-performance-v1.js?v=101',
    './lunea-reading-journal-v2.js?v=1ebe06f3160d',
    './lunea-archive-search-v1.js?v=101',
    './lunea-flip-all-fix-v1.js?v=102',
    './lunea-question-casebook-v1.js?v=101',
    './lunea-question-casebook-web-v1.js?v=101',
    './lunea-question-casebook-ranker-v1.js?v=101',
    './lunea-user-spread-learning-v1.js?v=109',
    './lunea-learning-cloud-sync-v1.js?v=104',
    './lunea-ai-spread-preflight-v2.js?v=110',
    './lunea-reading-flow-v5.js?v=502',
    './lunea-transit-range-v1.js?v=1ebe06f3160d',
    './lunea-transit-long-run-v1.js?v=1ebe06f3160d',
    './lunea-astro-job-queue-v1.js?v=1ebe06f3160d',
    './lunea-sheet-scroll-fix-v1.js?v=106',
    './lunea-horary-ab-v1.js?v=a1b210261026',
    './lunea-timing-ab-v1.js?v=102',
    './lunea-timing-prompt-repair-v1.js?v=1ebe06f3160d',
    './lunea-timing-result-copy-v35.js?v=3501',
    './lunea-thai-tarot-bridge-v32.js?v=1ebe06f3160d',
    './lunea-thai-range-v33.js?v=1ebe06f3160d',
    './lunea-final-prompt-priority-v1.js?v=1ebe06f3160d',
    './lunea-daily-lock-v1.js?v=101',
    './lunea-card-motion-timing-v7.js?v=701',
    './lunea-home-portal-v8.js?v=801',
    './lunea-home-timing-polish-v9.js?v=901',
    './lunea-category-art-v10.js?v=1001',
    './lunea-mobile-reading-controls-v12.js?v=1201',
    './lunea-opal-light-polish-v13.js?v=1301',
    './lunea-reading-polish-v14.js?v=20261026-ab24-preflight3',
    './lunea-timing-moondial-sync-v15.js?v=1502',
    './lunea-timing-ab-inline-v16.js?v=1ebe06f3160d',
    './lunea-manual-limit20-v17.js?v=1705',
    './lunea-horary-balance-v19-5.js?v=1ebe06f3160d',
    './lunea-cardback-restore-v19.js?v=1ebe06f3160d',
    './lunea-universal-ai-opal-v20.js?v=20261221intent',
    './lunea-intimacy-v34.js?v=1ebe06f3160d',
    './lunea-intimacy-ai-bridge-v34.js?v=1ebe06f3160d',
    './lunea-intimacy-legacy-v35.js?v=1ebe06f3160d',
    './lunea-intimacy-readability-v36.js?v=1ebe06f3160d',
    './lunea-learning-success-gate-v1.js?v=101',
    './lunea-daily-orbit6-v21.js?v=2102',
    './lunea-daily-celestial-v22.js?v=2201',
    './lunea-astro-resume-v23.js?v=1ebe06f3160d',
    './lunea-thai-standalone-v24.js?v=2402',
    './lunea-thai-art-v25.js?v=2501',
    './lunea-thai-art-polish-v26.js?v=2603',
    './lunea-mobile-journal-polish-v27.js?v=2701',
    './lunea-sector-color-system-v28.js?v=2801',
    './lunea-fixed-spread-depth-v30.js?v=1ebe06f3160d',
    './lunea-general-order-v30-5.js?v=1ebe06f3160d',
    './lunea-reading-boundary-reset-v31.js?v=3103',
    './lunea-reading-action-order-v33.js?v=1ebe06f3160d',
    './lunea-boot-reveal-v29.js?v=1ebe06f3160d'
  ]).catch(err => console.error('[LUNEA Structural V4 loader]', err));
})();