describe('Get Locators', () => {
    it('saves input locators to a file', () => {
        cy.visit('https://retail-website-two.vercel.app/login');
        // Wait for inputs to render
        cy.get('input').should('have.length.gt', 0);
        cy.get('input, button').then($els => {
            const htmls = [];
            $els.each((index, el) => htmls.push(el.outerHTML));
            cy.writeFile('locators.json', htmls);
        });
    });
});
