class ProductsPage {
    selectors = {
        productsNav: {
            label: 'Products Nav Link',
            selectors: [
                '[data-cy="BREAK-nav-products"]', // Intentionally broken primary locator
                'a[href="/app/products"]',
                'nav a:contains("Products")',
                'a:contains("Products")',
            ],
        },
        addToCartBtn: {
            label: 'Add to Cart Button',
            selectors: [
                '[data-cy="BREAK-add-to-cart"]:not([disabled])', // Intentionally broken primary locator
                'button.rw-btn-primary:not([disabled]):contains("Add to cart")',
                'button:not([disabled]):contains("Add to cart")',
                'button:not([disabled]):contains("Add")',
            ],
        },
        cartBadge: {
            label: 'Cart Badge / Status',
            selectors: [
                '[data-cy="BREAK-cart-count"]', // Intentionally broken primary locator
                '.rw-pill:contains("Cart")',
                'button:contains("Cart")',
                '[aria-label*="cart"]',
            ],
        }
    };

    heal(key) {
        return cy.getWithFallback(this.selectors[key].selectors, { label: this.selectors[key].label });
    }

    visit() {
        cy.visit('https://retail-website-two.vercel.app/app/products');
        // Critical: getWithFallback doesn't inherently retry across DOM state changes.
        // Waiting for core elements ensures the page is hydrated before we search.
        cy.get('nav', { timeout: 15000 }).should('be.visible');
        cy.get('.rw-card', { timeout: 15000 }).should('have.length.greaterThan', 0);
    }

    getNavBar() {
        return this.heal('productsNav');
    }

    getAddToCartButtons() {
        return this.heal('addToCartBtn');
    }

    getCartBadge() {
        return this.heal('cartBadge');
    }
    
    addToCart(index = 0) {
        this.getAddToCartButtons().eq(index).should('be.visible').and('not.be.disabled').click();
    }
}

export const productsPage = new ProductsPage();
