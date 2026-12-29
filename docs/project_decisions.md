# REELVAULT — PROJECT DECISIONS & DEVELOPMENT DOCUMENT

**Last Updated:** 17 November 2026  
**Project Status:** Backend foundation and user registration completed  
**Current Phase:** Phase 3 — System Design & Implementation

---

# 1. PROJECT OVERVIEW

## 1.1 Problem Statement

People save large numbers of Instagram Reels but often forget about them. Their saved libraries become difficult to search, organize, and revisit.

## 1.2 Product Vision

ReelVault is an application that helps users organize, manage, search, and rediscover their saved Instagram Reels.

## 1.3 Target Audience

Everyone who regularly saves Instagram Reels.

### User Personas

- **Primary — Content Collector:** Saves many Reels but struggles to find them later.
- **Learner:** Saves educational and informative Reels.
- **Action-Oriented User:** Saves Reels containing ideas, tutorials, and things to try.
- **Casual Saver:** Saves interesting content occasionally.

## 1.4 Product Direction

- Android-first application, with iOS planned later.
- Development-first portfolio project.
- Focus on good architecture, security, maintainability, and user experience.
- Avoid premature optimization and unnecessary complexity.
- Build a production-oriented project without prematurely designing for massive scale.

---

# 2. PRODUCT SCOPE

## 2.1 V1 Scope

- Instagram Reels only.
- Android application.
- User authentication.
- Save Reels.
- Organize Reels using categories and collections.
- Search saved Reels.
- Add personal notes.
- Track Reel viewing status.
- Rediscover previously saved content.
- Import Instagram data-export ZIP files.
- Share Reels directly from Instagram to ReelVault.

## 2.2 Reel Ingestion Methods

Three methods will be supported:

1. **Share to App:** Share a Reel from Instagram directly to ReelVault.
2. **Instagram Data Export:** Import previously saved Reels from Instagram's data-export ZIP.
3. **Paste URL:** Manually paste a Reel URL.

Importing older Reels is optional. Users can start with an empty library.

## 2.3 Instagram Platform Limitations

- Do not promise automatic synchronization of Instagram's Saved collection.
- Do not request Instagram passwords.
- Do not scrape private Instagram endpoints or use unofficial private APIs.
- Instagram's official APIs do not provide a dependable way to synchronize a user's personal Saved Reels.
- Reel URLs are the primary records; metadata is optional and editable.
- Do not download or host other creators' videos.
- Play Reels inside ReelVault wherever embedding/playback is supported.
- Otherwise, provide an option to open the original Reel in Instagram.
- Private, deleted, restricted, or region-blocked Reels may not play.

Technical proof-of-concepts are required for:
- Android share-target behavior.
- Instagram export ZIP structure.
- Reel playback and embedding support.

---

# 3. FUNCTIONAL REQUIREMENTS

## 3.1 Authentication

- Register using email and password.
- Login and logout.
- Email verification.
- Password reset.
- Secure password hashing.
- Access-token and refresh-token authentication.
- Session management.
- User account deletion.
- Google Sign-In deferred.

## 3.2 Reel Management

- Save a Reel through sharing, URL paste, or import.
- View saved Reels.
- Edit available metadata.
- Delete individual Reels.
- Track availability.
- Prevent duplicate records.

### Duplicate Prevention

Use a normalized Instagram URL or stable Reel identifier.

Rules:
- A user cannot have duplicate records for the same Reel.
- Different users can save the same Reel.
- Saving an existing Reel again should reuse its record.
- Existing category and collection assignments can be updated.

### Unavailable Reels

If a Reel becomes unavailable:
- Retain its record.
- Retain its URL.
- Retain categories and collections.
- Retain notes and saved date.
- Mark it unavailable.
- Allow users to delete it manually.

## 3.3 Categories

Categories represent the topics of Reels.

Proposed default categories:
- Technology
- Education
- Food
- Fitness
- Travel
- Entertainment
- Shopping
- Others

Requirements:
- Users can create custom categories.
- A Reel can belong to multiple categories.
- Users can add or remove category assignments.
- Category suggestions can be generated from available metadata.
- Users can accept, modify, or reject suggestions.

### Category Selection Flow

1. Save the Reel URL.
2. Retrieve available metadata.
3. Analyze the caption if available.
4. If metadata is insufficient or ambiguous, show a category-selection modal.
5. Allow multiple selections, custom category creation, or skipping.
6. If dismissed, retain the Reel as pending/uncategorized.

The modal should not appear for every Reel.

## 3.4 Collections

Collections are user-created groups based on purpose.

Examples:
- Watch Later
- Project Ideas
- Workout Routine
- Weekend Plans
- Learning Resources

Requirements:
- Users can create custom collections.
- A Reel can belong to multiple collections.
- Categories and collections are separate concepts.

**Categories = What the content is about.**

**Collections = Why the user wants to keep it.**

## 3.5 Notes

- Add notes to saved Reels.
- Edit notes.
- Delete notes.
- Multiple notes per Reel.
- Notes remain private to the user.
- Notes are searchable.

## 3.6 Search and Filtering

Search across:
- Available Reel titles.
- Captions.
- Notes.

Filters:
- Category.
- Reel status.

Sorting:
- Saved date.

Advanced sorting and bulk operations may be considered later.

## 3.7 Reel Status

Supported statuses:

- To Watch
- Watched
- Completed
- Archived

Archived Reels are excluded from rediscovery.

## 3.8 Rediscovery

Purpose: Help users revisit Reels they previously saved.

