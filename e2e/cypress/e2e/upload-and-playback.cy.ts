describe('Video upload and playback', () => {
  const fileApiUrl = Cypress.env('fileApiUrl') as string;

  it('uploads a video end-to-end, lists it in studio and home, and streams HLS playback', () => {
    const uniqueTitle = `E2E Uploaded Video ${Date.now()}`;
    const uniqueDescription = 'End-to-end test description stored in PostgreSQL and streamed via HLS.';

    cy.loginAs({
      username: 'e2e_uploader',
      displayName: 'E2E Uploader',
    });

    cy.intercept('POST', `${fileApiUrl}/videos`).as('uploadVideoFile');
    cy.intercept('POST', `${fileApiUrl}/images`).as('uploadThumbnailFile');
    cy.intercept('POST', '/api/videos/').as('createVideo');

    cy.visit('/upload');

    cy.get('#video-file').selectFile('cypress/fixtures/sample-video.mp4', { force: true });
    cy.wait('@uploadVideoFile').then((interception) => {
      expect(interception.response?.statusCode).to.eq(201);
      expect(interception.response?.body).to.have.property('fid');
    });

    cy.get('[data-testid="thumbnail-file-input"]').selectFile('cypress/fixtures/sample-thumbnail.png', {
      force: true,
    });
    cy.wait('@uploadThumbnailFile').then((interception) => {
      expect(interception.response?.statusCode).to.eq(201);
      expect(interception.response?.body).to.have.property('fid');
    });

    cy.get('#video-title').type(uniqueTitle);
    cy.get('#video-description').type(uniqueDescription);

    cy.get('[data-testid="upload-submit-button"]').should('not.be.disabled').click();

    cy.wait('@createVideo').then((interception) => {
      expect(interception.response?.statusCode).to.eq(200);
      const created = interception.response?.body as { videoId: string; videoFid: string };
      expect(created.videoId).to.be.a('string').and.not.be.empty;
      expect(created.videoFid).to.be.a('string').and.not.be.empty;

      // Upload navigates to /studio and shows the new video
      cy.location('pathname').should('eq', '/studio');
      cy.contains(uniqueTitle).should('be.visible');

      // Verify the HLS playlist was packaged and is served by fileapi
      cy.request(`${fileApiUrl}/stream/${created.videoFid}`).then((playlistRes) => {
        expect(playlistRes.status).to.eq(200);
        expect(playlistRes.body).to.include('#EXTM3U');
      });

      // Verify video appears on the home catalog and opens in /watch/:videoId
      cy.visit('/');
      cy.contains('[data-testid="video-card"]', uniqueTitle).should('be.visible').click();

      cy.location('pathname').should('eq', `/watch/${created.videoId}`);
      cy.contains('h1', uniqueTitle).should('be.visible');
      cy.contains(uniqueDescription).should('be.visible');

      cy.get('video')
        .should('exist')
        .and(($video) => {
          const el = $video[0] as HTMLVideoElement;
          expect(el.error).to.be.null;
        });
    });
  });

  it('shows an error/not-found state instead of a player for a non-existent video ID', () => {
    cy.visit('/watch/00000000-0000-0000-0000-000000000000');

    cy.get('video').should('not.exist');
    cy.get('body').should('not.be.empty');
  });
});
