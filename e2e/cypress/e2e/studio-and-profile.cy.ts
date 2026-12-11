describe('Studio metadata editing, analytics, and user profile', () => {
  const fileApiUrl = Cypress.env('fileApiUrl') as string;

  it('edits uploaded video metadata, views analytics, and updates user profile persistently', () => {
    const initialTitle = `E2E Studio Video ${Date.now()}`;
    const updatedTitle = `E2E Edited Video ${Date.now()}`;
    const updatedDescription = 'Updated description saved through Video Studio.';
    const updatedDisplayName = `Creator ${Date.now()}`;
    const updatedBio = 'Automated E2E profile bio saved to PostgreSQL.';

    cy.loginAs({
      username: 'e2e_creator',
      displayName: 'E2E Creator',
    });

    // Upload a video owned by e2e_creator
    cy.intercept('POST', `${fileApiUrl}/videos`).as('uploadVideoFile');
    cy.intercept('POST', `${fileApiUrl}/images`).as('uploadThumbnailFile');
    cy.intercept('POST', '/api/videos/').as('createVideo');

    cy.visit('/upload');
    cy.get('#video-file').selectFile('cypress/fixtures/sample-video.mp4', { force: true });
    cy.wait('@uploadVideoFile').its('response.statusCode').should('eq', 201);

    cy.get('[data-testid="thumbnail-file-input"]').selectFile('cypress/fixtures/sample-thumbnail.png', {
      force: true,
    });
    cy.wait('@uploadThumbnailFile').its('response.statusCode').should('eq', 201);

    cy.get('#video-title').type(initialTitle);
    cy.get('#video-description').type('Initial studio description');
    cy.get('[data-testid="upload-submit-button"]').should('not.be.disabled').click();

    cy.wait('@createVideo').then((interception) => {
      const created = interception.response?.body as { videoId: string };
      expect(created.videoId).to.be.a('string').and.not.be.empty;

      // Edit video metadata (US-07)
      cy.intercept('PUT', `/api/videos/${created.videoId}`).as('editVideo');
      cy.visit(`/studio/videos/${created.videoId}/edit`);
      cy.get('#video-title').should('have.value', initialTitle).clear().type(updatedTitle);
      cy.get('#video-description').clear().type(updatedDescription);
      cy.get('[data-testid="edit-video-save"]').click();
      cy.wait('@editVideo').its('response.statusCode').should('eq', 200);

      cy.location('pathname').should('eq', '/studio');
      cy.contains(updatedTitle).should('be.visible');

      // Verify updated metadata appears on watch page after reload
      cy.visit(`/watch/${created.videoId}`);
      cy.reload();
      cy.contains('h1', updatedTitle).should('be.visible');
      cy.contains(updatedDescription).should('be.visible');

      // Verify video statistics page loads for owner (US-11)
      cy.visit(`/studio/videos/${created.videoId}/stats`);
      cy.contains(updatedTitle).should('be.visible');
    });

    // Edit user profile and verify persistence (US-03)
    cy.intercept('PUT', '/api/users/me').as('updateProfile');
    cy.visit('/profile');
    cy.get('[data-testid="edit-profile-button"]').click();
    cy.get('#name').clear().type(updatedDisplayName);
    cy.get('#description').clear().type(updatedBio);
    cy.get('[data-testid="save-profile-button"]').click();
    cy.wait('@updateProfile').its('response.statusCode').should('eq', 200);

    cy.reload();
    cy.contains('h1', updatedDisplayName).should('be.visible');
    cy.contains(updatedBio).should('be.visible');

    // Public profile view hides edit controls for guests (US-03 AC3)
    cy.logoutSession();
    cy.visit('/profile/e2e_creator');
    cy.contains('h1', updatedDisplayName).should('be.visible');
    cy.contains(updatedBio).should('be.visible');
    cy.get('[data-testid="edit-profile-button"]').should('not.exist');
  });
});
