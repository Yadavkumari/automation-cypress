describe('Explore Dashboard', () => {
    it('Explores the site after login', () => {
        cy.visit('https://retail-website-two.vercel.app/login');
        cy.get('input').should('have.length.gt', 0);
        cy.get('input[type="email"]').clear().type('test@demo.com');
        cy.get('input[type="password"]').clear().type('password123');
        cy.get('button.rw-btn-primary').click();

        // Wait for page transition
        cy.url().should('not.include', '/login');
        
        // Wait for products or content
        cy.wait(4000); 

        // Grab all buttons, links, or specific parts of the DOM structure
        cy.get('a, button, [class*="product"], [class*="item"]').then($els => {
            const elements = [];
            $els.each((index, el) => {
                if(el.outerHTML) elements.push(el.outerHTML);
            });
            cy.writeFile('dashboard.json', elements);
        });
    });
});
