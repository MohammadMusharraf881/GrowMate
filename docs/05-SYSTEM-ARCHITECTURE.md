# 05 — System Architecture

**Document Status:** Phase 1 — Technical Architecture Baseline  

---

## 1. High-Level Architecture

Growmate follows a clean **Client–Server REST Architecture** using the MERN stack:

```
┌──────────────────────────────────────────────────────────┐
│                  Client (React + Vite + TS)              │
│  - Route-level Code Splitting                            │
│  - TanStack Query (Server State & Caching)               │
│  - Auth Context (Session Hydration via /auth/me)         │
│  - Design System Tokens & Accessible UI Components       │
└───────────────────────────┬──────────────────────────────┘
                            │ HTTPS / JSON + HttpOnly Cookies
                            ▼
┌──────────────────────────────────────────────────────────┐
│             API Server (Node.js + Express + TS)          │
│  - Helmet, CORS, Rate Limiter, Cookie Parser             │
│  - Zod Request Validation Middleware                     │
│  - Auth & RBAC/Ownership Middleware                      │
│  - Route → Controller → Service → Model Layers           │
└───────────────────────────┬──────────────────────────────┘
                            │ Mongoose ODM (TLS)
                            ▼
┌──────────────────────────────────────────────────────────┐
│                Database (MongoDB Atlas)                  │
│  - Replica Set (supports atomic transactions)            │
│  - Compound & Text Indexes for Discovery                 │
└──────────────────────────────────────────────────────────┘
```

---

## 2. Technology Stack & Rationale

### Frontend: React + Vite + TypeScript
- **Recommendation: TypeScript** over plain JavaScript.
  - *Why:* Growmate has interconnected domain states (`OpportunityStatus`, `ApplicationStatus`, `MilestoneStatus`, `TeamMembership`). TypeScript catches payload mismatches between forms, API responses, and UI state at compile time, improving velocity and refactoring safety.
- **Vite:** Fast HMR, lean production builds, native ESM.
- **Server State:** `@tanstack/react-query` (recommended) for caching, optimistic milestone toggles, pagination, and background revalidation, avoiding boilerplate Redux stores.
- **Routing:** `react-router-dom` with public, auth-only, and member-guarded routes.

### Backend: Node.js + Express.js + TypeScript (Confirmed)
- **Layered Architecture (`routes → controllers → services → models`):**
  - `routes/`: Endpoint definitions & middleware wiring.
  - `controllers/`: HTTP request/response mapping (no business logic).
  - `services/`: Business rules (e.g., atomic application acceptance + capacity check + notification creation, account deletion cleanup).
  - `models/`: Mongoose schemas, hooks, and indexes.
  - `middleware/`: Auth verification, role/membership guards, CSRF/Origin checks, Zod validation, centralized error handler.
  - `validators/`: Shared Zod schemas for request bodies/queries.

### Authentication: Dual-Token JWT in HTTP-Only Cookies
- **Access Token (15m):** Signed JWT in `access_token` (`HttpOnly`, `SameSite=Lax`, `Secure` in prod). Fast stateless verification per request.
- **Refresh Token (7d):** Random/signed token in `refresh_token` (`HttpOnly`, `Path=/api/v1/auth/refresh`), hashed and stored in a `RefreshToken` collection in MongoDB so sessions can be **revoked** on logout, password change, or account suspension.
- **Why not server-side express-session?** Dual-token cookies give stateless speed on 99% of requests while retaining full revocation capability via the refresh token store.

---

## 3. Why MongoDB Atlas? (Benefits & Trade-Offs)

### Why MongoDB Fits Growmate
1. **Natural Document Mapping:** Entities like `User` (arrays of `skills`, `interests`, `portfolioLinks`) and `Opportunity` (`skillsNeeded`, `outcomeLinks`) map directly to JSON documents without join tables.
2. **Schema Evolution:** As Growmate adds category-specific metadata or future modules (e.g., skill-exchange), Mongoose schemas evolve cleanly without rigid SQL migrations.
3. **Built-in Search & Filtering:** MongoDB text indexes + compound indexes (`status`, `category`, `isRemote`, `createdAt`) handle MVP discovery efficiently without standing up Elasticsearch.
4. **Managed Atlas Replica Sets:** Supports multi-document ACID transactions (e.g., accepting an application while incrementing/checking team size).

### Honest Trade-Offs & Mitigations
- **No Native Multi-Collection Joins:** Queries spanning `Application` → `User` → `Opportunity` require `.populate()` or `$lookup`, which can become slow if nested deeply. *Mitigation:* Keep references shallow (1–2 levels) and store lightweight denormalized fields only where justified (e.g., `memberCount` updated inside transactions).
- **Schema Discipline:** Schemaless flexibility can lead to inconsistent data if unchecked. *Mitigation:* Enforce strict Mongoose schemas + Zod request validation at the API boundary.
- **Not the Only Option:** PostgreSQL would also be a strong fit (especially for relational queries and strict foreign keys). MongoDB is chosen here for MERN cohesion, rapid document modeling, and Atlas ease of deployment.

---

## 4. Production Domain Architecture & Cookie Configuration

- **Frontend:** Static build deployed to Vercel / Netlify / Cloudflare Pages.
- **Backend:** Node.js + Express service deployed to Render / Railway / Fly.io.
- **Database:** MongoDB Atlas (M0/M2 cluster for MVP, TLS enforced, IP/VPC restricted).

### Cookie & Domain Strategy
- **Preferred Production Topology (Same-Site Subdomains):** Host frontend on `app.growmate.org` (or `growmate.org`) and API on `api.growmate.org` under a shared parent domain.
  - Cookies use `HttpOnly: true`, `Secure: true`, `SameSite: 'lax'`, `Domain: '.growmate.org'`.
  - Avoids third-party cookie blocking in modern browsers (Safari ITP, Chrome).
- **Cross-Origin Fallback (If Different Root Domains Are Used):** If frontend and backend must live on separate root domains (e.g., `*.vercel.app` and `*.onrender.com`), cookies must use `SameSite: 'none'`, `Secure: true`, paired with strict `CORS` origin allowlisting and CSRF token/Origin header validation (see `09-SECURITY-AND-VALIDATION.md`).
- **Local Development:** Vite dev server proxies `/api` to `http://localhost:5000` (same origin), allowing `SameSite=Lax` without `Secure` over HTTP.
