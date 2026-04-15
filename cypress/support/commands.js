// =============================================================
// commands.js — Custom Cypress Commands
// Self-Healing Engine v2 — Full Observability & Best Practices
// =============================================================
//
// WHAT THIS FILE PROVIDES:
//   1. cy.getWithFallback(selectors, options)
//      - Tries selectors one-by-one until one matches in the DOM.
//      - Logs EVERY step: miss, heal, or success — visible in both
//        the Cypress Command Log (UI) and the terminal/CI console.
//      - Clicking the arrow next to a log entry reveals full details.
//
//   2. cy.resetHealingLog()
//      - Call in beforeEach to reset the per-test healing tracker.
//
//   3. cy.printHealingReport()
//      - Call in afterEach to print a summary of what healed vs failed.
//
//   4. cy.login(username, password)
//      - Reusable login command with self-healing locators.
//      - Intercept is registered BEFORE the click (race-condition safe).
// =============================================================


// ── Per-Test Healing Tracker ──────────────────────────────────────────────────
// A module-level array that collects every healing event for the current test.
// Cleared by cy.resetHealingLog() and summarised by cy.printHealingReport().
let _healingLog = [];


/**
 * cy.resetHealingLog()
 * Call this in beforeEach() to start each test with a clean slate.
 */
Cypress.Commands.add('resetHealingLog', () => {
  _healingLog = [];
  cy.log('🔄 Healing log reset for this test.');
});


/**
 * cy.printHealingReport()
 * Call this in afterEach() to see a full summary of what happened.
 *
 * Visible in TWO places:
 *   1. Cypress Command Log  — click the ▶ arrow to expand each entry.
 *   2. Terminal / CI stdout — console.warn / console.error lines.
 */
Cypress.Commands.add('printHealingReport', () => {
  return cy.then(() => {
    if (_healingLog.length === 0) {
      Cypress.log({
        name   : '📋 HEAL REPORT',
        message: 'All elements located via PRIMARY selectors — no healing needed',
        consoleProps: () => ({ Status: '✅ Perfect — zero healing events' }),
      });
      return;
    }

    const healed = _healingLog.filter((e) => e.healed);
    const failed = _healingLog.filter((e) => !e.healed);

    // ── Cypress Command Log summary entry ──────────────────────────
    Cypress.log({
      name   : '📋 HEAL REPORT',
      message: `${healed.length} healed  |  ${failed.length} fully failed`,
      consoleProps: () => ({
        '🔧 Healed Elements': healed.length
          ? healed.map((e) =>
              `"${e.label}":  BROKE → "${e.failedSelectors.join(', ')}"  |  FIXED → "${e.winner}"`
            )
          : 'None',
        '❌ Failed Elements': failed.length
          ? failed.map((e) =>
              `"${e.label}":  ALL ${e.attempted.length} selector(s) failed → ${e.attempted.join(', ')}`
            )
          : 'None',
        'Total Events': _healingLog.length,
        'Recommendation': healed.length
          ? 'Update the PRIMARY selector(s) shown above to avoid future healing overhead.'
          : '',
      }),
    });

    // ── Terminal / CI output ───────────────────────────────────────
    healed.forEach((e) => {
      console.warn(
        `\n[SELF-HEAL 🔧 FIXED]  "${e.label}"\n` +
        `  Primary broke  : ${e.failedSelectors.join(' → ')}\n` +
        `  Healed with    : ${e.winner}  (fallback #${e.fallbackIndex})\n` +
        `  ℹ️  Consider updating your primary selector to: "${e.winner}"`
      );
    });

    failed.forEach((e) => {
      console.error(
        `\n[SELF-HEAL ❌ FAILED] "${e.label}"\n` +
        `  All ${e.attempted.length} selector(s) exhausted:\n` +
        e.attempted.map((s, i) => `    ${i + 1}. ${s}`).join('\n') +
        `\n  ➡️  Add a new fallback selector or investigate the DOM.`
      );
    });
  });
});


