describe('Video comments, replies, and likes', () => {
  const seededTitle = 'Seeded Alpine Documentary';

  function visitSeededVideo() {
    cy.visit('/');
    cy.contains('[data-testid="video-card"]', seededTitle).should('be.visible').click();
    cy.location('pathname').should('match', /^\/watch\/.+/);
  }

  it('prompts unauthenticated visitors to sign in while displaying existing comments', () => {
    cy.clearCookies();
    visitSeededVideo();

    cy.get('[data-testid="comment-signin-prompt"]').should('be.visible');
    cy.get('[data-testid="comment-textarea"]').should('not.exist');
    cy.contains('[data-testid="comment-item"]', 'Stunning mountain scenery!').should('be.visible');
  });

  it('allows an authenticated user to post a comment, like it, reply, and persist across reloads', () => {
    const commentText = `E2E persisted comment ${Date.now()}`;
    const replyText = `E2E persisted reply ${Date.now()}`;

    cy.loginAs({
      username: 'e2e_commenter',
      displayName: 'E2E Commenter',
    });

    visitSeededVideo();

    cy.intercept('POST', '/api/videos/*/comments').as('postComment');
    cy.get('[data-testid="comment-textarea"]').type(commentText);
    cy.get('[data-testid="comment-submit-button"]').should('not.be.disabled').click();
    cy.wait('@postComment').its('response.statusCode').should('eq', 200);

    cy.contains('[data-testid="comment-item"]', commentText).should('be.visible');

    // Reload to verify comment persistence in PostgreSQL
    cy.reload();
    cy.contains('[data-testid="comment-item"]', commentText).should('be.visible');

    // Like the comment and verify state persists after reload
    cy.intercept('POST', '/api/comments/*/likes').as('likeComment');
    cy.contains('[data-testid="comment-item"]', commentText)
      .find('[data-testid="comment-like-button"]')
      .click();
    cy.wait('@likeComment').its('response.statusCode').should('eq', 200);

    cy.reload();
    cy.contains('[data-testid="comment-item"]', commentText)
      .find('[data-testid="comment-like-button"]')
      .should('have.attr', 'aria-pressed', 'true')
      .and('contain.text', '1');

    // Post a nested reply and verify persistence after reload
    cy.intercept('POST', '/api/comments/*/replies').as('postReply');
    cy.contains('[data-testid="comment-item"]', commentText)
      .find('[data-testid="comment-reply-toggle"]')
      .click();
    cy.get('[data-testid="reply-textarea"]').type(replyText);
    cy.get('[data-testid="reply-submit-button"]').click();
    cy.wait('@postReply').its('response.statusCode').should('eq', 200);

    cy.reload();
    cy.contains('[data-testid="comment-item"]', commentText)
      .find('[data-testid="toggle-replies-button"]')
      .click();
    cy.contains('[data-testid="comment-reply-item"]', replyText).should('be.visible');
  });
});
