describe('Explore Products', () => {
    it('Explores the products page', () => {
        cy.visit('https://retail-website-two.vercel.app/login');
        cy.get('input').should('have.length.gt', 0);
        cy.get('input[type="email"]').clear().type('test@demo.com');
        cy.get('input[type="password"]').clear().type('password123');
        cy.get('button.rw-btn-primary').click();

        cy.url().should('not.include', '/login');
        
        // Go to Products
        cy.get('a[href="/app/products"]').click();
        cy.wait(3000); 

        cy.get('button, a, .rw-card').then($els => {
            const elements = [];
            $els.each((index, el) => {
                if(el.outerHTML) elements.push(el.outerHTML);
            });
            cy.writeFile('products.json', elements);
        });
    });
});
