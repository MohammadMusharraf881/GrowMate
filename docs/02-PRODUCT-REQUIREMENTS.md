# 02 — Product Requirements Document (PRD)

**Document Status:** Phase 1 — Baseline Requirements  
**Scope:** MVP Functional & Non-Functional Requirements  

---

## 1. Actors & Dynamic Roles

Growmate uses **context-based roles** rather than permanent account types:

1. **Guest (Unauthenticated Visitor):** Can view landing page, browse/search public open opportunities, and view public opportunity summaries. Cannot apply, publish, or access workspaces.
2. **Authenticated User:** Any registered user. Can manage their profile, browse/apply to opportunities, and create opportunities.
3. **Organizer (Context-Specific):** The user who created a specific opportunity. Controls opportunity lifecycle, reviews applications, manages team members, and marks the project completed.
4. **Team Member (Context-Specific):** A user whose application to an opportunity was accepted. Can view the project workspace, update assigned/team milestones, post workspace updates, and leave feedback upon completion.
5. **Platform Moderator / Admin (Internal Role):** Reviews user-submitted safety reports and can suspend abusive accounts or hide/remove violating opportunities.

---

## 2. Functional Requirements

### FR-1: Authentication & Account Management
- **FR-1.1:** Users can register with name, email, and password.
- **FR-1.2:** Users can log in and log out securely using HTTP-only cookie sessions.
- **FR-1.3:** Users can view and update their account basics and change their password.
- **FR-1.4:** Protected routes enforce authentication on both client (route guards) and server (auth middleware).
- **FR-1.5:** Authenticated users can delete their own account (self-service) after confirming their current password, triggering defined data-cleanup rules.

### FR-2: User Profiles
- **FR-2.1:** Every user has a profile displaying name, bio, location (optional), skills, interests, and external portfolio/social links (up to 5).
- **FR-2.2:** Users can edit their own profile at any time.
- **FR-2.3:** Other authenticated users (especially organizers reviewing applications and teammates) can view a user's public profile, including completed Growmate projects.

### FR-3: Opportunity Creation & Management
- **FR-3.1:** Any authenticated user can create an opportunity with:
  - Title, short summary, detailed description
  - Category (one of the 6 defined categories)
  - Skills needed (tags)
  - Commitment level (`casual`, `part_time`, `dedicated`)
  - Estimated duration (e.g., "2 weeks", "3 months")
  - Max team size (e.g., 2–20)
  - Remote flag and optional location
- **FR-3.2:** Organizers can edit opportunity details while the opportunity is `open` or `in_progress`.
- **FR-3.3:** Organizers can transition opportunity status:
  - `open` → `in_progress` (team formed / actively building)
  - `open` / `in_progress` → `closed` (cancelled or no longer accepting)
  - `open` / `in_progress` → `completed` (requires an outcome summary)
- **FR-3.4:** Organizers are automatically added as the initial `organizer` member of the project's team.

### FR-4: Discovery, Search & Filtering
- **FR-4.1:** Users can browse opportunities with pagination.
- **FR-4.2:** Users can search opportunities by keyword (matching title, summary, and skills).
- **FR-4.3:** Users can filter by category, status (`open` default, or `completed` showcase), commitment level, and remote/location.
- **FR-4.4:** Users can sort opportunities (e.g., Newest, Most Needed / Spots Available).

### FR-5: Applications & Team Formation
- **FR-5.1:** Authenticated users can apply to an `open` opportunity (provided they are not the organizer, not already a team member, and have not already applied).
- **FR-5.2:** An application requires a pitch ("How I can contribute"), relevant skills, and availability.
- **FR-5.3:** Applicants can view their submitted applications and withdraw a `pending` application.
- **FR-5.4:** Organizers can view all applications for their opportunities, inspect applicant profiles, and **accept** or **reject** pending applications (with an optional note).
- **FR-5.5:** Accepting an application atomically creates an active `TeamMembership` (if team capacity is not exceeded) and notifies the applicant.

### FR-6: Team Member Management
- **FR-6.1:** Team members and organizers can view the current team roster.
- **FR-6.2:** Organizers can remove an active team member (with reason/confirmation).
- **FR-6.3:** A team member (non-organizer) can voluntarily leave a project.

### FR-7: Project Workspace & Milestones
- **FR-7.1:** Only active team members (including the organizer) can access a project's private workspace.
- **FR-7.2:** Only the project organizer can create, edit, assign, reorder, or delete milestones (with title, description, optional due date, and optional assignees from the team).
- **FR-7.3:** Team members can view all milestones and update the progress status (`todo` → `in_progress` → `done`) of milestones assigned to them (the organizer can update any milestone).
- **FR-7.4:** The workspace displays an overall progress indicator derived from milestone completion (`done / total`).
- **FR-7.5:** Team members can post lightweight async workspace updates (text notes optionally linked to a milestone) to coordinate without external chat.

### FR-8: Project Completion & Feedback
- **FR-8.1:** Only the organizer can mark a project as `completed`, providing an outcome summary and optional outcome links (e.g., GitHub repo, live demo, article, gallery).
- **FR-8.2:** Once a project is `completed`, active participants (organizer and team members) can submit structured feedback (rating + short reflection) for the project/teammates.
- **FR-8.3:** Completed projects can be viewed as public showcase items (workspace internal notes remain private). Feedback is only displayed publicly on user profiles or project showcases when the relevant user explicitly grants consent.

### FR-9: Notifications & Safety / Reporting
- **FR-9.1:** Users receive in-app notifications for key events (new application, application accepted/rejected, project completed, removed from team).
- **FR-9.2:** Users can report an opportunity, user profile, or feedback entry for spam, harassment, or misleading content.
- **FR-9.3:** Platform admins can review open reports and take moderation action.

---

## 3. Non-Functional Requirements

- **NFR-1 Performance:** Core API reads (discovery, profile, workspace) should respond in < 300ms p95 under normal load; frontend initial bundle should be code-split by route.
- **NFR-2 Security:** Passwords hashed with `bcrypt` (cost >= 10) or `argon2`; auth tokens stored exclusively in `HttpOnly`, `Secure` (prod), `SameSite=Lax` cookies; strict server-side RBAC/ownership checks on every endpoint.
- **NFR-3 Accessibility:** WCAG 2.1 AA contrast compliance (minimum 4.5:1 for normal text), keyboard navigability, semantic HTML, and `prefers-reduced-motion` support.
- **NFR-4 Responsiveness:** Full usability across mobile (360px+), tablet (768px+), and desktop (1280px+) viewports.
- **NFR-5 Maintainability:** Clean separation of concerns (routes → controllers → services → models), centralized validation schemas, and consistent error envelope.

---

## 4. Key Business Rules

1. **No Permanent Roles:** Any user can simultaneously be an organizer of Project A and a team member of Project B.
2. **Capacity Guard:** An organizer cannot accept more applicants than `maxTeamSize` (unless they first increase `maxTeamSize`).
3. **One Active Application Rule:** A user cannot submit duplicate applications to the same opportunity.
4. **Workspace Privacy:** Non-members cannot read or write milestones or workspace updates.
5. **Completion Lock:** Once `completed`, no new applications are accepted and milestone editing is frozen; feedback opens.
6. **Self-Application Block:** An organizer cannot apply to their own opportunity.