Decisions:
- Basic rule-based rediscovery in V1.
- No machine-learning recommendations initially.
- Daily rediscovery is the default.
- Weekly/custom schedules are supported.
- Users can disable rediscovery.
- Rediscovery feed remains available even when push notifications are disabled.
- Prioritize older or unvisited Reels.
- Avoid repeatedly showing the same Reels.
- Maintain rediscovery history.

## 3.9 Availability

Check Reel availability when the user opens it rather than continuously monitoring every saved URL.

## 3.10 Notifications

- Push notifications are optional.
- Users can disable notifications.
- Device tokens may be stored for multiple devices.

## 3.11 Import Management

- Validate uploaded ZIP files.
- Extract Reel URLs.
- Prevent duplicates.
- Show import progress and summary.
- Handle failures gracefully.
- Make imports retryable and idempotent.
- Delete uploaded ZIP files after processing.
- Retain imported Reel records and relevant metadata.

---

# 4. FEATURES OUTSIDE V1

The following are intentionally excluded:

- Automatic Instagram Saved synchronization.
- Downloading or hosting other creators' videos.
- AI/ML-based recommendations.
- Social features.
- Initial iOS launch.
- YouTube Shorts and TikTok ingestion.
- Microservices architecture.
- Complex analytics and enterprise features.

---

# 5. REQUIREMENTS ANALYSIS — PHASE 2

**Status: Completed and frozen.**

Completed deliverables:

1. User personas.
2. Use cases.
3. Functional requirements.
4. Non-functional requirements.
5. User journeys.
6. Acceptance criteria.
7. MoSCoW prioritization.
8. SRS draft and review.

## 5.1 MoSCoW Prioritization

### MUST HAVE

- Authentication and password reset.
- Share-to-app and URL paste.
- Instagram export ZIP import.
- Library and pagination.
- Reel playback/fallback.
- Duplicate prevention.
- Categories and custom categories.
- Multiple categories per Reel.
- Collections and custom collections.
- Multiple collections per Reel.
- Search.
- Notes.
- Reel status.
- Basic rediscovery.
- User isolation and security.
- Individual Reel and account deletion.
- Import error handling and idempotency.

### SHOULD HAVE

- Category suggestions.
- Category and status filters.
- Custom rediscovery schedule.
- Rediscovery history.
- Push notifications.
- Import progress and summary.
- Unavailable-Reel indicator.

### COULD HAVE

- Advanced sorting.
- Bulk operations.
- Recommendation explanations.
- Dashboard insights.
- Library export.
- Other platforms.

### WON'T HAVE IN V1

- Automatic Saved synchronization.
- Downloading/hosting videos.
- AI recommendations.
- Social features.
- Initial iOS launch.
- Other platforms.
- Microservices.
- Enterprise analytics.

## 5.2 Non-Functional Requirements

### Security
- Secure password hashing.
- Authentication and session validation.
- Authorization.
- User-data isolation.
- HTTPS.
- Secret management.
- Input validation.
- Rate limiting.
- Safe logging.

### Reliability
- Graceful error handling.
- Retryable imports.
- Idempotent operations.
- Database integrity.

### Performance
- Support growth to thousands of Reels per user.
- Pagination for large libraries.
- Appropriate database indexes.
- Background jobs for long-running tasks.

### Maintainability
- Modular TypeScript architecture.
- API documentation.
- Unit and integration tests.
- CI pipeline.

### Privacy
- Data minimization.
- Temporary ZIP deletion.
- Account deletion.
- No Instagram password storage.

Specific production performance and uptime targets will be defined later.

---

# 6. SYSTEM ARCHITECTURE

## 6.1 Architecture Decision

**Modular Monolith**

One deployable backend application divided into independent logical modules.

Reasons:
- Easier development and debugging.
- Less infrastructure complexity.
- Clear separation of responsibilities.
- Easier testing and maintenance.
- Can evolve into distributed services if actual requirements justify it.

Microservices are not required for V1.

## 6.2 Technology Stack

### Mobile Application
- React Native.
- Expo.
- TypeScript.
- Android first.

### Backend
- Node.js.
- Express.js.
- TypeScript.
- REST APIs.

Express was explicitly selected instead of Fastify.

### Database
- PostgreSQL.
- Prisma ORM.

PostgreSQL was chosen because ReelVault has relational entities, many-to-many relationships, ownership constraints, and transactional requirements.

### Database Connection
- Prisma 7.
- pg Node.js driver.
- @prisma/adapter-pg.
- PrismaPg adapter.

Prisma 7 requires the driver adapter configuration used in this project.

### Background Jobs
- Redis.
- BullMQ.

Intended use:
- ZIP import processing.
- Long-running asynchronous tasks.
- Future notification jobs.

### API Documentation
- OpenAPI.
- Swagger UI.

### Testing
- Vitest.
- Unit tests.
- Integration tests.

### Development and Deployment Tools
- Git.
- GitHub.
- Docker.
- Docker Compose.
- GitHub Actions (planned).
- Sentry and structured logging (planned).

---

# 7. BACKEND ARCHITECTURE

## 7.1 Module Structure

Each backend feature follows this structure:

- routes — endpoint definitions.
- controller — HTTP request and response handling.
- service — business logic.
- repository — database operations.
- validation — input validation.
- types — TypeScript types.

## 7.2 Intended Backend Folder Structure

