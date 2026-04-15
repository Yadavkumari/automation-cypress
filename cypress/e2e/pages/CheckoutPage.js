class CheckoutPage {
    selectors = {
        checkoutNav: {
            label: 'Checkout Nav Link',
            selectors: [
                '[data-cy="BREAK-nav-checkout"]', // Intentionally broken primary locator
                'a[href="/app/checkout"]',
                'nav a:contains("Checkout")',
                'a:contains("Checkout")',
            ],
        },
        placeOrderBtn: {
            label: 'Place Order Button',
            selectors: [
                '[data-cy="BREAK-place-order"]', // Intentionally broken primary locator
                'button.rw-btn-primary:contains("Place order")',
                'button:contains("Place order")',
                'button:contains("Confirm")',
                'button:contains("Submit order")',
            ],
        }
    };

    heal(key) {
        return cy.getWithFallback(this.selectors[key].selectors, { label: this.selectors[key].label });
    }

    getCheckoutNav() {
         return this.heal('checkoutNav');
    }

    getPlaceOrderBtn() {
         return this.heal('placeOrderBtn');
    }

    goToCheckout() {
        this.getCheckoutNav().should('be.visible').click();
    }
}

export const checkoutPage = new CheckoutPage();
