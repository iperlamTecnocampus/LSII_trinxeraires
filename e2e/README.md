# ProTube End-to-End Tests (Cypress)

Automated E2E suite fulfilling **NFR-02** against the full containerized ProTube stack (React SPA + Spring Boot + PostgreSQL + FastAPI `fileapi` + RustFS).

## How authentication works in E2E

Google OAuth2 cannot be automated reliably in headless CI browsers. When running with `compose.e2e.yaml`, the backend activates the Spring `e2e` profile alongside `prod` (`SPRING_PROFILES_ACTIVE=prod,e2e`), enabling a test-only endpoint (`POST /api/e2e/login`) that creates/fetches a user in PostgreSQL and populates a real `OAuth2AuthenticationToken` in the Spring `HttpSession` (`JSESSIONID`).

This endpoint is never registered when running with the default `dev` or `prod` profiles.

## Running locally

1. Install E2E dependencies:

```bash
cd e2e
npm install
```

2. Start a clean E2E environment from the repository root:

```bash
docker compose -f compose.yaml -f compose.e2e.yaml --env-file .env.e2e down -v --remove-orphans
docker compose -f compose.yaml -f compose.e2e.yaml --env-file .env.e2e up -d --build
```

3. Wait for `fileapi` (`:8000`) and the Spring Boot web app (`:8080`) to become ready, then run Cypress:

```bash
cd e2e
npm run wait
npm run test:e2e
```

For interactive debugging with the Cypress UI:

```bash
cd e2e
npm run test:e2e:open
```

4. Tear down and wipe ephemeral E2E volumes when done:

```bash
docker compose -f compose.yaml -f compose.e2e.yaml --env-file .env.e2e down -v --remove-orphans
```

## Covered flows

- `cypress/e2e/auth.cy.ts`: Route guards (`/upload`, `/studio`, `/profile`, `/liked`), guest access, login session persistence, logout.
- `cypress/e2e/catalog-and-search.cy.ts`: Seeded catalog display, category filtering (`/category/:categoryId`), search matches, empty search results, empty query handling.
- `cypress/e2e/upload-and-playback.cy.ts`: End-to-end MP4 + thumbnail upload (`fileapi` FFmpeg HLS packaging + RustFS + PostgreSQL), Studio listing, home catalog listing, `/watch/:videoId` playback, and non-existent UUID handling.
- `cypress/e2e/comments.cy.ts`: Guest sign-in prompt, posting comments, liking comments, nested replies, and reload persistence.
- `cypress/e2e/studio-and-profile.cy.ts`: Editing video metadata, viewing video statistics, editing own profile, and verifying public profile hides edit controls.