backend/

    src/
        modules/
            auth/
            users/
            reels/
            categories/
            collections/
            notes/
            search/
            rediscovery/
            imports/
            notifications/

        middleware/
        config/
        database/
        queues/
        workers/
        utils/
        types/

        app.ts
        server.ts

    prisma/
        schema.prisma
        migrations/

    tests/

    .env.example
    prisma.config.ts
    package.json
    tsconfig.json

## 7.3 Intended Mobile Folder Structure

mobile/

    src/
        components/
        screens/
        navigation/

        features/
            auth/
            reels/
            categories/
            collections/
            search/
            rediscovery/

        hooks/
        services/
        store/
        utils/
        types/

    assets/
    app.json
    package.json

## 7.4 Documentation Structure

docs/

    SRS.md
    architecture.md
    database-design.md
    API.md

---

# 8. DATABASE DESIGN

## 8.1 Database Design Lifecycle

The design followed this process:

1. Requirements analysis.
2. Conceptual ERD.
3. Logical database design.
4. Normalization and refinement.
5. Physical database design.
6. Index and constraint design.
7. Prisma implementation.
8. Migrations and testing.

## 8.2 Planned Entities

The database contains 13 planned entities:

1. User
2. Reel
3. Category
4. ReelCategory
5. Collection
6. CollectionReel
7. Note
8. ImportBatch
9. RediscoveryHistory
10. UserPreference
11. Device
12. AuthSession
13. AuthToken

## 8.3 Important Relationships

- User has many Reels.
- User has many Categories.
- User has many Collections.
- Reel belongs to one User.
- Reel has many Notes.
- Reel and Category have a many-to-many relationship through ReelCategory.
- Reel and Collection have a many-to-many relationship through CollectionReel.
- User has one UserPreference.
- User has many Devices.
- Device can have many AuthSessions.
- AuthSession may optionally reference a Device.
- User has many ImportBatches.
- User has many RediscoveryHistory records.
- User has many AuthSessions and AuthTokens.

## 8.4 Why Junction Tables Are Needed

### ReelCategory

A Reel can belong to many Categories, and a Category can contain many Reels.

Therefore, ReelCategory stores the associations.

### CollectionReel

A Reel can belong to multiple Collections, and a Collection can contain multiple Reels.

Therefore, CollectionReel stores the associations.

These are not unnecessary tables. They correctly represent many-to-many relationships and allow additional constraints.

## 8.5 Data Integrity and Ownership

- User-owned records use foreign keys to User.
- Deleting a User cascades to their owned records.
- Deleting a Reel cascades to its Notes and association/history records.
- Deleting a Category or Collection removes its association records, not the Reels.
- Composite foreign keys enforce same-user ownership for ReelCategory and CollectionReel.
- AuthSession can reference a Device owned by the same User.

## 8.6 Normalization

### First Normal Form (1NF)
- Store atomic values.
- Avoid lists of Reel URLs or category names inside a single database field.
- Use separate records and relationship tables.

### Second Normal Form (2NF)
- Avoid partial dependencies on composite keys.
- Store Category and Collection information in their own tables.

### Third Normal Form (3NF)
- Avoid inappropriate transitive dependencies.
- Do not duplicate descriptive information that belongs to another entity.

## 8.7 Physical Database Decisions

- UUID identifiers.
- VARCHAR and TEXT.
- PostgreSQL enums.
- INTEGER.
- BOOLEAN.
- TIMESTAMPTZ.
- JSONB where flexible structured preferences are needed.

## 8.8 Planned Indexes

- Reel(userId, savedAt)
- Reel(userId, status, savedAt)
- ReelCategory(categoryId, reelId)
- CollectionReel(collectionId, reelId)
- Note(reelId, createdAt)
- ImportBatch(userId, createdAt)
- RediscoveryHistory(userId, shownAt)
- Device(userId)
- AuthSession(userId, expiresAt)

## 8.9 Important Unique Constraints

- User.email
- Reel(userId, normalizedUrl)
- Category(userId, name)
- Collection(userId, name)
- Junction table composite primary keys.
- Device.pushToken.
- AuthSession.refreshTokenHash.
- AuthToken.tokenHash.

Case-insensitive uniqueness for Category and Collection names requires PostgreSQL expression indexes using LOWER(name), if retained.

---

# 9. LOCAL DEVELOPMENT ENVIRONMENT

## 9.1 Environment

- Operating System: Windows.
- Project location: E:\reel_vault
- Backend location: E:\reel_vault\backend
- Terminal: PowerShell.
- Container runtime: Docker Desktop.

## 9.2 Docker Services

### PostgreSQL
- Container: reelvault-postgres
- Image: postgres:18-alpine
- Database: reelvault
- User: reelvault
- Port: 5432

### Redis
- Container: reelvault-redis
- Image: redis:8-alpine
- Port: 6379

Both services were previously confirmed healthy.

## 9.3 Environment Variables

The backend uses:

- DATABASE_URL
- REDIS_URL
- PORT
- NODE_ENV

Actual credentials and secrets belong in `.env` only.

`.env.example` should contain placeholders, never actual credentials.

## 9.4 Important Troubleshooting History

A Windows PostgreSQL service was competing with Docker PostgreSQL for port 5432.

This caused Prisma P1000 connection/authentication errors.

The local Windows PostgreSQL service was stopped. Docker PostgreSQL is the intended database.

Do not repeat password-reset troubleshooting unless new evidence indicates a credential issue.

## 9.5 GitHub and Security

- Git repository initialized.
- Project pushed to GitHub.
- `.env` must never be committed.
- Exclude node_modules, dist, coverage, and generated Prisma client.
- Commit Prisma schema and migrations.
- Inspect `git status` before committing.

