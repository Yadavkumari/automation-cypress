// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************
//
//
// -- This is a parent command --
// Cypress.Commands.add('login', (email, password) => { ... })
//
//
// -- This is a child command --
// Cypress.Commands.add('drag', { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add('dismiss', { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite('visit', (originalFn, url, options) => { ... })

Cypress.Commands.add('getWithFallback', (selectors) => {
  const findElement = (index) => {
    if (index >= selectors.length) {
      throw new Error(`Element not found with any of the provided selectors: ${selectors.join(', ')}`);
    }

    const selector = selectors[index];
    return cy.get('body').then(($body) => {
      if ($body.find(selector).length > 0) {
        // Element found, yield it for chaining
        return cy.wrap($body.find(selector)).should('be.visible');
      }
      
      // If not found, try the next selector
      return findElement(index + 1);
    });
  };

  return findElement(0);
});