// ─────────────────────────────────────────────────────────────────────────────
/**
 * cy.getWithFallback(selectors, options)
 *
 * SELF-HEALING COMMAND — tries each selector in order until one is found.
 *
 * @param {string[]} selectors
 *   Ordered array of CSS selectors:  most specific  →  most generic
 *   Example: ['[data-cy="email"]', '#email', 'input[type="email"]']
 *
 * @param {object}  [options]
 *   @param {number} [options.timeout]  Milliseconds to wait for body (default: Cypress config)
 *   @param {string} [options.label]    Human-readable name shown in logs (e.g. "Email Field")
 *
 * LOGS PRODUCED (visible in Cypress Command Log — click ▶ to expand):
 *   ✅  LOCATED      — primary selector matched (happy path)
 *   ⚠️  MISS         — one selector not found; moving to next fallback
 *   🔧  SELF-HEALED  — primary failed but a fallback worked
 *   ❌  HEAL FAILED  — ALL selectors exhausted; test will throw an error
 */
Cypress.Commands.add('getWithFallback', (selectors, options = {}) => {

  // ── Input validation ─────────────────────────────────────────────
  if (!Array.isArray(selectors) || selectors.length === 0) {
    throw new Error(
      '[getWithFallback] The "selectors" argument must be a non-empty array of CSS strings.\n' +
      'Example: cy.getWithFallback(["[data-cy=\\"btn\\"]", "button.submit"])'
    );
  }

  const timeout = options.timeout || Cypress.config('defaultCommandTimeout') || 4000;
  const label   = options.label   || `Element[${selectors[0]}]`;

  // ── Per-element report object ────────────────────────────────────
  const report = {
    label,
    attempted      : [],   // all selectors tried so far
    failedSelectors: [],   // selectors that did NOT find the element
    healed         : false,
    winner         : null,
    fallbackIndex  : 0,
  };

  // ── Recursive resolver ───────────────────────────────────────────
  const findElement = (index) => {

    // ── Base case: all selectors exhausted ────────────────────────
    if (index >= selectors.length) {
      report.healed = false;
      _healingLog.push(report);

      // Rich log entry (expand in Cypress UI)
      Cypress.log({
        name   : '❌ HEAL FAILED',
        message: `"${label}" — all ${selectors.length} selector(s) exhausted`,
        consoleProps: () => ({
          'Element'          : label,
          'Selectors Tried'  : report.attempted,
          'Status'           : '❌ FAILED — no selector matched any DOM element',
          'Recommendation'   : 'Add a new fallback selector or inspect the page DOM.',
        }),
      });

      // Terminal visibility
      console.error(
        `\n[SELF-HEAL ❌ FAILED] "${label}" — all ${selectors.length} selector(s) failed:\n` +
        report.attempted.map((s, i) => `  ${i + 1}. ${s}`).join('\n')
      );

      throw new Error(
        `[Self-Healing FAILED] "${label}" not found after trying all ${selectors.length} selector(s):\n` +
        selectors.map((s, i) => `  ${i + 1}. ${s}`).join('\n')
      );
    }

    const selector = selectors[index];
    report.attempted.push(selector);

    return cy.get('body', { timeout, log: false }).then(($body) => {
      const $el = $body.find(selector);

      // ── Element found ──────────────────────────────────────────
      if ($el.length > 0) {
        report.winner       = selector;
        report.healed       = index > 0;
        report.fallbackIndex = index + 1;

        if (index === 0) {
          // ✅ Happy path — primary selector worked
          report.failedSelectors = [];
          _healingLog.push(report);

          Cypress.log({
            name   : '✅ LOCATED',
            message: `"${label}" → primary: "${selector}"`,
            consoleProps: () => ({
              'Element'       : label,
              'Selector Used' : selector,
              'Fallback Used' : 'No — primary selector matched on first attempt',
              'Status'        : '✅ SUCCESS',
            }),
          });

        } else {
          // 🔧 Self-healed — a fallback saved us
          report.failedSelectors = report.attempted.slice(0, -1);
          _healingLog.push(report);

          Cypress.log({
            name   : '🔧 SELF-HEALED',
            message: `"${label}" → fallback #${index + 1}: "${selector}"`,
            consoleProps: () => ({
              'Element'             : label,
              'Primary Selector'    : selectors[0],
              'Selectors That FAILED': report.failedSelectors,
              'Healed With (Winner)': selector,
              'Fallback Index'      : index + 1,
              'Status'              : '🔧 HEALED — primary failed; fallback succeeded',
              'Action Recommended'  : `Update your primary selector to: "${selector}"`,
            }),
          });

          // Warn in terminal/CI so it's visible in logs
          console.warn(
            `\n[SELF-HEAL 🔧] "${label}"\n` +
            `  Primary BROKE  : "${selectors[0]}"\n` +
            `  Failed also    : ${report.failedSelectors.slice(1).join(', ') || 'N/A'}\n` +
            `  Healed via #${index + 1}: "${selector}"\n` +
            `  ℹ️  Consider updating your primary selector.`
          );
        }

        // Return the elements (suppress low-level .wrap log noise)
        return cy.wrap($el, { log: false });
      }

      // ── Selector missed — try the next one ─────────────────────
      const nextSelector = selectors[index + 1];

      Cypress.log({
        name   : '⚠️ MISS',
        message: `"${label}" → #${index + 1} not found: "${selector}"`,
        consoleProps: () => ({
          'Element'        : label,
          'Selector Tried' : selector,
          'Attempt'        : `${index + 1} of ${selectors.length}`,
          'Next Action'    : nextSelector
            ? `Trying fallback #${index + 2}: "${nextSelector}"`
            : '⚠️ This was the LAST selector — will FAIL',
        }),
      });

      return findElement(index + 1);
    });
  };

  return findElement(0);
});