---

# 10. IMPLEMENTATION PROGRESS

## 10.1 Backend Foundation — COMPLETED

- Backend project initialized.
- Express configured.
- PostgreSQL and Redis running through Docker.
- Prisma 7 configured.
- PostgreSQL driver adapter configured.
- Database schema designed.
- Express server connects to PostgreSQL before listening.
- Health endpoint implemented and tested.

Health endpoint:

`GET /health`

Local API:

`http://localhost:5000`

## 10.2 Authentication — REGISTRATION COMPLETED

Created the Auth module:

```text
auth/
    auth.routes.ts
    auth.controller.ts
    auth.service.ts
    auth.repository.ts
    auth.validation.ts
    auth.types.ts
    auth.token.ts
```

### Registration Validation

- Zod schema implemented.
- Email is trimmed and converted to lowercase.
- Email format is validated.
- Password minimum length: 12 characters.
- Password maximum length: 128 characters.
- Password is not automatically trimmed or modified.

### Registration Repository

Implemented:

- `findUserByEmail()`
- `createUser()`

Uses Prisma for database operations.

### Registration Service

Implemented:

- Duplicate-email check.
- Argon2id password hashing.
- User creation.
- Public user response.
- Duplicate database constraint error handling.

### Registration Controller and Routes

Implemented request validation, service invocation, success responses, and error forwarding.

Endpoint:

`POST /api/v1/auth/register`

### Registration Testing

Verified:

- New valid user registration.
- Duplicate registration.
- Invalid email.
- Missing fields.
- Password length validation.
- Database record creation.
- Password hash not exposed in API response.

**Registration is working correctly.**

## 10.3 Login Authentication — IMPLEMENTATION IN PROGRESS

### Login Validation

Added `loginSchema` using Zod.

Validation rules:

- Email is validated using `z.email()`.
- Email is trimmed.
- Email is converted to lowercase.
- Password must not be empty.
- Password maximum length: 128 characters.

Login does not repeat the registration password-strength rule. Existing credentials should be checked rather than rejected because of registration-only requirements.

### Login Repository

Added:

- `findUserForLogin(email)`

Uses Prisma `findUnique()` to retrieve:

- User ID.
- Email.
- Password hash.

Only the fields needed for authentication are selected.

### Token Utilities

Created:

`src/modules/auth/auth.token.ts`

Installed:

`jose`

Implemented:

- `generateAccessToken(userId)`
- `verifyAccessToken(token)`
- `generateRefreshToken()`
- `hashRefreshToken(token)`

#### Access Token

- JWT-based.
- Signed using HS256.
- Lifetime: 15 minutes.
- Includes user ID as the subject.
- Includes issuer and audience claims.
- Verified using `jose`.

#### Refresh Token

- Generated using Node.js `crypto.randomBytes(32)`.
- Encoded using Base64URL.
- Stored in the database only as a SHA-256 hash.

### Login Service

Implemented `loginUser(data)`.

Current workflow:

1. Find user by normalized email.
2. Return a generic authentication error if the user does not exist.
3. Verify password using Argon2.
4. Return the same generic authentication error if the password is incorrect.
5. Generate an access token.
6. Generate a refresh token.
7. Hash the refresh token.
8. Calculate a seven-day session expiry.
9. Create an authentication session in the database.
10. Return public user information and both tokens.

The raw refresh token is returned to the client but never stored in the database.

### Authentication Session Repository

Added:

`createAuthSession(userId, refreshTokenHash, expiresAt)`

Uses Prisma to create an `AuthSession` record.

The existing Prisma model already supports:

- User association.
- Optional device association.
- Unique refresh-token hash.
- Expiration date.
- Revocation timestamp.
- Last-used timestamp.
- Creation timestamp.

No schema changes were required.

### Login Controller and Route

Added the login controller with:

- Request validation.
- Login service invocation.
- Success response.
- Error forwarding.

Added endpoint:

`POST /api/v1/auth/login`

### Current Login Issue — UNDER INVESTIGATION

The login implementation has been added, but incorrect credentials are currently producing HTTP 500 instead of the expected HTTP 401.

The error middleware was updated to recognize the `"Invalid email or password"` message, but the issue remains unresolved.

Possible causes still need verification:

- Error message mismatch.
- Error middleware behavior.
- Middleware registration order.
- An unexpected error occurring before credential verification.

**Login must not be marked complete until the issue is identified and successful and unsuccessful login cases are tested.**

---

# 11. AUTHENTICATION DESIGN AND REMAINING WORK

## 11.1 Authentication Strategy

### Access Token

- JWT.
- Lifetime: 15 minutes.
- Used for protected API requests.
- Sent through the Authorization Bearer header.

### Refresh Token

- Cryptographically random opaque token.
- Lifetime: 7 days.
- Only its hash is stored in `AuthSession`.
- Must be rotated when used.
- Sessions must be revocable on logout.

### Libraries

- `jose` — JWT signing and verification.
- Node.js `crypto` — Refresh-token generation and hashing.
- `argon2` — Password hashing and verification.

## 11.2 Login Workflow

1. Receive email and password.
2. Validate request using Zod.
3. Find user by email.
4. Verify password using Argon2.
5. Generate access token.
6. Generate refresh token.
7. Hash refresh token.
8. Store the hash in `AuthSession`.
9. Return tokens and public user information.

## 11.3 Remaining Authentication Tasks

