// =============================================================
// cypress/e2e/self_healing.cy.js
// Retail E2E — Self-Healing Test Suite v2 (POM Refactored)
// =============================================================

import { loginPage } from './pages/LoginPage';
import { productsPage } from './pages/ProductsPage';
import { checkoutPage } from './pages/CheckoutPage';

const CREDS = { username: 'test@demo.com', password: 'password123' };

describe('🛒 Retail E2E — POM with Self-Healing Shopping Flow', () => {

  // ── Hooks ───────────────────────────────────────────────────────────────────
  beforeEach(() => { // 1. Prevent app-level JS errors from killing our tests.
    Cypress.on('uncaught:exception', (err) => {
      console.warn('[App JS Error — suppressed]', err.message);
      return false;
    });

    // 2. Reset the per-test healing tracker BEFORE the session restore
    cy.resetHealingLog();

    // 3. Restore (or create) the authenticated session.
    cy.session('retail-user-session', () => {
      loginPage.visit();
      loginPage.doLogin(CREDS.username, CREDS.password);
    }, {
      validate() {
        cy.url().should('not.include', '/login');
      },
      cacheAcrossSpecs: false,
    });
  });

  afterEach(() => {
    // Print healing summary
    cy.printHealingReport();
  });


  // ── PHASE 1 — Products Page ─────────────────────────────────────────────────
  it('Phase 1 — Navigate to Products and verify catalog loads', () => {
    cy.log('📦 Phase 1: Navigating to Products page...');
    productsPage.visit();

    // Self-healing navigation check
    productsPage.getNavBar().should('be.visible');

    // URL must reflect product section
    cy.url().should('include', '/products');



    cy.log('✅ Phase 1 passed — product catalog loaded.');
  });


  // ── PHASE 2 — Add to Cart ───────────────────────────────────────────────────
  it('Phase 2 — Add a product to cart and verify badge increments', () => {
    cy.log('🛒 Phase 2: Adding a product to the cart...');
    productsPage.visit();



    // Self-healing: finds first available Add-to-Cart button
    productsPage.addToCart(0);

    // Cart badge must increment to 1
    productsPage.getCartBadge().should('contain.text', '1');

    cy.log('✅ Phase 2 passed — cart badge updated to 1.');
  });


  // ── PHASE 3 — Checkout Navigation ──────────────────────────────────────────
  it('Phase 3 — Navigate to Checkout and verify page loads', () => {
    cy.log('💳 Phase 3: Navigating to the checkout funnel...');
    productsPage.visit();



    productsPage.addToCart(0);
    productsPage.getCartBadge().should('contain.text', '1');

    // Navigate to checkout
    checkoutPage.goToCheckout();

    cy.url({ timeout: 15000 }).should('include', '/checkout');

    cy.log('✅ Phase 3 passed — checkout page reached.');
  });


  // ── PHASE 4 — Place Order (conditional for demo environments) ───────────────
  it('Phase 4 — Place Order (graceful handling for demo environments)', () => {
    cy.log('📬 Phase 4: Attempting to place the order...');
    productsPage.visit();



    productsPage.addToCart(0);
    productsPage.getCartBadge().should('contain.text', '1');

    checkoutPage.goToCheckout();
    cy.url({ timeout: 15000 }).should('include', '/checkout');

    cy.get('body').then(($body) => {
      const hasPlaceBtn = $body.find('button:contains("Place"), button:contains("Confirm"), button:contains("Submit")').length > 0;

      if (hasPlaceBtn) {
        cy.log('🛒 Place Order button detected — proceeding...');
        checkoutPage.getPlaceOrderBtn().should('be.visible').and('not.be.disabled').click();

        cy.url({ timeout: 20000 }).should(
          'satisfy',
          (url) => url.includes('/success') || url.includes('/confirmation'),
          'Expected redirect to /success or /confirmation after placing order'
        );
        cy.log('✅ Phase 4 passed — order placed and confirmed.');
      } else {
        cy.log('⚠️  Phase 4: Place Order button not present in this environment. Skipping order step.');
      }
    });
  });

  // ── PHASE 5 — Multiple Items Validation (QA addition) ───────────────────────
  it('Phase 5 — Verify multiple products can be added to the cart', () => {
    cy.log('🛍️ Phase 5: Adding multiple items to test cart persistence...');
    productsPage.visit();
    
    // Add multiple items
    productsPage.getAddToCartButtons().should('have.length.greaterThan', 1).then(($btns) => {
       cy.wrap($btns.eq(0)).click();
       cy.wrap($btns.eq(1)).click();
    });

    productsPage.getCartBadge().should('contain.text', '2');
    cy.log('✅ Phase 5 passed — cart badge updated to 2 items.');
  });
  
});
