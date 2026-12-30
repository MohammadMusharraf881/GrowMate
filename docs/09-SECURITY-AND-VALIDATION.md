# 09 — Security & Validation Specification

**Document Status:** Phase 1 — Security Baseline  

---

## 1. Authentication & Cookie Security

- **Password Hashing:** `bcrypt` with cost factor `12` (or `argon2id`). Never log or return `passwordHash`.
- **Cookie Configuration:**
  - `access_token` (15m TTL): `httpOnly: true`, `secure: NODE_ENV === 'production'`, `sameSite: 'lax'` (or `'none'` with `secure: true` only if cross-root-domain deployment is used), `path: '/'`.
  - `refresh_token` (7d TTL): `httpOnly: true`, `secure: NODE_ENV === 'production'`, `sameSite: 'lax'`, `path: '/api/v1/auth/refresh'`.
- **Session Revocation:** Refresh tokens are stored as SHA-256 hashes in `refreshtokens` with rotation on every refresh. Logout, password change, self-service account deletion, or admin suspension revokes active refresh tokens.
- **Re-Authentication for Sensitive Actions:** Changing password or deleting an account (`DELETE /users/me`) requires confirming the user's current password.

---

## 2. Authorization & Access Control (Server-Side)

Every protected endpoint enforces **both** authentication and resource ownership/membership:

1. **Auth Guard (`requireAuth`):** Verifies `access_token` JWT signature, expiration, and checks `user.isSuspended === false`.
2. **Organizer Guard (`requireOrganizer`):** Verifies `opportunity.organizerId.equals(req.user.id)`.
3. **Team Member Guard (`requireMember`):** Verifies an `active` `TeamMembership` exists for `(opportunityId, req.user.id)`.
4. **Admin Guard (`requireAdmin`):** Verifies `req.user.role === 'admin'`.
5. **No Client-Trusted IDs:** `organizerId`, `applicantId`, `authorId`, `fromUserId`, and `reporterId` are always derived from `req.user.id`, never from `req.body`.

---

## 3. Input Validation & Sanitization

- **Schema Validation:** All `req.body`, `req.query`, and `req.params` validated using **Zod** middleware before controllers run.
- **ObjectId Validation:** Reject malformed MongoDB ObjectIds early with `400 BAD_REQUEST` to prevent cast errors.
- **URL Validation:** Portfolio and outcome links must use `http:` or `https:` schemes only (reject `javascript:` or `data:` URIs).
- **NoSQL Injection Prevention:** Reject/strip keys starting with `$` or containing `.` (`express-mongo-sanitize` or Zod strict object schemas).
- **XSS Prevention:** React escapes rendered text by default; backend stores plain text (no raw HTML rendering for descriptions/pitches/updates in MVP).

---

## 4. Rate Limiting & HTTP Hardening

- **Helmet:** Enable `helmet()` for security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, etc.).
- **CORS:** Strict `origin` allowlist (`CLIENT_URL`) with `credentials: true`. Never use `origin: '*'`.
- **Rate Limiting (`express-rate-limit`):**
  - Global API: `100 requests / 15 min` per IP.
  - Auth endpoints (`/login`, `/register`, `/refresh`): `10 requests / 15 min` per IP.
  - Application & Report creation: `20 requests / hour` per user/IP.
- **CSRF Protection (Cookie-Authenticated Requests):**
  - `SameSite=Lax` cookies (default when frontend & API share a parent domain).
  - **Origin / Referer Validation Middleware:** All state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify that the `Origin` (or `Referer`) header matches the configured `CLIENT_URL` allowlist.
  - **Double-Submit / Custom Header Check:** Require a custom non-simple header (e.g., `X-Requested-With: XMLHttpRequest` or a readable `X-CSRF-Token` cookie/header pair) on state-changing requests so cross-origin HTML forms cannot forge requests even if `SameSite=None` is used.
- **Payload Limits:** `express.json({ limit: '100kb' })` to prevent large-body DoS.

---

## 5. Error Handling & Logging

- Centralized error handler returns sanitized messages in production (no stack traces or raw MongoDB duplicate key internals exposed to clients).
- Structured request logging (redacting `password`, `token`, `cookie` headers).
