# GrowMate

**Find your people. Build something real.**

GrowMate is a people-powered, project-first collaboration platform built with the **MERN + TypeScript** stack. Anyone can publish a project idea, discover collaborators by skill and availability, send or receive direct project invitations, review applications, coordinate work inside a structured Team Workspace, and showcase completed projects with verified peer reviews.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Main Features](#main-features)
3. [Technology Stack](#technology-stack)
4. [MERN Architecture](#mern-architecture)
5. [Folder Structure](#folder-structure)
6. [MongoDB Integration](#mongodb-integration)
7. [Authentication & Security](#authentication--security)
8. [Installation & Environment Setup](#installation--environment-setup)
9. [Local Development Commands](#local-development-commands)
10. [API Overview](#api-overview)
11. [Screenshots](#screenshots)
12. [Testing](#testing)
13. [Known Limitations](#known-limitations)
14. [Future Improvements](#future-improvements)
15. [Code0 Development Activities](#code0-development-activities)
16. [Developer Information](#developer-information)

---

## Problem Statement

People with ideas for software products, research experiments, design projects, or community initiatives often struggle to find collaborators with complementary skills. Even when interested contributors connect, organizing applications, clarifying roles and expectations, tracking milestones, and crediting completed work across scattered tools is difficult.

GrowMate connects the entire collaboration lifecycle—from discovering projects and teammates to forming teams, tracking milestones, and showcasing shipped outcomes—without turning into a job portal, freelancing marketplace, or generic social network.

---

## Main Features

- **Authentication & Account Security:** Registration, login, logout, HTTP-only cookie JWT authentication with refresh-token rotation, CSRF protection, and protected routes.
- **User Profiles:** Public and editable profiles with bio, experience level, self-declared skills, interests, preferred collaboration roles, availability, GitHub/Portfolio/LinkedIn links, and recorded project contributions.
- **Project Management & Discovery:** Create, edit, pause/reopen recruitment, and delete projects; search and filter by title, description, category, required skills, experience level, collaboration arrangement, and status; bookmark/save projects.
- **Find Collaborators (Skill-Based People Search):** Multi-keyword, case-insensitive search across skills, roles, bio, and interests; filters for experience level, availability, and category; sorting by relevance, genuine rating, completed collaborations, or recent activity; server-side pagination.
- **Direct Project Invitations:** Project owners can invite collaborators to specific open roles (`/invitations`); recipients can accept or decline, and senders can withdraw pending invitations with concurrency-safe capacity enforcement.
- **Role-Based Applications:** Contributors can apply to open projects with relevant skills, availability, portfolio links, and contribution notes; organizers review, accept, or reject applications.
- **Team Workspace:** Structured workspace for active team members featuring milestones, task assignments and status tracking (`todo` / `in_progress` / `done`), shared external resource links (GitHub, Figma, Docs, Demo), team updates, and member management.
- **Project Showcase & Peer Reviews:** Completed projects appear in the public Showcase with outcome summaries; eligible participants on completed projects can leave multi-criteria ratings and written reviews, with abuse reporting.
- **Notifications & Safety:** Real-time-polled in-app notifications for applications, invitations, and status changes, plus project/user/review reporting.
- **Admin User Management & Account Deletion:** Role-based Admin Panel (`/admin/users`) with real MongoDB user statistics, searchable/paginated user table, and safe account deletion; plus self-service **Danger Zone** account deletion in Account Settings (`/settings`) with password verification, refresh-token revocation, and relationship cleanup.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, React Router v7, Framer Motion, Lucide React |
| **Backend** | Node.js, Express.js, TypeScript, Mongoose, Zod, `bcryptjs`, `jsonwebtoken` |
| **Security** | Helmet, CORS allowlist, `express-rate-limit`, HTTP-only cookies, CSRF origin/header validation |
| **Database** | MongoDB Atlas (production/dev), `mongodb-memory-server` (automated tests) |
| **Testing & Tooling** | Vitest, Supertest, ESLint, `concurrently` |

---

## MERN Architecture

GrowMate follows a monorepo workspace architecture (`client/` and `server/`) with a strict layered backend:

```text
React (Vite + TypeScript)
   │  HTTP-only cookies + X-Requested-With CSRF header
   ▼
Express.js API (/api/v1)
   │  Routes ──► Middleware (Auth, CSRF, Zod Validation, Rate Limiting)
   │     │
   │     ▼
   │  Controllers (HTTP request/response mapping)
   │     │
   │     ▼
   │  Services (Business rules, ownership checks, atomic capacity updates)
   │     │
   │     ▼
   │  Models (Mongoose schemas & compound indexes)
   ▼
MongoDB Atlas
```

---

## Folder Structure

```text
growMate/
├── client/
│   ├── src/
│   │   ├── components/       # Reusable UI (Modal, ProjectCard, InviteToProjectModal, TagInput, etc.)
│   │   ├── context/          # AuthContext (loading | authenticated | unauthenticated)
│   │   ├── hooks/            # Custom hooks (useAuth)
│   │   ├── layouts/          # MainLayout (sticky header, mobile drawer, footer)
│   │   ├── pages/            # Home, Explore, Collaborators, Invitations, Workspace, Profile, etc.
│   │   ├── services/         # Fetch API client with automatic token refresh
│   │   ├── styles/           # Pale Sage + Ivory + Forest Sage tokens & global CSS
│   │   └── types/            # Shared TypeScript interfaces
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── config/           # Environment validation (Zod), MongoDB connection, CORS origins
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # Auth, CSRF, errorHandler, notFoundHandler, validate
│   │   ├── models/           # Mongoose schemas
│   │   ├── routes/           # Express routers
│   │   ├── services/         # Business logic
│   │   ├── utils/            # AppError, JWT helpers, ObjectId validation, dev seed
│   │   ├── validators/       # Zod request schemas
│   │   └── __tests__/        # Vitest + Supertest integration tests
│   └── .env.example
├── docs/                     # Phase 1–2 product, architecture, and design system docs
├── .gitignore
├── package.json
└── README.md
```

---

## MongoDB Integration

GrowMate connects to **MongoDB Atlas** via Mongoose (`server/src/config/db.ts`) using the `MONGODB_URI` environment variable. Key collections and indexes include:

- `users`: Profile details, skills, interests, preferred roles, `accountStatus`, and saved project IDs.
- `projects`: Project metadata, required skills/roles, `teamSize`, `activeMemberCount`, `recruitmentStatus`, `status`, and text/compound indexes.
- `applications`: Unique `(projectId, applicantId)` index preventing duplicate applications.
- `invitations`: Direct invitations with a partial unique index on `(projectId, inviteeId)` for `pending` invitations and TTL/expiration tracking.
- `teammemberships`: Unique `(projectId, userId)` index tracking active roles and contribution summaries.
- `reviews`: Multi-criteria collaboration ratings with a unique `(projectId, reviewerId, revieweeId)` compound index.
- `milestones`, `tasks`, `projectresources`, `projectupdates`: Workspace coordination records.
- `notifications`, `reports`, `refreshtokens`: In-app alerts, moderation reports, and hashed refresh tokens for rotation/revocation.

---

## Authentication & Security

- **Dual-Token JWT in HTTP-Only Cookies:** Access and refresh tokens are stored in `HttpOnly`, `SameSite` cookies (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`), preventing client-side JavaScript token access.
- **Token Rotation & Revocation:** Refresh tokens are hashed and stored in MongoDB (`RefreshToken`) and rotated on refresh; logout revokes the active refresh token.
- **CSRF & Origin Protection:** State-changing `/api/v1` requests require the `X-Requested-With: XMLHttpRequest` header and validate request `Origin`/`Referer` against `CLIENT_URL` (with strict production enforcement).
- **Input & Abuse Controls:** Zod schema validation on all request bodies, `bcryptjs` password hashing, `helmet` security headers, and `express-rate-limit` on global API and invitation endpoints.
- **Data Isolation:** Authenticated dashboards and personal endpoints query exclusively by the server-verified `req.user.id`; illustrative visitor previews are strictly limited to unauthenticated homepage/demo states.

---

## Installation & Environment Setup

### Prerequisites
- Node.js 18+ and npm 9+
- A MongoDB Atlas cluster (or local MongoDB instance)

### 1. Clone and install dependencies
```bash
git clone <your-repository-url>
cd growMate
npm install
```

### 2. Configure backend environment variables
Copy `server/.env.example` to `server/.env` and fill in your values (never commit `.env` files):

```bash
cp server/.env.example server/.env
```

Required variables in `server/.env`:
| Variable | Description | Example / Default |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `PORT` | Express server port | `5000` |
| `CLIENT_URL` | Frontend origin allowed by CORS & CSRF | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/growmate` |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens (min 16 chars, 32+ recommended) | Strong random string |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens (min 16 chars, 32+ recommended) | Strong random string |
| `ADMIN_EMAILS` | Comma-separated server-side allowlist of admin emails (never exposed to frontend) | `admin@example.com,second@example.com` |

No secrets or database credentials are exposed to the `client/` frontend; Vite proxies `/api` requests to `http://localhost:5000` in development.

---

## Local Development Commands

Run from the repository root (`growMate/`):

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express backend (`:5000`) and Vite frontend (`:5173`) concurrently |
| `npm run build` | Compile TypeScript for `server` and build production bundle for `client` |
| `npm run typecheck` | Run `tsc --noEmit` / `tsc -b --noEmit` across both workspaces |
| `npm run lint` | Run ESLint across both `server` and `client` |
| `npm test` | Run backend Vitest + Supertest integration test suite |
| `npm run seed --workspace=server` | *(Optional)* Seed sample development data |
| `npm run bootstrap-admin --workspace=server -- --email <user-email>` | Promote an existing user to admin locally (requires `tsx` devDependency) |
| `npm run bootstrap-admin:prod --workspace=server -- --email <user-email>` | Promote an existing user to admin in production / Render Shell (`node dist/utils/bootstrapAdmin.js`) |

---

## API Overview

Base URL: `/api/v1` (plus `GET /api/health`)

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me`
- **Users & Profiles:** `GET /users/:id`, `PATCH /users/me`, `GET /users/me/projects`, `GET /users/me/saved-projects`, `POST|DELETE /users/me/saved-projects/:projectId`
- **Collaborator Search:** `GET /collaborators`, `GET /collaborators/:userId`
- **Projects:** `GET /projects`, `GET /projects/:id`, `POST /projects`, `PATCH /projects/:id`, `DELETE /projects/:id`
- **Applications:** `POST /projects/:projectId/applications`, `GET /projects/:projectId/applications`, `GET /applications/me`, `PATCH /applications/:id/review`
- **Invitations:** `POST /invitations`, `GET /invitations/received`, `GET /invitations/sent`, `PATCH /invitations/:id/accept`, `PATCH /invitations/:id/decline`, `PATCH /invitations/:id/withdraw`
- **Workspace:** `GET /projects/:projectId/workspace`, milestones, tasks, resources, updates, and team management endpoints
- **Reviews:** `POST /reviews`, `GET /users/:userId/reviews`, `GET /projects/:projectId/reviews`, `PATCH /reviews/:id/report`
- **Account Deletion & Admin User Management:** `DELETE /users/me` (password-verified self-service deletion), `GET /admin/users`, `GET /admin/users/:userId`, `DELETE /admin/users/:userId` (admin-only)
- **Notifications & Reports:** `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `POST /reports`

---

## Screenshots

> Screenshots will be added prior to final submission.

- `[Placeholder: Homepage & Collaboration Overview]`
- `[Placeholder: Explore Projects & Project Details]`
- `[Placeholder: Find Collaborators & Project Invitation Modal]`
- `[Placeholder: Team Workspace & Milestone Tracking]`

---

## Testing

Backend integration tests run against an isolated in-memory MongoDB instance (`mongodb-memory-server`) using Vitest and Supertest:

```bash
npm test
```

Latest verified test run: **5 test files passed, 12 of 12 tests passed**:
- `src/__tests__/health.test.ts` (2 tests) — API health check
- `src/__tests__/api.test.ts` (3 tests) — CORS/origin validation and end-to-end auth → project → apply → accept → milestones → complete lifecycle
- `src/__tests__/modules.test.ts` (1 test) — Structured role applications, recruitment pause/reopen, tasks, resources, and bookmarks
- `src/__tests__/authIsolation.test.ts` (2 tests) — Empty states for newly registered users, ownership isolation, logout revocation, and login persistence
- `src/__tests__/collaboratorsInvitationsReviews.test.ts` (4 tests) — Multi-keyword skill search, pagination, invitation lifecycle, capacity overflow prevention, completed-project reviews, and genuine rating averages
- `src/__tests__/accountManagement.test.ts` (3 tests) — Admin RBAC, user listing/search, final-admin protection, password-verified self-service deletion, token revocation, ownership transfer, and relationship cleanup
- `src/__tests__/adminAllowlist.test.ts` (3 tests) — `ADMIN_EMAILS` parsing/normalization, disabled auto-promotion without email verification, allowlist-enforced promotion, non-downgrade of existing admins, and privilege-escalation prevention

### Admin Email Allowlist & Promotion Policy
- **Configuring `ADMIN_EMAILS` in Render:** Add `ADMIN_EMAILS` in Render's **Environment** tab as a comma-separated list of normalized emails (e.g., `ADMIN_EMAILS=admin1@example.com,admin2@example.com`). This variable is server-only and never exposed to the React frontend or API responses.
- **Email Verification Limitation:** GrowMate does not currently implement SMTP/OTP email verification. Because email ownership is not verified automatically during signup, **automatic admin promotion on registration or login is intentionally disabled**.
- **Adding an Administrator (Render Shell — Production):**
  1. Ensure the user has already registered an active GrowMate account.
  2. Add their email to `ADMIN_EMAILS` in **Render Dashboard → Environment** (e.g., `ADMIN_EMAILS=musharraf1857@gmail.com,second-admin@gmail.com`) and let Render apply the environment update.
  3. Open **Render Dashboard → Your Backend Service → Shell**.
  4. Run the compiled production bootstrap command (uses Render's existing MongoDB Atlas connection, no local IP whitelisting needed):
     ```bash
     npm run bootstrap-admin:prod --workspace=server -- --email musharraf1857@gmail.com
     ```
  5. When prompted, type `yes` and press Enter.
  6. **Verify:** Log out and log back in on the frontend (or refresh `/api/v1/auth/me`) and confirm **User Management** (`/admin/users`) appears in the navigation bar.
  7. **Adding another administrator:** Add the new email to `ADMIN_EMAILS` in Render, then repeat steps 3–5 for that user's email.
  8. **Security Note:** There is **no public HTTP endpoint** for administrator promotion; promotion can only be performed via the interactive server-side CLI.
- **Removing an Email from `ADMIN_EMAILS`:** Removing an email prevents future promotion via the allowlist, but **does not automatically downgrade** existing administrators (role changes must be intentional).
- **Security Rules:** Public registration and `PATCH /api/v1/users/me` ignore any `role` field; all `/api/v1/admin/*` routes enforce `requireAuth` + `requireAdmin`, block admin self-deletion (`400`), and block deleting the final remaining administrator (`409`).

### Account Deletion & Data Cleanup Policy
- **Transactions:** Account deletion runs inside a Mongoose `ClientSession` transaction in production (`NODE_ENV=production`) and aborts with `503 TRANSACTION_UNAVAILABLE` if transactions are unavailable, ensuring no partial deletions occur. Standalone fallback is strictly isolated to `NODE_ENV=test`.
- **Administrator Bootstrap:** Promote your first administrator safely via `npm run bootstrap-admin --workspace=server -- --email <user-email>` (requires an existing active account and interactive `"yes"` confirmation; never creates accounts or modifies passwords).
- **User Profile & Auth:** Personal fields (`name`, `email`, `bio`, `skills`, `links`, `savedProjectIds`) are anonymized in-place (`accountStatus: 'deleted'`), all refresh tokens are revoked, auth cookies are cleared, and future logins/sessions are rejected.
- **Admin Rules:** Admins cannot delete themselves from the Admin Panel (`400 ADMIN_SELF_DELETE_FORBIDDEN`) and cannot delete the final remaining administrator (`409 LAST_ADMIN_FORBIDDEN`).
- **Project Ownership:** Multi-member projects automatically transfer ownership to the earliest active teammate; solo projects with no other active members block deletion (`409 OWNERSHIP_TRANSFER_REQUIRED`) until resolved so no project is left without a valid owner.
- **Related Records:** Active team memberships are marked `left` and `activeMemberCount` is decremented; pending applications are deleted and pending invitations are withdrawn; assigned milestones and tasks are unassigned while preserving project history; notifications are deleted; historical reviews remain intact with anonymized `"Deleted User"` attribution.

---

## Known Limitations

- **Email Verification & Password Reset:** SMTP-based email verification and automated password-reset emails are deferred in the current MVP.
- **Cross-Origin Cookie Deployment:** Deploying frontend and backend on different top-level domains requires configuring HTTPS, `SameSite=None; Secure`, and `CLIENT_URL` accordingly.
- **No Built-in Real-Time Chat or Video:** Teams coordinate asynchronously via workspace updates, tasks, milestones, and external links (GitHub, Figma, Docs).
- **Client Bundle Size:** Vite production build emits a >500 kB chunk warning (`dist/assets/index-*.js` ~582 kB) due to combining all routes into a single bundle without route-level `React.lazy` splitting.

---

## Future Improvements

- Route-level code splitting for secondary pages to reduce initial JS bundle size.
- Optional SMTP integration for email verification and password reset.
- Richer notification preferences and project activity timelines.
- Optional self-service account deletion UI wired to full data cleanup.

---

## Code0 Development Activities

Code0 development activities are currently **pending** and will be documented here after actual use of the Code0 extension.

---

## Developer Information

- **Project:** GrowMate — Collaborative Project-Building Platform
- **Author:** [Your Name]
- **Context:** Software Engineering Internship Assessment
