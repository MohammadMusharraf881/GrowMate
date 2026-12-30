# 03 — MVP Scope Definition (Refined)

**Document Status:** Simplified MVP Scope  

---

## 1. Scoping Philosophy

Growmate's MVP focuses strictly on the core collaborative project-building loop:
> *Publish a project → discover projects → apply → form a team → track milestones in a shared workspace → showcase completed outcomes.*

---

## 2. MVP Scope (Included in v1.0)

| Domain | Included in MVP |
| :--- | :--- |
| **A. Authentication** | Register, login, logout, HTTP-only cookie JWT + refresh token rotation, CSRF protection, protected routes |
| **B. User Profiles** | Name, avatar URL, bio, skills, interests, experience level, projects created and joined |
| **C. Project Management** | Create, edit, delete project; description, category, required skills, expected duration, team size, status (`open`, `in_progress`, `completed`) |
| **D. Project Discovery** | Browse projects, search by title and description, filter by category and required skills, view project details |
| **E. Applications** | Apply with contribution explanation, view application status, organizer accept/reject, prevent duplicate applications |
| **F. Team Management** | View team members, organizer/member identification, remove members, prevent unauthorized access |
| **G. Project Workspace** | Organizer creates/manages/assigns milestones; members update assigned milestone status (`todo`/`in_progress`/`done`); overall progress indicator |
| **H. Project Showcase** | Mark projects as completed (with outcome summary/links), display completed projects, showcase participation |

---

## 3. Deferred or Excluded Features

To keep the MVP focused, clean, and maintainable:
- ❌ Social media feeds, likes, or follower graphs
- ❌ Advanced messaging / real-time chat
- ❌ Video calling
- ❌ Payments or bounties
- ❌ AI recommendations
- ❌ Skill-credit economies or gamification
- ❌ Complex notification systems or analytics dashboards
- ❌ Job listings, resume tools, or interview preparation
- ❌ Moderation/reporting queues and peer feedback (deferred post-MVP)

