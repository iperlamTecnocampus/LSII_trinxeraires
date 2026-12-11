# Cypress E2E Testing (NFR-02)

**Approved on:** 2026-12-11
**Approved by:** Irvin Perla and Lluna De Gea
**Used for:** Implementing and verifying automated end-to-end (E2E) tests with Cypress against a fresh containerized ProTube stack (NFR-02)

## Prompt

### 1. Project review and E2E planning

Review the current state of the repository against the E2E testing requirement (`README.md` and `REQUIREMENT.md` NFR-02) and suggest how to structure the E2E test suite.

### 2. Implementation instruction

do the e2e testing remember this NFR-02: Automated end-to-end tests
Requirement: The application must have E2E tests (e.g. Cypress, Selenium) covering the golden paths of the MVP features.

Acceptance criteria

Given the E2E suite, when it runs against a fresh environment, then it exercises at least authentication, video upload/playback, search and commenting.
Given a regression is introduced in a covered flow, when the E2E suite runs, then it fails.
Priority: Must have

For the profile do the simple thing that you said, use Cypress

### 3. Live verification

Test the E2E suite end-to-end against a fresh Docker Compose environment.

## Notes

* Uses a standalone `e2e/` package for Cypress so `frontend-maven-plugin` does not download the Cypress binary during backend Docker builds and `frontend/` ESLint/Jest coverage rules stay isolated.
* Uses a Spring `@Profile("e2e")` test-only login endpoint (`POST /api/e2e/login` in `E2eAuthController` + `E2eSecurityConfig`), enabled exclusively via `compose.e2e.yaml` (`SPRING_PROFILES_ACTIVE=prod,e2e`) and covered by `E2eAuthControllerTest` to satisfy JaCoCo thresholds.
* Seeds deterministic initial content via `trinx_mock_data_loader` using tiny committed fixtures in `e2e/seed-store/` and ephemeral Docker volumes for RustFS (`!override` in `compose.e2e.yaml`).
* Live execution against Docker caught and fixed a `SecurityConfig.java` bug (missing `.loginPage("/login")` caused Spring Security's default HTML login page to intercept direct `/login` requests) and added an ES2026 `Map.prototype.getOrInsertComputed` polyfill in `e2e/cypress/support/e2e.ts` for Shaka Player 5.3+ under Cypress's Electron 130 runtime.
* Integrated into GitHub Actions as the `e2e-tests` job in `.github/workflows/main.yml`.
