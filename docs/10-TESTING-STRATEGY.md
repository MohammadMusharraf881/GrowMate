# 10 — Testing Strategy

**Document Status:** Phase 1 — Quality Assurance Plan  

---

## 1. Testing Pyramid & Priorities

Growmate prioritizes **high-confidence integration tests** on backend business rules and **targeted E2E tests** on the critical user journey, rather than chasing 100% coverage on trivial getters.

| Layer | Tools | Priority Focus |
| :--- | :--- | :--- |
| **Backend Unit** | Vitest / Jest | Zod validators, status transition helpers, permission predicates |
| **Backend Integration** | Supertest + MongoDB Memory Server | Auth cookies, RBAC guards, atomic application acceptance, capacity limits, milestone/feedback rules |
| **Frontend Component** | Vitest + React Testing Library | Auth forms, Opportunity filters, Application modal, Milestone toggle, accessibility roles |
| **End-to-End (E2E)** | Playwright | Full happy path across Organizer + Applicant + Workspace + Completion |

---

## 2. Critical Test Scenarios (Must Pass Before Release)

### 2.1 Security & Authorization
- Unauthenticated request to `/opportunities/:id/workspace` returns `401`.
- Non-member user attempting to read/write workspace updates returns `403`.
- Non-organizer attempting to create/edit/delete milestones, accept/reject applications, or complete project returns `403`.
- Team member attempting to update status of a milestone **not** assigned to them returns `403`.
- State-changing request with missing/mismatched `Origin` or CSRF header fails.
- Applicant attempting to apply twice or apply to own project returns `400/409`.

### 2.2 Core Business Logic
- Accepting an application when `activeMemberCount === maxTeamSize` fails cleanly without partial writes.
- Withdrawing a `pending` application succeeds; withdrawing an `accepted` application fails.
- Completing a project sets `completedAt`, locks new applications, and unlocks feedback submission.
- Submitting feedback before `status === 'completed'` returns `400`.
- Public feedback endpoints only return items where `isPublicConsented === true`.
- Self-service account deletion (`DELETE /users/me`) rejects wrong password, revokes refresh tokens, cleans up pending applications/active memberships, and preserves completed project integrity.

### 2.3 End-to-End Smoke Suite (Playwright)
1. **User A** registers, updates profile, and publishes an opportunity.
2. **User B** registers, searches/filters for the opportunity, and submits an application.
3. **User A** views the application and accepts **User B**.
4. **User B** receives notification, enters the workspace, and marks a milestone `done`.
5. **User A** completes the project with an outcome summary; both users submit feedback.
