# 12 — Architecture & Product Decisions Log

**Document Status:** Phase 1 — Approved Baseline  

---

## 1. Approved Decisions

### D-01: Full-Stack TypeScript + Layered Express Architecture
- **Decision:** Use **TypeScript** for both the React + Vite frontend and the Express.js backend, following `routes → controllers → services → models`.
- **Reason:** Shared domain enums (`OpportunityStatus`, `ApplicationStatus`, `MilestoneStatus`) and strict API/service typing prevent payload drift and keep business logic cleanly separated from HTTP handling.

### D-02: MongoDB Atlas & Mongoose (Simplified 6-Collection MVP)
- **Decision:** Retain MongoDB Atlas and Mongoose with 6 strictly MVP-justified collections (`users`, `projects`, `applications`, `teammemberships`, `milestones`, `refreshtokens`).
- **Reason:** Aligns with the refined, focused MVP scope (removing notifications, reports, workspace updates, and feedback from v1.0). Keeps schema and codebase lean and interview-ready.

### D-03: Authentication — Dual-Token JWT in HTTP-Only Cookies
- **Decision:** Short-lived `access_token` (15m) + DB-backed rotating, hashed `refresh_token` (7d) in `HttpOnly` cookies with database revocation.
- **Reason:** Protects against XSS token theft while supporting immediate session revocation on logout, password change, account deletion, or suspension.

### D-04: Organizer-Only Milestone Management
- **Decision:** Only the project **organizer** can create, edit, assign, or delete milestones. Team members can view all milestones and update the progress status (`todo`, `in_progress`, `done`) of milestones assigned to them.
- **Reason:** Prevents accidental milestone clutter or deletion by newcomers while keeping progress tracking collaborative.

### D-05: Consent-Gated Public Feedback
- **Decision:** Post-completion feedback is private to the project team by default (`isPublicConsented: false`) and is displayed publicly on user profiles or project showcases **only** when the relevant user grants consent.
- **Reason:** Encourages honest, constructive reflection while respecting participant privacy.

### D-06: Self-Service Account Deletion in MVP
- **Decision:** Include `DELETE /users/me` in MVP, requiring current password confirmation and executing cleanup (token revocation, withdrawing pending applications, leaving active teams, and anonymizing PII while preserving completed project history).
- **Reason:** Essential baseline user control and data hygiene.

### D-07: Email Verification Deferred; Non-Blocking Password Reset Evaluation
- **Decision:** Defer SMTP-based email verification to post-MVP. Authenticated password change is in MVP; a practical password-reset mechanism (e.g., dev/console token or lightweight reset flow) will be evaluated without making external email infrastructure a blocker.
- **Reason:** Keeps Phase 2–6 focused on the core collaboration workflow without third-party SMTP setup friction.

### D-08: Production Domain, Cookie & CSRF Architecture
- **Decision:** Prefer a shared parent domain in production (`app.growmate.org` + `api.growmate.org`) with `SameSite=Lax`, `Secure`, `HttpOnly` cookies (or `SameSite=None; Secure` if cross-root-domain), paired with `Origin`/`Referer` validation and a custom/CSRF header check on state-changing requests.
- **Reason:** Ensures reliable cookie behavior across modern browsers and strong CSRF protection.

### D-09: Async Workspace Updates & Contrast-Safe Design Tokens
- **Decision:** Use lightweight async `WorkspaceUpdate` notes instead of real-time chat, and pair `#879786` (icons/borders) with `#536455` (Deep Muted Sage, >= 4.5:1) for readable secondary text on `#F4F3E9`.

---

## 2. Remaining Pre-Phase 2 Items (Non-Blocking / To Finalize Before Deploy)

1. **Password Reset Mechanism:** Decide during Phase 2 whether to include a console-logged/one-time-token password reset route for local/demo evaluation or keep password change authenticated-only for the assessment.
2. **Production Hosting Pair:** Confirm exact hosting providers (e.g., Vercel + Render) and whether a custom parent domain will be attached before Phase 7 deployment.
