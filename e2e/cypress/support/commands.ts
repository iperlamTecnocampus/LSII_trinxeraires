export interface E2eUser {
  username: string;
  email?: string;
  displayName?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      loginAs(user?: E2eUser): Chainable<void>;
      logoutSession(): Chainable<void>;
    }
  }
}

Cypress.Commands.add('loginAs', (user: E2eUser = { username: 'e2e_user' }) => {
  const payload = {
    username: user.username,
    email: user.email ?? `${user.username}@protube.test`,
    displayName: user.displayName ?? user.username,
  };

  cy.request({
    method: 'POST',
    url: '/api/e2e/login',
    body: payload,
  }).then((response) => {
    expect(response.status).to.eq(200);
    expect(response.body.userName).to.eq(payload.username);
  });
});

Cypress.Commands.add('logoutSession', () => {
  cy.request('/api/auth/csrf').then((csrfRes) => {
    const { token, headerName } = csrfRes.body as {
      token: string;
      headerName: string;
    };
    cy.request({
      method: 'POST',
      url: '/api/auth/logout',
      headers: {
        [headerName || 'X-CSRF-TOKEN']: token,
      },
      failOnStatusCode: false,
    });
  });
});

export {};
