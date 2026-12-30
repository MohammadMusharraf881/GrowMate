# 07 — API Design (REST v1)

**Document Status:** Refined MVP Endpoint Contract  
**Base URL:** `/api/v1` (plus `GET /api/health`)  

---

## 1. Conventions & Security

- **Response Envelope:**
  - Success: `{ "success": true, "data": ..., "meta"?: { ... } }`
  - Error: `{ "success": false, "error": { "code": "...", "message": "...", "details"?: [...] } }`
- **CSRF Protection:** State-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) require a valid `Origin`/`Referer` (when present) and `X-Requested-With: XMLHttpRequest` header alongside `HttpOnly`, `SameSite=Lax` cookies.
- **Access Levels:** `Public`, `Auth`, `Organizer`, `Member`.

---

## 2. Endpoints by Domain

### 2.1 Auth (`/api/v1/auth`)
| Method | Endpoint | Access | Responsibility |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register user, issue access + refresh cookies |
| `POST` | `/auth/login` | Public | Verify credentials, issue access + refresh cookies |
| `POST` | `/auth/refresh` | Public (Cookie) | Rotate refresh token, issue new access token |
| `POST` | `/auth/logout` | Auth | Revoke refresh token in DB, clear cookies |
| `GET` | `/auth/me` | Auth | Return current authenticated user |

### 2.2 Users & Profiles (`/api/v1/users`)
| Method | Endpoint | Access | Responsibility |
| :--- | :--- | :--- | :--- |
| `GET` | `/users/:id` | Public | View user's public profile + created/joined/completed projects |
| `PATCH` | `/users/me` | Auth | Update own profile (`name`, `avatarUrl`, `bio`, `skills`, `interests`, `experienceLevel`) |
| `GET` | `/users/me/projects` | Auth | List projects user created or joined |

### 2.3 Projects (`/api/v1/projects`)
| Method | Endpoint | Access | Responsibility |
| :--- | :--- | :--- | :--- |
| `GET` | `/projects` | Public | Browse/search/filter (`q`, `category`, `skill`, `status`, `page`, `limit`) |
| `POST` | `/projects` | Auth | Create project + auto-create `organizer` `TeamMembership` |
| `GET` | `/projects/:id` | Public | Get project detail, organizer, and current user's application/membership status |
| `PATCH` | `/projects/:id` | Organizer | Edit project details or mark completed (`status`, `outcomeSummary`, `outcomeUrl`) |
| `DELETE` | `/projects/:id` | Organizer | Delete project and clean up related records |

### 2.4 Applications (`/api/v1/projects/:id/applications` & `/api/v1/applications`)
| Method | Endpoint | Access | Responsibility |
| :--- | :--- | :--- | :--- |
| `POST` | `/projects/:id/applications` | Auth | Apply to join an `open` project (prevents duplicates & self-apply) |
| `GET` | `/projects/:id/applications` | Organizer | List applications for a project |
| `GET` | `/applications/me` | Auth | List current user's submitted applications |
| `PATCH` | `/applications/:appId/review` | Organizer | Accept or reject a `pending` application (`{ decision: 'accepted' \| 'rejected' }`) |

### 2.5 Team & Workspace (`/api/v1/projects/:id/team` & `/milestones`)
| Method | Endpoint | Access | Responsibility |
| :--- | :--- | :--- | :--- |
| `GET` | `/projects/:id/workspace` | Member | Fetch project, active team roster, milestones, and progress percentage |
| `DELETE` | `/projects/:id/team/:userId` | Organizer | Remove a team member (cannot remove organizer) |
| `POST` | `/projects/:id/milestones` | Organizer | Create & optionally assign a milestone |
| `PATCH` | `/projects/:id/milestones/:milestoneId` | Organizer | Edit milestone details or assignee |
| `PATCH` | `/projects/:id/milestones/:milestoneId/status` | Member | Update milestone status (`todo` \| `in_progress` \| `done`) on assigned milestone (or any by organizer) |
| `DELETE` | `/projects/:id/milestones/:milestoneId` | Organizer | Delete a milestone |
