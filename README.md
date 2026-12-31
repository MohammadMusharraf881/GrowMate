# GrowMate — Find your people. Build something real.

GrowMate is a people-powered, project-first collaboration platform built with **MERN + TypeScript** (`MongoDB Atlas`, `Express.js`, `React 19`, `Node.js`, `TypeScript`). It helps people discover real projects, find collaborators with complementary skills, form teams, coordinate execution in a structured workspace, and showcase completed work.

- **Live Deployment:** https://grow-mate-amber.vercel.app
- **Repository:** https://github.com/MohammadMusharraf881/GrowMate

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [How GrowMate Differs](#how-growmate-differs)
3. [How GrowMate Works](#how-growmate-works)
4. [Implemented Features](#implemented-features)
5. [Architecture](#architecture)
6. [Folder Structure](#folder-structure)
7. [MongoDB Data Models](#mongodb-data-models)
8. [Authentication, Security & Account Governance](#authentication-security--account-governance)
9. [Setup & Deployment](#setup--deployment)
10. [API Overview](#api-overview)
11. [Testing](#testing)
12. [Screenshots](#screenshots)
13. [Known Limitations & Future Improvements](#known-limitations--future-improvements)
14. [CodeZero Development Activities](#codezero-development-activities)
15. [Developer Information](#developer-information)

---

## Problem Statement

Many students, developers, designers, researchers, and builders have ideas they want to ship—or skills they want to apply on real work—but struggle to find suitable collaborators. Existing tools each address only one slice of the workflow: finding professional contacts, hosting code, chatting in communities, or tracking tasks once a team already exists.

GrowMate bridges the gap between **finding the right collaborators** and **actually building and completing a project together**.

---

## How GrowMate Differs

GrowMate is designed to **complement** existing specialist tools rather than replace them:

| Platform | Primary Focus | How GrowMate Complements It |
| --- | --- | --- |
| **GitHub** | Code hosting, version control, and developer collaboration | GrowMate focuses on discovering projects and matching people into teams before and alongside coding; teams link their GitHub repositories inside the GrowMate workspace. |
| **LinkedIn** | Professional networking, resumes, and career opportunities | GrowMate focuses on hands-on project collaboration, skill complementarity, and shared deliverables rather than job listings or recruiter feeds. |
| **Discord** | Community chat and voice channels | GrowMate adds structured project discovery, role-based applications, direct invitations, team formation, and milestone progress tracking. |
| **Trello** | Task boards and workflow management | GrowMate starts earlier—helping users discover collaborators and form teams before coordinating tasks, milestones, and external resources. |

---

## How GrowMate Works

```text
Discover projects
  → Find collaborators
    → Apply or invite
      → Form a team
        → Collaborate in a workspace
          → Track milestones and tasks
            → Showcase completed work
```

---

## Implemented Features

All features below are implemented and verified in the codebase:

- **Authentication & Session Security:** Registration, login, logout, HTTP-only cookie JWT access tokens (`15m`), hashed refresh-token rotation (`7d`) with database revocation, CSRF `Origin` + `X-Requested-With` validation, and active-account verification on every authenticated request.
- **User Profiles & Skill-Based Collaborator Discovery (`/collaborators`, `/profile`, `/users/:id`):** Editable profiles with bio, experience level, self-declared skills, interests, preferred roles, availability, and GitHub/Portfolio/LinkedIn links. Multi-keyword, case-insensitive collaborator search with filters (skill, experience, availability, category/interest), sorting (relevance, genuine rating, completed collaborations, recent), and server-side pagination.
- **Project Management & Discovery (`/explore`, `/projects/new`, `/projects/:id`):** Create, edit, pause/reopen recruitment, and delete projects; search and filter by category, required skills, experience level, collaboration type, and status; bookmark/save projects; skill-coverage breakdown showing covered vs. needed skills.
- **Role-Based Applications & Direct Invitations (`/invitations`):** Contributors apply to open roles with relevant skills and contribution notes; organizers accept or reject applications. Project owners can also invite collaborators directly to open roles; recipients accept/decline and senders can withdraw pending invitations with atomic capacity enforcement.
- **Team Membership & Structured Workspace (`/projects/:id/workspace`):** Active team roster, organizer-managed milestones (members update assigned status), task creation/assignment/filtering, shared external resource links (GitHub, Figma, Docs, Demo), team announcements/updates, and live milestone progress percentage.
- **Project Showcase & Peer Reviews (`/showcase`):** Completed projects appear in the public Showcase with outcome summaries and links. Eligible participants on completed projects can submit multi-criteria ratings (overall, communication, reliability, contribution, collaboration) and written reviews, with abuse reporting.
- **Notifications & Safety (`/notifications`):** In-app notification feed for applications, invitations, and membership updates, plus content/user/review reporting.
- **Admin User Management & Self-Service Account Deletion (`/admin/users`, `/settings`):** Role-based Admin Panel with real MongoDB user statistics, searchable/filterable/paginated user table, user detail modal, and safe user deletion; plus a **Danger Zone** in Account Settings requiring password verification, transactional cleanup (`NODE_ENV=production`), multi-member project ownership transfer, solo-project protection, and full token revocation.

---

## Architecture

GrowMate uses an npm workspaces monorepo (`client/` and `server/`) deployed with a **same-origin Vercel rewrite** to Render (`vercel.json` and `client/vercel.json`) so HTTP-only authentication cookies remain first-party:

```mermaid
flowchart LR
  U["Browser (React 19 + Vite 6 + TS)"] -->|"/api/* (Same-Origin)"| V["Vercel Edge Rewrite"]
  V -->|"HTTPS Proxy"| E["Express.js API on Render (/api/v1)"]
  E -->|"Auth / CSRF / Zod / Rate Limit"| C["Controllers → Services"]
  C -->|"Mongoose ODM"| M[("MongoDB Atlas")]
```

### Technology Stack

- **Frontend (`client/`):** React 19, TypeScript, Vite 6, React Router v7, Framer Motion, Lucide React
- **Backend (`server/`):** Node.js, Express.js, TypeScript, Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, Helmet, CORS, `express-rate-limit`, `cookie-parser`
- **Database & Testing:** MongoDB Atlas, Vitest, Supertest, `mongodb-memory-server`

---

## Folder Structure

```text
growMate/
├── client/
│   ├── src/
│   │   ├── components/       # InviteToProjectModal, Modal, ProjectCard, StatusBadge, TagInput, etc.
│   │   ├── context/          # AuthContext (loading | authenticated | unauthenticated)
│   │   ├── hooks/            # useAuth
│   │   ├── layouts/          # MainLayout (navigation, mobile menu, footer)
│   │   ├── pages/            # Home, Explore, Collaborators, Invitations, Workspace, AdminUsers, Settings, etc.
│   │   ├── services/         # Fetch API client with automatic 401 token refresh
│   │   ├── styles/           # Pale Sage + Ivory + Forest Sage tokens & global styles
│   │   └── types/            # Shared TypeScript interfaces
│   ├── vercel.json           # Frontend-only Vercel rewrite & SPA fallback
│   └── vite.config.ts        # Local dev proxy (/api -> localhost:5000)
├── server/
│   ├── src/
│   │   ├── config/           # Zod env validation, MongoDB connection, CORS origin rules
│   │   ├── controllers/      # HTTP handlers
│   │   ├── middleware/       # requireAuth, requireAdmin, csrfProtection, validateBody, errorHandler
│   │   ├── models/           # 13 Mongoose schemas & indexes
│   │   ├── routes/           # Express routers (/api/v1/*)
│   │   ├── services/         # Business rules, transactions, allowlist, cleanup
│   │   ├── utils/            # AppError, JWT helpers, ObjectId checks, seed, bootstrapAdmin
│   │   ├── validators/       # Zod schemas
│   │   └── __tests__/        # Vitest + Supertest integration tests
│   └── .env.example
├── docs/                     # Planning, architecture, design system & CODE0_REPORT.md
├── package.json              # Root npm workspaces & scripts
├── vercel.json               # Root monorepo Vercel config (outputDirectory: client/dist)
└── README.md
```

---

## MongoDB Data Models

GrowMate defines 13 Mongoose models in `server/src/models/`:

| Model | Purpose |
| --- | --- |
| `User` | Profile, skills, interests, `role` (`user \| admin`), `accountStatus` (`active \| suspended \| deleted`), saved projects |
| `Project` | Project metadata, required skills/roles, `teamSize`, `activeMemberCount`, `recruitmentStatus`, `status` |
| `Application` | Role applications with unique `(projectId, applicantId)` index |
| `Invitation` | Direct project invitations with partial unique pending index on `(projectId, inviteeId)` and expiration |
| `TeamMembership` | Active/historical project roles with unique `(projectId, userId)` index |
| `Milestone` | Organizer-created milestones with optional member assignee |
| `Task` | Workspace tasks with priority, status, due date, and assignee |
| `ProjectResource` | External tool links (`github`, `figma`, `docs`, `demo`, `other`) |
| `ProjectUpdate` | Team announcements and progress notes |
| `Review` | Completed-project multi-criteria peer reviews with unique `(projectId, reviewerId, revieweeId)` index |
| `Notification` | User notification feed with deduplication keys |
| `Report` | Moderation reports for projects and users |
| `RefreshToken` | SHA-256 hashed refresh tokens with TTL expiration and revocation tracking |

---

## Authentication, Security & Account Governance

- **Cookies & CSRF:** Access and refresh tokens are issued in `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies. State-changing `/api/v1` requests require `X-Requested-With: XMLHttpRequest` and an allowed `Origin` matching `CLIENT_URL`.
- **Admin Email Allowlist (`ADMIN_EMAILS`):**
  - Configured privately on the server (e.g., in Render's Environment tab: `ADMIN_EMAILS=admin1@example.com,admin2@example.com`). Never exposed to the frontend.
  - Because GrowMate does not yet implement email verification, **automatic promotion on registration or login is intentionally disabled**.
  - Removing an email from `ADMIN_EMAILS` does **not** automatically downgrade existing administrators.
  - There is **no public HTTP endpoint** for administrator promotion; promotion is performed exclusively via the interactive CLI (`bootstrapAdmin.ts`), which enforces `ADMIN_EMAILS`, requires explicit `"yes"` confirmation, never creates accounts or modifies passwords, and logs `[ADMIN_AUDIT]` entries.
- **Account Deletion & Data Retention:**
  - Production deletions (`NODE_ENV=production`) run inside a MongoDB Atlas `ClientSession` transaction and abort (`503 TRANSACTION_UNAVAILABLE`) if transactions are unavailable—preventing partial deletions.
  - Multi-member projects owned by the user automatically transfer ownership to the earliest active teammate; solo projects block deletion (`409 OWNERSHIP_TRANSFER_REQUIRED`) until resolved.
  - User personal fields are anonymized in-place (`accountStatus: 'deleted'`), refresh tokens are revoked, cookies are cleared, pending applications/invitations are cleaned up, tasks/milestones are unassigned, and historical reviews remain intact with `"Deleted User"` attribution.
  - Admins cannot delete themselves via `/api/v1/admin/users/:userId` (`400`) and cannot delete the final remaining administrator (`409`).

---

## Setup & Deployment

### Prerequisites
- Node.js 18+ and npm 9+
- MongoDB Atlas cluster

### Local Development
1. Install dependencies from the repository root:
   ```bash
   npm install
   ```
2. Configure `server/.env` from `server/.env.example`:
   ```bash
   cp server/.env.example server/.env
   ```
   | Variable | Description | Example / Default |
   | --- | --- | --- |
   | `NODE_ENV` | `development`, `test`, or `production` | `development` |
   | `PORT` | Express port | `5000` |
   | `CLIENT_URL` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
   | `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/growmate` |
   | `JWT_ACCESS_SECRET` | Access token secret (min 16 chars) | Strong random string |
   | `JWT_REFRESH_SECRET` | Refresh token secret (min 16 chars) | Strong random string |
   | `ADMIN_EMAILS` | Server-side admin email allowlist | `admin@example.com,second@example.com` |
3. Start backend (`:5000`) and frontend (`:5173`) concurrently:
   ```bash
   npm run dev
   ```

### Root Workspace Scripts
| Command | Purpose |
| --- | --- |
| `npm run dev` | Run server and client together |
| `npm run build` | Build server (`tsc -p tsconfig.json`) and client (`tsc -b && vite build`) |
| `npm run typecheck` | Typecheck both `server` and `client` |
| `npm run lint` | Run ESLint across both `server` and `client` |
| `npm test` | Run backend Vitest + Supertest integration suite |
| `npm run bootstrap-admin:prod --workspace=server -- --email <email>` | Promote an allowlisted active user to admin in Render Shell |

### Production Deployment (Vercel + Render)
- **Render (Backend):** Build command `npm ci && npm run build --workspace=server`, start command `npm run start --workspace=server`, with `NODE_ENV=production`, `CLIENT_URL=https://grow-mate-amber.vercel.app`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `ADMIN_EMAILS`.
- **Vercel (Frontend):** Proxies `/api/:path*` to the Render backend via `vercel.json` / `client/vercel.json` and falls back other routes to `/index.html`.
- **Promoting an Admin in Render Shell:** Open **Render Dashboard → Backend Service → Shell** and run:
  ```bash
  npm run bootstrap-admin:prod --workspace=server -- --email <allowlisted-user-email>
  ```
  Confirm with `yes`, then log out and back in on the frontend to access `/admin/users`.

---

## API Overview

Base path: `/api/v1` (plus `GET /api/health`)

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me`
- **Users:** `GET /users/:id`, `PATCH /users/me`, `DELETE /users/me`, `GET /users/me/projects`, `GET /users/me/saved-projects`, `POST|DELETE /users/me/saved-projects/:projectId`
- **Collaborators:** `GET /collaborators`, `GET /collaborators/:userId`
- **Projects:** `GET /projects`, `GET /projects/:id`, `POST /projects`, `PATCH /projects/:id`, `DELETE /projects/:id`
- **Applications:** `POST /projects/:projectId/applications`, `GET /projects/:projectId/applications`, `GET /applications/me`, `PATCH /applications/:id/review`
- **Invitations:** `POST /invitations`, `GET /invitations/received`, `GET /invitations/sent`, `PATCH /invitations/:id/accept`, `PATCH /invitations/:id/decline`, `PATCH /invitations/:id/withdraw`
- **Workspace:** `GET /projects/:projectId/workspace`, milestones, tasks, resources, updates, and team endpoints
- **Reviews:** `POST /reviews`, `GET /users/:userId/reviews`, `GET /projects/:projectId/reviews`, `PATCH /reviews/:id/report`
- **Admin:** `GET /admin/users`, `GET /admin/users/:userId`, `DELETE /admin/users/:userId`
- **Notifications & Reports:** `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `POST /reports`

---

## Testing

Automated backend tests run against an isolated in-memory MongoDB instance (`mongodb-memory-server`) using Vitest and Supertest:

```bash
npm test
```

Latest verified run: **7 test files passed, 19 of 19 tests passed**:
- `server/src/__tests__/health.test.ts` (2 tests) — API health check and 404 handling
- `server/src/__tests__/api.test.ts` (3 tests) — Origin/CSRF enforcement and full auth → project → apply → accept → milestones → complete lifecycle
- `server/src/__tests__/modules.test.ts` (1 test) — Structured role applications, recruitment pause/reopen, tasks, resources, and bookmarks
- `server/src/__tests__/authIsolation.test.ts` (2 tests) — Empty states for new users, data isolation, logout revocation, and login persistence
- `server/src/__tests__/collaboratorsInvitationsReviews.test.ts` (4 tests) — Multi-keyword skill search, pagination, invitation lifecycle, capacity enforcement, and completed-project peer reviews
- `server/src/__tests__/accountManagement.test.ts` (3 tests) — Admin RBAC, search/list, final-admin protection, admin self-delete block, production transaction abort on standalone topology, concurrent deletion safety, password verification, and ownership transfer
- `server/src/__tests__/adminAllowlist.test.ts` (4 tests) — `ADMIN_EMAILS` parsing, disabled auto-promotion without email verification, allowlist-enforced CLI promotion, non-downgrade of existing admins, and privilege-escalation prevention

---

## Screenshots

> Screenshots are pending final capture and will be added prior to submission.

- `[Placeholder: Homepage & Collaboration Overview]`
- `[Placeholder: Explore Projects & Project Details]`
- `[Placeholder: Find Collaborators & Project Invitation Modal]`
- `[Placeholder: Team Workspace & Milestone Tracking]`
- `[Placeholder: Admin User Management & Account Settings Danger Zone]`

---

## Known Limitations & Future Improvements

- **Email Verification & Password Reset:** SMTP-based email verification and automated password-reset flows are not yet implemented; consequently, automatic admin promotion via `ADMIN_EMAILS` remains disabled.
- **No Built-In Real-Time Chat or Video:** Teams coordinate asynchronously via workspace updates, tasks, milestones, and external tool links (GitHub, Figma, Docs).
- **Frontend Unit Tests:** Automated tests currently cover the backend API and database workflows; no React Testing Library / Vitest frontend test suite is configured yet.
- **Client Bundle Splitting:** Vite builds the client routes into a single bundle (`~598 kB` minified) and would benefit from route-level `React.lazy` code splitting in the future.

---

## CodeZero Development Activities

CodeZero is installed and authenticated in VS Code, but repository indexing has been slow and `Graph` and `Functions` analyses have not yet completed. Full details, planned engineering activities, and independent verification methods are documented honestly in [docs/CODE0_REPORT.md](docs/CODE0_REPORT.md).

---

## Developer Information

- **Developer:** `[Your Name]`
- **Assessment Context:** Software Developer Internship Assessment — Frigga Cloud Labs
- **Repository:** https://github.com/MohammadMusharraf881/GrowMate
- **Live URL:** https://grow-mate-amber.vercel.app