// ─────────────────────────────────────────────────────────────────────────────
/**
 * cy.login(username, password)
 *
 * Reusable, self-healing authentication command.
 * The API intercept is registered BEFORE the button click to prevent
 * a race condition where the response arrives before cy.wait() is set up.
 *
 * @param {string} username  User email
 * @param {string} password  User password (masked in Cypress logs)
 */
Cypress.Commands.add('login', (username, password) => {

  const S = {
    email  : { selectors: ['[data-cy="BREAK-email"]',    '#email',    'input[name="email"]',    'input[type="email"]'],    label: 'Email Field'    },
    pass   : { selectors: ['[data-cy="BREAK-password"]', '#password', 'input[name="password"]', 'input[type="password"]'], label: 'Password Field' },
    submit : { selectors: ['[data-cy="BREAK-submit"]',   'button.rw-btn-primary', 'button:contains("Sign in")', 'button[type="submit"]'], label: 'Login Button'   },
  };

  cy.log('🔐 Starting authentication...');

  // ⚠️ Intercept MUST be registered before the click
  cy.intercept('POST', '**/api/auth/login').as('loginRequest');

  cy.getWithFallback(S.email.selectors,  { label: S.email.label })
    .should('be.visible').and('be.enabled')
    .clear().type(username);

  cy.getWithFallback(S.pass.selectors,   { label: S.pass.label })
    .should('be.visible').and('be.enabled')
    .clear().type(password, { log: false }); // never log passwords

  cy.getWithFallback(S.submit.selectors, { label: S.submit.label })
    .should('be.visible').and('not.be.disabled')
    .click();

  // Render.com free tier cold-starts: allow up to 60 s
  cy.wait('@loginRequest', { timeout: 60000 }).then((interception) => {
    const status = interception.response.statusCode;
    expect(status, `Login API should return 200, got ${status}`).to.eq(200);
    cy.log(`✅ Auth API responded ${status} — login accepted.`);
  });

  cy.url({ timeout: 30000 }).should('not.include', '/login');
  cy.log('✅ Login complete — redirected away from /login.');
});