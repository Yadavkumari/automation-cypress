class LoginPage {
    visit() {
        cy.visit('https://retail-website-two.vercel.app/login');
    }

    doLogin(username, password) {
        // Wait for at least one input field to confirm the page has hydrated
        cy.get('input', { timeout: 15000 }).should('have.length.at.least', 1);
        
        // cy.login is defined in commands.js and uses self-healing locators internally
        cy.login(username, password);
    }
}

export const loginPage = new LoginPage();
