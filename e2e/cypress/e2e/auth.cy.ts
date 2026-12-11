describe('Authentication and route guards', () => {
  const protectedRoutes = ['/upload', '/studio', '/profile', '/liked'];

  beforeEach(() => {
    cy.clearCookies();
  });

  it('redirects unauthenticated visitors from protected routes to /login', () => {
    protectedRoutes.forEach((route) => {
      cy.visit(route);
      cy.location('pathname').should('eq', '/login');
    });
  });

  it('allows guest access from /login and exposes the Google OAuth2 entry point', () => {
    cy.visit('/login');

    cy.get('[data-testid="google-login-button"]')
      .should('be.visible')
      .and('have.attr', 'href', '/oauth2/authorization/google');

    cy.get('[data-testid="guest-access-button"]').click();
    cy.location('pathname').should('eq', '/');
    cy.get('[data-testid="header-sign-in"]').should('be.visible');
  });

  it('grants access to protected routes after login and blocks them again after logout', () => {
    cy.loginAs({
      username: 'e2e_auth_user',
      displayName: 'E2E Auth Tester',
    });

    cy.visit('/');
    cy.get('[data-testid="user-menu-trigger"]').should('be.visible');
    cy.get('[data-testid="header-sign-in"]').should('not.exist');

    protectedRoutes.forEach((route) => {
      cy.visit(route);
      cy.location('pathname').should('eq', route);
    });

    cy.reload();
    cy.location('pathname').should('eq', '/liked');
    cy.get('[data-testid="user-menu-trigger"]').should('be.visible');

    cy.visit('/');
    cy.intercept('POST', '/api/auth/logout').as('logout');
    cy.get('[data-testid="user-menu-trigger"]').click();
    cy.get('[data-testid="user-menu-logout"]').click();
    cy.wait('@logout').its('response.statusCode').should('eq', 204);

    cy.location('pathname').should('eq', '/');
    cy.get('[data-testid="header-sign-in"]').should('be.visible');

    cy.visit('/upload');
    cy.location('pathname').should('eq', '/login');
  });
});
