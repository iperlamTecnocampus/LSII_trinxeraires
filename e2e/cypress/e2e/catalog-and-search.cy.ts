describe('Video catalog, categories, and search', () => {
  const seededTitle = 'Seeded Alpine Documentary';

  it('displays seeded videos on the home page and filters by category', () => {
    cy.visit('/');

    cy.get('[data-testid="video-card"]')
      .should('have.length.at.least', 1)
      .and('contain.text', seededTitle);

    cy.contains('a', 'Documentary').click();
    cy.location('pathname').should('eq', '/category/documentary');
    cy.get('[data-testid="video-card"]').should('contain.text', seededTitle);
  });

  it('returns matching videos for a search query and an empty state for non-matching queries', () => {
    cy.visit('/');

    cy.get('[data-testid="search-input"]').clear().type('Alpine');
    cy.get('[data-testid="search-submit"]').click();

    cy.location('pathname').should('eq', '/search');
    cy.location('search').should('include', 'query=Alpine');
    cy.get('[data-testid="video-card"]').should('contain.text', seededTitle);

    const noMatchQuery = 'zzz-no-such-video-99999';
    cy.get('[data-testid="search-input"]').clear().type(noMatchQuery);
    cy.get('[data-testid="search-submit"]').click();

    cy.location('search').should('include', `query=${noMatchQuery}`);
    cy.get('[data-testid="video-card"]').should('not.exist');
    cy.get('[role="alert"]').should('not.exist');
    cy.contains(noMatchQuery).should('be.visible');
  });

  it('handles an empty search submission without error', () => {
    cy.visit('/');

    cy.get('[data-testid="search-input"]').clear();
    cy.get('[data-testid="search-submit"]').click();

    cy.location('pathname').should('eq', '/search');
    cy.get('[role="alert"]').should('not.exist');
  });
});