1. Resolve the current HTTP 500 error.
2. Verify successful login.
3. Verify incorrect-password and nonexistent-user responses.
4. Verify validation errors.
5. Verify session creation in PostgreSQL.
6. Verify that the database stores only the refresh-token hash.
7. Implement refresh-token lookup and validation.
8. Implement refresh-token rotation.
9. Implement session revocation on logout.
10. Implement authentication middleware.
11. Protect user-specific routes.
12. Test authorization and session expiry.

---

# 12. FUTURE DEVELOPMENT ROADMAP

After authentication:

1. Complete login and session management.
2. Email verification.
3. Password reset.
4. User profile and account management.
5. Authentication middleware.
6. Reel saving and library APIs.
7. Category management.
8. Collection management.
9. Notes.
10. Search and filters.
11. Reel statuses.
12. Rediscovery.
13. Instagram URL handling.
14. Android share-to-app integration.
15. Instagram ZIP import.
16. BullMQ background processing.
17. Device and notification management.
18. Mobile application integration.
19. Testing, documentation, and deployment.

> **V2 AI Engineering Roadmap:** Planned post-V1 upgrades — including `pgvector` semantic/hybrid search, asynchronous BullMQ embedding pipelines, "Ask Your Vault" RAG chat, and AI auto-categorization — are documented separately in [`docs/v2_future_decisions.md`](./v2_future_decisions.md).

---

# 13. DEVELOPMENT PRINCIPLES

These principles apply throughout ReelVault development:

1. Keep the architecture modular without unnecessary abstractions.
2. Explain important technical decisions, but prioritize implementation.
3. Build in small, testable increments.
4. Test each feature before moving forward.
5. Keep business logic in services.
6. Keep database operations in repositories.
7. Keep HTTP handling in controllers.
8. Validate all incoming data.
9. Never expose password hashes, raw refresh tokens, secrets, or internal errors.
10. Enforce user ownership at application and database levels.
11. Prefer database constraints for data integrity.
12. Use migrations for schema changes.
13. Avoid premature caching and optimization.
14. Do not introduce microservices without a demonstrated need.
15. Keep README and documentation updated.
16. Do not mark a feature complete until it has been tested.
17. Use Express.js, not Fastify.
18. Use PostgreSQL and Prisma.
19. Maintain the modular monolith architecture.
20. Prioritize a working, maintainable product over unnecessary complexity.

---

# 14. CURRENT PROJECT CHECKPOINT

## Completed

- Requirements Analysis.
- Database design and schema modeling (Prisma + PostgreSQL).
- Technology selection (Node.js, Express, TypeScript, Zod, Argon2, Jose, BullMQ).
- Backend foundation with Docker-based PostgreSQL.
- Express server foundation with Helmet, CORS, and health endpoint.
- Complete Authentication Module:
  - User registration (`POST /api/v1/auth/register`) with RFC 5321 email validation and Argon2id hashing.
  - User login (`POST /api/v1/auth/login`) with HS256 JWT access tokens (15m) and opaque refresh tokens (7d).
  - Refresh token rotation & revocation (`POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`) with SHA-256 hash persistence in `AuthSession`.
  - Authentication middleware (`auth.middleware.ts`) enforcing Bearer JWT validation and attaching `req.userId`.
  - Centralized error middleware (`error.middleware.ts`).
- API Design Decisions documented (`docs/api/API-decisions.md`).
- OpenAPI 3.1.0 specification authored & updated (`docs/api/openapi.yaml`):
  - Added HTTP Bearer JWT security scheme definition (`bearerAuth`).
  - Auth endpoints (`/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`).
  - User endpoints (`GET /users/me`, `DELETE /users/me`).
  - Core Reel API: `POST /reels` (idempotent duplicate detection returning 200 vs 201), `GET /reels` (paginated library with status/category/collection filtering), `GET /reels/{reelId}`, `PATCH /reels/{reelId}`, and `DELETE /reels/{reelId}`.
  - Categories API: CRUD for topic categories (`/categories`, `/categories/{id}`) and Reel assignment/unassignment (`POST/DELETE /reels/{reelId}/categories/{categoryId}`) with `409 Conflict` on duplicate names.
  - Collections API: CRUD for project collections (`/collections`, `/collections/{id}`) and Reel grouping (`POST/DELETE /reels/{reelId}/collections/{collectionId}`).
  - Notes API: Private notes management (`POST /reels/{reelId}/notes`, `GET /reels/{reelId}/notes`, `PATCH /notes/{noteId}`, `DELETE /notes/{noteId}`) with 1–5000 character length limits.
- Complete User Management Module (`/api/v1/users`):
  - Repository layer (`findUserById`, `deleteUserById`) with explicit projection and cascade deletion.
  - Service layer (`getUserProfile`, `deleteUserAccount`) preventing dangling ghost tokens.
  - Controller & Routes (`GET /api/v1/users/me`, `DELETE /api/v1/users/me`).
  - Mounted in `app.ts` with `auth.middleware.ts` enforcement.
  - Verified and tested successfully via Postman (profile retrieval, token protection, cascade account deletion).

- Complete Core Reels Module (`/api/v1/reels`):
  - URL Normalization engine extracting Instagram shortcodes and stripping tracking params.
  - Repository layer with composite indexing (`userId_normalizedUrl`, `id_userId`) and atomic `$transaction` pagination.
  - Service layer with idempotent save logic (returning `200` vs `201`) and concurrent `P2002` collision recovery.
  - Controller & Routes (`POST /reels`, `GET /reels`, `GET /reels/:reelId`, `PATCH /reels/:reelId`, `DELETE /reels/:reelId`).
  - Mounted in `app.ts` under `/api/v1/reels`.

