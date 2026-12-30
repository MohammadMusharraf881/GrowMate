# 06 — Database Design (MongoDB & Mongoose)

**Document Status:** Refined MVP Schema Specification  

---

## 1. Entity-Relationship Overview

```
User 1 ──── * Project (as organizerId)
User 1 ──── * Application (as applicantId)
Project 1 ──── * Application
Project 1 ──── * TeamMembership * ──── 1 User
Project 1 ──── * Milestone
User 1 ──── * RefreshToken
```

---

## 2. Collection Schemas (6 MVP Collections)

### 2.1 `users`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, 2–80 chars |
| `email` | String | Required, unique, lowercase, trimmed |
| `passwordHash` | String | Required, `select: false` |
| `avatarUrl` | String | Optional, validated URL |
| `bio` | String | Optional, max 500 chars |
| `experienceLevel` | Enum | `'beginner' \| 'intermediate' \| 'advanced'`, default `'beginner'` |
| `skills` | `[String]` | Normalized trimmed tags, max 20 |
| `interests` | `[String]` | Max 20 |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

**Indexes:** `{ email: 1 }` (unique), `{ skills: 1 }`.

---

### 2.2 `projects`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `organizerId` | ObjectId (ref `User`) | Required, immutable |
| `title` | String | Required, 5–120 chars |
| `description` | String | Required, 20–5000 chars |
| `category` | Enum | `'technology' \| 'creative' \| 'business' \| 'community' \| 'research' \| 'hobby'` |
| `requiredSkills` | `[String]` | Max 15 tags |
| `expectedDuration` | String | Required, e.g. `"4 weeks"`, max 60 chars |
| `teamSize` | Number | Integer, min 2, max 20 |
| `activeMemberCount` | Number | Default 1 (organizer), updated atomically |
| `status` | Enum | `'open' \| 'in_progress' \| 'completed'`, default `'open'` |
| `outcomeSummary` | String | Optional, max 2000 chars (set on completion) |
| `outcomeUrl` | String | Optional validated HTTP/HTTPS URL (demo/repo/showcase) |
| `completedAt` | Date | Set when status transitions to `'completed'` |
| `createdAt`, `updatedAt` | Date | Timestamps |

**Indexes:**
- `{ status: 1, category: 1, createdAt: -1 }`
- `{ organizerId: 1, status: 1 }`
- `{ requiredSkills: 1 }`
- Text index: `{ title: 'text', description: 'text', requiredSkills: 'text' }`

---

### 2.3 `applications`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `projectId` | ObjectId (ref `Project`) | Required |
| `applicantId` | ObjectId (ref `User`) | Required |
| `contributionNote` | String | Required, 15–1500 chars (explains skills & intended contribution) |
| `status` | Enum | `'pending' \| 'accepted' \| 'rejected'`, default `'pending'` |
| `reviewedAt` | Date | Optional |
| `createdAt`, `updatedAt` | Date | Timestamps |

**Indexes:**
- `{ projectId: 1, applicantId: 1 }` (unique — prevents duplicate applications)
- `{ projectId: 1, status: 1, createdAt: -1 }`
- `{ applicantId: 1, status: 1, createdAt: -1 }`

---

### 2.4 `teammemberships`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `projectId` | ObjectId (ref `Project`) | Required |
| `userId` | ObjectId (ref `User`) | Required |
| `role` | Enum | `'organizer' \| 'member'` |
| `status` | Enum | `'active' \| 'removed' \| 'left'`, default `'active'` |
| `joinedAt` | Date | Default `Date.now` |

**Indexes:**
- `{ projectId: 1, userId: 1 }` (unique)
- `{ userId: 1, status: 1 }`

---

### 2.5 `milestones`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `projectId` | ObjectId (ref `Project`) | Required |
| `title` | String | Required, 3–140 chars |
| `description` | String | Optional, max 1000 chars |
| `status` | Enum | `'todo' \| 'in_progress' \| 'done'`, default `'todo'` |
| `assigneeId` | ObjectId (ref `User`) | Optional (must be active team member) |
| `dueDate` | Date | Optional |
| `completedAt` | Date | Set when `status === 'done'` |
| `createdBy` | ObjectId (ref `User`) | Required (organizer) |
| `createdAt`, `updatedAt` | Date | Timestamps |

**Indexes:** `{ projectId: 1, createdAt: 1 }`.

---

### 2.6 `refreshtokens`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId (ref `User`) | Required |
| `tokenHash` | String | Required, SHA-256 hash of refresh token |
| `expiresAt` | Date | Required (TTL index) |
| `revokedAt` | Date | Optional |

**Indexes:** `{ expiresAt: 1 }` (TTL `expireAfterSeconds: 0`), `{ tokenHash: 1 }`.

---

## 3. Data Integrity Rules
1. **Atomic Application Acceptance:** Accepting an application verifies `activeMemberCount < teamSize`, updates `Application.status = 'accepted'`, creates/activates `TeamMembership`, and increments `Project.activeMemberCount`.
2. **Member Removal:** Organizer removing a member sets `TeamMembership.status = 'removed'`, decrements `activeMemberCount`, and unassigns the member from incomplete milestones.
3. **Project Deletion:** Deleting a project removes its associated applications, memberships, and milestones cleanly.
