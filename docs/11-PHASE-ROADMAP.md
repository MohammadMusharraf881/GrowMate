# 11 — Phase Roadmap

**Document Status:** Phase 1 — Execution Plan  

---

## Phase Overview

| Phase | Focus | Primary Deliverable |
| :--- | :--- | :--- |
| **Phase 1 (Current)** | Planning, Requirements & Design System | Complete `docs/` suite & resolved `DECISIONS.md` |
| **Phase 2** | Project Setup, Auth & Core Design Tokens | Monorepo/repo scaffold, Express + MongoDB Atlas, Auth cookies, CSS tokens & base UI |
| **Phase 3** | Profiles & Opportunity Discovery | User profiles, Opportunity CRUD, Search, Category & Filter UI |
| **Phase 4** | Applications & Team Formation | Apply/Withdraw flow, Organizer review queue, Atomic acceptance & Team roster |
| **Phase 5** | Project Workspace, Completion & Feedback | Milestones, Progress bar, Async updates, Project completion & Feedback |
| **Phase 6** | Notifications, Safety, Polish & Testing | In-app notifications, Reporting/Moderation, Integration & E2E tests, Accessibility audit |
| **Phase 7** | Deployment & Final Assessment | Production deploy (Frontend + API + Atlas), smoke verification, demo walkthrough |

---

## Detailed Phase Breakdown

### Phase 2: Foundation & Authentication
- Initialize `client/` (React + Vite + TS) and `server/` (Express + TS + Mongoose).
- Implement design tokens (`#F4F3E9`, `#34483B`, `#E5E9DC`, etc.), typography, and base components (Button, Input, Card, Modal, Navbar).
- Implement `/auth/register`, `/login`, `/refresh`, `/logout`, `/me` with HTTP-only cookies and Zod validation.

### Phase 3: Profiles & Opportunities
- Build Profile view/edit pages and `/users/:id` public profiles.
- Build Opportunity creation form, detail page, and Explore page with keyword search + category/commitment/remote filters.

### Phase 4: Applications & Teams
- Build Application submission modal, "My Applications" page (with withdraw), and Organizer "Review Applications" view.
- Implement transactional acceptance, capacity guard, and Team Roster management (remove / leave).

### Phase 5: Project Workspace & Outcomes
- Build private Workspace route with Milestones tab, progress bar, and async Updates feed.
- Implement "Complete Project" flow (outcome summary + links) and post-completion Feedback form.

### Phase 6: Notifications, Safety & QA
- Add in-app Notification bell + dropdown + mark-read endpoints.
- Add Report modal and minimal Admin Moderation queue.
- Run Supertest integration suite, Playwright E2E happy path, and WCAG/reduced-motion audit.

### Phase 7: Deployment & Demo
- Deploy backend, frontend, and MongoDB Atlas production cluster.
- Verify CORS, `Secure` cookies, rate limits, and seed demo data for final presentation.