- Complete Categories Management Module (`/api/v1/categories`):
  - Validation with Zod enforcing 1–100 character trimmed category names.
  - Repository layer with M:N junction operations (`ReelCategory`), unique constraint indexing, and `_count` aggregation.
  - Service layer with duplicate name conflict prevention, self-collision exclusion, and dual-resource ownership checks.
  - Controller & Routes (`GET /categories`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id`).
  - Many-to-Many junction routes on Reels (`POST /reels/:reelId/categories/:categoryId`, `DELETE /reels/:reelId/categories/:categoryId`).
  - Mounted in `app.ts` under `/api/v1/categories`.

- Complete Collections Management Module (`/api/v1/collections`):
  - Validation with Zod enforcing 1–150 character collection names and optional descriptions.
  - Repository layer with M:N junction operations (`CollectionReel`), unique constraint indexing, and `_count` aggregation.
  - Service layer with duplicate name conflict prevention, partial update handling, and dual-resource ownership checks.
  - Controller & Routes (`GET /collections`, `POST /collections`, `GET /collections/:id`, `PATCH /collections/:id`, `DELETE /collections/:id`).
  - Many-to-Many junction routes on Reels (`POST /reels/:reelId/collections/:collectionId`, `DELETE /reels/:reelId/collections/:collectionId`).
  - Mounted in `app.ts` under `/api/v1/collections`.

- Complete Notes Management Module (`/api/v1/reels/:reelId/notes`, `/api/v1/notes/:noteId`):
  - Validation with Zod enforcing trimmed 1–5000 character note content.
  - Repository layer (`createNote`, `findNotesByReelId`, `findNoteByIdAndUserId`, `updateNoteById`, `deleteNoteById`) utilizing relation filters (`reel: { userId }`) for multi-tenant isolation without denormalizing `userId`.
  - Service layer (`addNoteToReel`, `getNotesForReel`, `updateNote`, `deleteNote`) enforcing ownership validation and throwing 404s on unauthorized/non-existent resources.
  - Controller & Routes:
    - Sub-resource routes: `POST /api/v1/reels/:reelId/notes` (201 Created), `GET /api/v1/reels/:reelId/notes` (200 OK).
    - Top-level shallow routes: `PATCH /api/v1/notes/:noteId` (200 OK), `DELETE /api/v1/notes/:noteId` (204 No Content).
  - Mounted in `reels.routes.ts` and `app.ts` under `/api/v1/notes`.

- Complete User Preferences Module (`/api/v1/preferences`):
  - Validation with Zod for `rediscoveryEnabled`, `frequency` (`DAILY`, `WEEKLY`, `CUSTOM`), `notificationsEnabled`, and `customSchedule` (`preferredHourUtc` 0–23, unique `daysOfWeek` 0–6).
  - Repository layer using race-free `upsert` (`getOrCreateUserPreferences`) for lazy initialization and `Prisma.JsonNull` handling for nullable `JsonB` schedule fields.
  - Service layer enforcing cross-field invariants (`CUSTOM` frequency requires a non-null `customSchedule`).
  - Controller & Routes (`GET /api/v1/preferences`, `PATCH /api/v1/preferences`) mounted in `app.ts`.

- Complete Rediscovery Engine Module — Phase 1 (`/api/v1/rediscovery`):
  - Validation with Zod (`rediscoveryFeedQuerySchema` with `limit` 1–20, `interactSchema` validating `InteractionType`).
  - Repository layer (`findEligibleReelsForRediscovery` using `(userId, status, savedAt)` index, `findRecentRediscoveryHistory` using `(userId, shownAt)` index, transactional `createRediscoveryInteraction` auto-transitioning `Reel.status` to `COMPLETED` on `COMPLETED` interactions).
  - Service layer (`getRediscoveryFeed`, `interactWithRediscoveryReel`): pure idempotent read feed, cooldown suppression (`OPENED`/`COMPLETED`: 30d, `IMPRESSION`: 14d, `DISMISSED`: 7d, `SKIPPED`: 3d), rule-based scoring (`TO_WATCH` +50 / `WATCHED` +20 + age boost capped at +52 weeks - 15 pts per recent dismissal), and strict ownership checks.
  - Controller & Routes (`GET /api/v1/rediscovery/feed`, `POST /api/v1/rediscovery/:reelId/interact`) mounted in `app.ts`.

- Complete Devices Management Module — Phase 2 (`/api/v1/devices`):
  - OpenAPI 3.1.0 contract (`GET /devices`, `POST /devices`, `DELETE /devices/{deviceId}`) and architectural decision recorded in `API-decisions.md` Section 9B.
  - Validation with Zod (`registerDeviceSchema` for `pushToken` 1–500 chars and `DevicePlatform` enum `ANDROID | IOS`).
  - Repository & Service layers using idempotent `upsert` on globally unique `pushToken` (cleanly transferring token ownership on shared phones) and composite `[id, userId]` ownership verification on delete.
  - Controller & Routes mounted in `app.ts` under `/api/v1/devices` with `"Device not found"` mapped to 404.

- Complete Background Infrastructure & Push Dispatch — Phase 3 (`config/redis.ts`, `queues/`, `workers/`):
  - Redis configuration (`getBullMqConnectionOptions`, `checkRedisConnection`) with `maxRetriesPerRequest: null` and graceful degradation when Redis is offline.
  - BullMQ Queue (`rediscovery-notifications`) using `upsertJobScheduler` (`0 * * * *` UTC hourly cron) and deterministic `jobId` deduplication (`rediscovery-${userId}-${windowKey}`) with exponential backoff retries.
  - Expo Push API v2 client (`expoPush.client.ts`) with 100-message batching, optional `EXPO_PUSH_DRY_RUN=true` dev simulation, and `DeviceNotRegistered` ticket parsing.
  - BullMQ Worker (`rediscovery.worker.ts`) performing fan-out sweep across opted-in users, matching `DAILY`/`WEEKLY`/`CUSTOM` UTC schedules, pruning unregistered device tokens, and logging passive push impressions (`interactionType: null`) into `RediscoveryHistory`.
  - Integrated worker startup and `SIGINT`/`SIGTERM` graceful shutdown into `server.ts`.

## Currently Working On

- **Mobile Application Development (Android-First Beta MVP — `mobile/`)**:
  - Deferred V1 keyword search (`?q=...`) and V2 AI/RAG features (`docs/v2_future_decisions.md`) to focus on shipping an Android beta app for real user testing and Google Form feedback.
  - Design Init & System (Completed): Created `PRODUCT.md` and `DESIGN.md` defining YouTube Music–inspired OLED dark tokens (`#030303` / `#141414`), category-colored fallback Reel tiles, Android `48×48dp` touch targets, and Material Design 3 rules.
  - Step 1 (Completed): Scaffolded Expo SDK 58 + React Native 0.88 + TypeScript app in `mobile/` using `blank-typescript`.
  - Step 2 (Completed): Updated `app.json` (ReelVault name, `reelvault` URI scheme, `com.reelvault.app` Android package, OLED dark background `#030303`, predictive back gesture enabled), created centralized `mobile/src/theme/tokens.ts` (YouTube Music–inspired OLED dark palette, `48dp` touch target rule, deterministic category tile palette), and updated `mobile/App.tsx` with a starter theme preview.
  - Step 3 (Completed): Installed `expo-secure-store`, `@expo/vector-icons`, and `react-native-safe-area-context`; created `mobile/src/config/env.ts`, `mobile/.env.example`, `mobile/src/services/tokenStorage.ts` (Android Keystore encrypted JWT persistence), and `mobile/src/services/apiClient.ts` (Bearer auth + single-flight `401` refresh-token rotation lock).
  - Step 4 (Completed): Added `.env` to `mobile/.gitignore`, created `auth.types.ts`, `auth.service.ts` (`login`, `registerAndLogin`, `fetchCurrentUser`, `logout`), `AuthContext.tsx` (session bootstrap & expiry handling), shared `AuthForm.tsx`, `LoginScreen.tsx`, `RegisterScreen.tsx`, and wired auth gating in `App.tsx`.
  - Step 5 (Completed): Installed `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `react-native-screens`; built `reels.service.ts`, `ReelTile.tsx` (category-colored fallback tile + play icon), memoized `ReelRow.tsx`, `SaveReelModal.tsx`, `LibraryScreen.tsx` (YT Music filter pills, virtualized `FlatList`, pull-to-refresh, pagination, `+` Save FAB), `MainTabs.tsx`, and `RootNavigator.tsx`.
  - Step 6 (Completed): Enriched backend `GET /reels` and `GET /reels/:reelId` (`reels.repository.ts`, `openapi.yaml`) to include `categories` and `collections` summaries; built `notes.service.ts`, `collections.service.ts`, reusable `TagSelectorSection.tsx`, `NotesSection.tsx`, full `ReelDetailScreen.tsx` (Open in Instagram, status switching, category/collection tagging, caption editing, private notes CRUD, delete Reel), and focus-refresh in `LibraryScreen.tsx`.
  - Step 7 (Completed): Built `rediscovery.service.ts`, `preferences.service.ts`, `HomeScreen.tsx` (horizontal Rediscovery "Today's Rediscovery" poster cards with `OPENED`/`COMPLETED`/`DISMISSED` actions + "Recently Saved" list + quick `+` save), `CollectionsScreen.tsx` (2-column playlist grid + creation modal), `CollectionDetailScreen.tsx`, and `SettingsScreen.tsx` (Rediscovery toggle, `DAILY`/`WEEKLY`/`CUSTOM` schedule builder, push notification preference toggle, and Sign Out). Set `Home` as initial tab.
  - Step 7A (Completed): Upgraded `SaveReelModal.tsx` & `TagSelectorSection.tsx` so saving a Reel captures Categories (including 8 starter suggestion chips + inline `+ New`), Collections, and an optional initial Private Note in a single sheet.
  - Step 7B (Completed): Added best-effort OpenGraph/embed preview extraction (`backend/src/modules/reels/reels.metadata.ts`) with a 2.5s timeout and HTML entity decoding so new Reel saves populate `thumbnailUrl` and `caption` automatically when Instagram exposes them, while `ReelTile.tsx` adds `onError` fallback to category-colored tiles if CDN URLs expire.
  - Step 7C (Completed): Installed `expo-linear-gradient`; enhanced `ReelTile.tsx` with `showPlayBadge` centered circular Play overlay; redesigned `HomeScreen.tsx` to match YouTube Music's ambient top glow, squarer glassy filter chips, 3×2 "Watch Again" poster grid, and "Recently Saved" + `More` shortcut; updated `DESIGN.md`. Also extracted shared `AmbientHeaderGlow.tsx` across all screens and unified Library filter chips.
  - Step 7D (Completed): Installed `react-native-webview`; built `FeedReelCard.tsx` (official Instagram `/embed/` player with DOM stage isolation covering channel header & social footer chrome on `#030303`, plus error/private-reel fallback and Done/Notes/Skip/Insta overlay actions) and `FeedScreen.tsx` (infinite vertical snapping pager ordered by Rediscovery priority with `mode=infinite`, `page` pagination + cycle looping); added `Feed` tab to `MainTabs.tsx` with `10sp` labels.
  - Step 7E (Completed): Upgraded backend `GET /rediscovery/feed` (`openapi.yaml`, `rediscovery.service.ts`) with `mode=strict|infinite` and `page`/`limit` pagination (Tier 1 fresh priority -> Tier 2 cooldown -> Tier 3 completed); updated `HomeScreen.tsx` to use `mode=infinite` (ensuring at least 4–6 "Watch Again" tiles whenever Reels exist) and removed filter chips from Home.
  - Step 8A (Completed): Installed `expo-notifications` (`~58.1.11`) and `@react-native-community/datetimepicker` (`9.2.1`); built `notifications.service.ts` (foreground notification handler, Android `"reelvault-reminders"` channel with soft Expo Go fallback, offline-capable local scheduled per-Reel reminders using `DATE` triggers, and Expo Push Token sync via `POST /api/v1/devices` with graceful Expo Go message), `ReminderSection.tsx` on `ReelDetailScreen.tsx` (1-hour / Tonight 8 PM / Tomorrow 9 AM / Custom Android date-time picker + active banner cancellation + cleanup on Reel deletion), `SettingsScreen.tsx` push toggle device sync, and `navigationRef.ts` + `RootNavigator.tsx` notification-tap deep-linking straight to `ReelDetail` (with `AppState === "active"` + settle guard). Note: Local notifications fire and deliver `{ reelId }` to JS, while Expo Go on Android 11/12 closes on notification tap due to Expo Go's own launcher/notification limitation (`expo-notifications` full tap/push support requires the standalone Step 8C APK).
  - Step 8B (Completed): Installed `expo-share-intent` (`9.0.0`) and configured `app.json` plugin (`androidIntentFilters: ["text/*"]`, `disableIOS: true`); built `shareIntent.service.ts` (`extractSharedReelInput` pulling Instagram Reel URLs out of shared text/URLs and stripping trailing punctuation), updated `SaveReelModal.tsx` with `initialUrl` / `initialCaption` prefill, wrapped `App.tsx` in `<ShareIntentProvider>`, and wired `RootNavigator.tsx` to pop up `SaveReelModal` globally on share intents (deferring across login if signed out) and jump to `ReelDetail` after saving.
  - Step 8C (Completed): Added `expo-notifications` config plugin (`color: "#FF2E54"`, `defaultChannel: "reelvault-reminders"`) in `mobile/app.json`, created `mobile/eas.json` (`development`, `preview` `.apk`, and `production` `.aab` profiles), and wrote `docs/beta_distribution_guide.md` covering HTTPS backend options (Cloudflare Quick Tunnel vs. Render/Railway + Neon + Upstash), EAS `.apk` build commands, standalone APK smoke-test checklist, and an 8-question Google Form beta feedback template.
  - Step 9A — Self-Hosted DevOps Foundation (Completed): Created multi-stage `backend/Dockerfile` (`deps` -> `builder` generating Prisma Client + compiling TS -> `migrator` running `prisma migrate deploy` -> non-root `runner` with OpenSSL/CA certs & `/health` check), `backend/.dockerignore`, `backend/Caddyfile` (reverse proxy with automatic Let's Encrypt HTTPS via `{$API_DOMAIN::80}`), `backend/docker-compose.prod.yml` (5-container private bridge stack: `postgres`, `redis` with password auth & AOF, `migrate`, `api`, `caddy`), `backend/.env.example`, `backend/.env.prod.example`, updated `backend/.gitignore` to protect `.env.*`, wrote `docs/devops_self_hosting_guide.md`, and verified Docker Compose config + multi-stage image build.
  - Step 9B — Live AWS EC2 Launch & README (Completed): Provisioned AWS EC2 Ubuntu VM (`2 GB` swap + `ufw` ports 22/80/443), attached free DuckDNS domain (`reelvault-api.duckdns.org`) with Caddy automatic Let's Encrypt HTTPS (`HTTP/2`), verified live `/health` + hourly BullMQ sweeps + `~150 MiB` runtime container footprint, and created root `README.md`.
  - Step 9C — V1 Completion: Library Search & Automated Tests (Completed): Added `?q=` keyword search (`openapi.yaml`, `reels.validation.ts`, `reels.repository.ts` searching captions, URLs, notes, and category names) + debounced `350ms` search bar in `mobile/src/screens/LibraryScreen.tsx`; added Vitest suite (`tests/reels.validation.test.ts`, `tests/helpers/testApp.ts`, `tests/auth.integration.test.ts`, `tests/reels.integration.test.ts` — 9/9 passing via `npm run test:run`); intentionally skipped bulk Instagram ZIP import for V1 in favor of `Share -> ReelVault`.

## Immediate Next Task

Update `docs/v2_future_decisions.md`, push V1 completion to GitHub, redeploy the EC2 Docker stack + EAS `.apk` with Library Search, and then begin ReelVault V2 (Silent Share + AI extraction & search) step by step.

---

END OF REELVAULT PROJECT DOCUMENT