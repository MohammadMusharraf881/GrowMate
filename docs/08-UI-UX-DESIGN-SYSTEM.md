# 08 — UI/UX Design System: Growmate

**Document Status:** Phase 1 — Visual Identity & Motion Specification  
**Design Direction:** Pale Sage Ivory + Muted Forest Sage  
**Note:** Phase 1 documents the system only; implementation begins in Phase 2+.

---

## 1. Design Philosophy

Growmate should feel **calm, organic, welcoming, and intentional**—like a quiet studio where people gather to build meaningful things.

- **Do:** Warm neutral surfaces, generous whitespace, crisp typography, subtle borders, purposeful motion.
- **Avoid:** Blue-purple SaaS gradients, heavy drop shadows, excessive glassmorphism, overly pill-rounded containers everywhere, competing neon accents, or cluttered enterprise dashboards.

---

## 2. Color System & Contrast Rules

### 2.1 Core Brand Palette
| Token | Name | Hex | Role & Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | Pale Sage Ivory | `#F4F3E9` | Primary page background across all routes |
| `--text-primary` | Forest Sage | `#34483B` | Headings, primary body text, primary CTA buttons |
| `--text-muted-ui` | Muted Sage | `#879786` | Decorative icons, subtle dividers, placeholder hints, inactive borders |
| `--surface-soft` | Soft Sage | `#E5E9DC` | Cards, section containers, filter bars, secondary button fills |
| `--accent-warm` | Warm Sand | `#D6A77A` | Sparingly used for highlights, featured badges, active progress accents |
| `--surface-elevated` | Elevated White | `#FFFFFF` | Modals, dropdowns, active form inputs, focused/selected cards |

### 2.2 Accessibility & Contrast Refinements
- `#34483B` on `#F4F3E9` = **~8.6:1** (Passes WCAG AAA).
- `#34483B` on `#E5E9DC` = **~7.5:1** (Passes WCAG AAA).
- **Important Contrast Rule:** `#879786` (Muted Sage) on `#F4F3E9` is **~2.6:1**, which fails WCAG AA (4.5:1) for readable body text. Therefore:
  - Keep `#879786` strictly for **non-text UI** (decorative icons, borders, dividers).
  - Introduce `--text-secondary: #536455` (Deep Muted Sage, **~5.4:1** on `#F4F3E9` and **~4.8:1** on `#E5E9DC`) for all readable secondary copy, timestamps, and helper labels.

### 2.3 Semantic & Interactive Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--primary-hover` | `#28392E` | Hover state for Forest Sage primary buttons |
| `--border-subtle` | `#D4DACB` | 1px card & input borders |
| `--status-success` | `#2E6F4E` | Accepted, completed, milestone done (bg tint `#E3EFE8`) |
| `--status-warning` | `#A86D2E` | Pending review, in-progress highlight (bg tint `#F6ECE0`) |
| `--status-error` | `#B2443E` | Validation errors, destructive actions (bg tint `#F7E6E5`) |
| `--status-info` | `#46687A` | Informational notices (bg tint `#E6EEF2`) |
| `--focus-ring` | `#34483B` | 2px outline with 2px offset on keyboard focus |

---

## 3. Typography System

### 3.1 Font Families (Google Fonts + System Fallbacks)
- **Headings (`--font-heading`):** `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`
- **Body & UI (`--font-body`):** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`

### 3.2 Type Scale & Hierarchy
| Role | Size / Line-Height | Weight | Tracking |
| :--- | :--- | :--- | :--- |
| Display / Hero (`h1`) | `2.5rem` (40px) / `1.15` | `700` | `-0.02em` |
| Page Title (`h1`) | `1.875rem` (30px) / `1.2` | `700` | `-0.015em` |
| Section Heading (`h2`) | `1.375rem` (22px) / `1.3` | `600` | `-0.01em` |
| Card / Subheading (`h3`) | `1.125rem` (18px) / `1.35` | `600` | `0` |
| Body Default | `1rem` (16px) / `1.6` | `400` | `0` |
| Body Compact / Meta | `0.875rem` (14px) / `1.5` | `400`–`500` | `0` |
| Button Label | `0.875rem` (14px) / `1` | `600` | `0.01em` |
| Micro Badge / Tag | `0.75rem` (12px) / `1.2` | `500` | `0.02em` |

---

## 4. Layout, Spacing & Elevation

- **Spacing Scale:** 4px base unit (`4, 8, 12, 16, 24, 32, 48, 64px`).
- **Max Content Width:** `1200px` centered with `16px` (mobile) / `24px` (tablet) / `32px` (desktop) horizontal gutters.
- **Border Radius:** Restrained and consistent:
  - Inputs & Buttons: `8px`
  - Cards & Panels: `12px`
  - Modals: `16px`
  - Skill/Status Badges: `6px` or `9999px` (pills only for small status tags)
- **Elevation:** Prefer `1px solid var(--border-subtle)` + surface contrast (`#E5E9DC` or `#FFFFFF` on `#F4F3E9`) over heavy shadows. Reserve soft shadow `0 8px 24px rgba(52, 72, 59, 0.08)` strictly for modals, popovers, and dropdowns.

---

## 5. Core UI Components

1. **Buttons:**
   - *Primary:* `#34483B` fill, `#F4F3E9` text, `8px` radius, `40px` height.
   - *Secondary:* `#E5E9DC` fill, `#34483B` text, `1px solid #D4DACB`.
   - *Ghost:* Transparent fill, `#34483B` text, `#E5E9DC` hover fill.
   - *Destructive:* `#B2443E` fill or outlined ghost for remove/delete actions (always paired with confirmation).
2. **Cards (Opportunity / Project):**
   - `#E5E9DC` or `#FFFFFF` surface with `1px solid #D4DACB`, `20px`–`24px` padding.
   - Clear hierarchy: Category tag → Title → 2-line summary → Skills (max 3–4 visible + `+N`) → Footer meta (team spots, commitment, remote).
3. **Navigation:**
   - Sticky top bar (`64px` height, `#F4F3E9/95` with subtle bottom border `#D4DACB`).
   - Left: Growmate wordmark + leaf/sprout mark. Center/Left: `Explore`, `My Projects`, `Applications`. Right: `+ Start Project`, Notification bell, User avatar menu. Mobile: clean slide-over drawer.
4. **Forms & Inputs:**
   - `#FFFFFF` background, `1px solid #D4DACB`, `8px` radius, `42px` height.
   - Labels always visible above inputs (never placeholder-only). Inline error text in `#B2443E` below field.
5. **Modals:**
   - `#FFFFFF` surface, `16px` radius, `rgba(52, 72, 59, 0.35)` backdrop, `Escape` & focus-trap support.
6. **Badges:**
   - Compact semantic pills (`Open`, `In Progress`, `Completed`, `Pending`, `Accepted`). Use Warm Sand `#D6A77A` sparingly for featured/category highlights.
7. **Tabs:**
   - Clean underline indicator (`2px solid #34483B`) on workspace (`Milestones` | `Updates` | `Team` | `Details`) and dashboard views.
8. **Search Bar:**
   - Elevated `#FFFFFF` input with leading search icon (`#879786`), clear button, and paired filter chips/dropdowns below or inline.
9. **Empty States:**
   - Soft Sage container (`#E5E9DC`), simple line illustration/icon, clear explanation, and 1 primary CTA (e.g., *"No milestones yet — add your first step"*).
10. **Loading States:**
    - Warm Soft Sage (`#E5E9DC` → `#ECEFE4`) shimmer skeletons matching card/list geometry; subtle inline spinner only inside buttons during submission.
11. **Error States:**
    - *Inline Form Errors:* `#B2443E` border on the input + concise helper message directly below the field (`role="alert"`).
    - *Page / Data Fetch Errors:* Soft `#F7E6E5` banner with `1px solid #B2443E/30` border, clear plain-language explanation, and a single **"Try Again"** secondary button.
12. **Success States:**
    - *Action Feedback:* Non-intrusive bottom-right toast (`#FFFFFF` surface, `#2E6F4E` left accent bar, auto-dismiss 4s) for actions like *"Application submitted"* or *"Milestone completed"*.
    - *Flow Completion:* Calm `#E3EFE8` confirmation banner with next-step link (e.g., *"Project marked complete — invite your team to share feedback"*).
13. **Notifications:**
    - Bell icon with small Warm Sand (`#D6A77A`) unread dot/count; dropdown panel on `#FFFFFF` showing recent events with unread tint.
14. **Progress Indicators:**
    - Workspace milestone bar: `#E5E9DC` track, `#34483B` (or `#D6A77A` highlight at 100%) fill, displaying `X of Y milestones completed (Z%)`.

---

## 6. Responsive Behavior

- **Mobile (`< 640px`):** Single-column cards, stacked workspace tabs, full-width primary CTAs, drawer navigation.
- **Tablet (`640px–1023px`):** 2-column opportunity grid, collapsible filter bar.
- **Desktop (`>= 1024px`):** 3-column opportunity grid (or 2-column with left filter sidebar), 2-column workspace layout (Milestones/Updates main + Team/Progress sidebar).

---

## 7. Animation & Micro-Interaction System

### 7.1 Motion Principles
- **Easing:** `cubic-bezier(0.22, 1, 0.36, 1)` (smooth natural deceleration).
- **Durations:** Micro-interactions `150ms`; state/modal transitions `200ms–250ms`; progress fills `350ms`.
- **Implementation:** Prefer pure CSS transitions and lightweight transforms (`opacity`, `transform`) for 60fps performance.

### 7.2 Interaction Specifications
| Surface / Event | Motion Behavior |
| :--- | :--- |
| **Route / Page Transitions** | Subtle `160ms` opacity fade-in (`0 → 1`) + `6px` upward settle. No jarring full-screen slides. |
| **Section Entrances** | Gentle fade-in on initial mount; avoid scroll-jacking or long staggered delays. |
| **Card Hover** | `150ms` border shift (`#D4DACB → #879786`) and subtle `-2px` Y-translate on clickable cards. |
| **Button Hover & Press** | `150ms` background darken + `scale(0.985)` on `:active` press. |
| **Modal & Dropdown** | `200ms` fade + `scale(0.97 → 1)` from center/trigger; backdrop fades `180ms`. |
| **Form Validation** | Smooth `150ms` height/opacity reveal for error messages; subtle `1px` border color transition (no aggressive shake). |
| **Loading / Skeletons** | Gentle `1.6s` linear opacity/gradient shimmer (`#E5E9DC` to `#EFEFE6`). |
| **Application Submission** | Button shows inline spinner + `"Submitting..."`, then transitions to a calm confirmation banner/toast. |
| **Milestone Completion** | Checkbox checkmark draws smoothly (`180ms`), row text softens slightly, and progress bar width transitions over `350ms`. |
| **Progress Indicators** | Smooth CSS `width` transition (`350ms ease-out`) whenever milestones change. |
| **Navigation Interactions** | Active tab underline slides or fades cleanly (`180ms`); mobile drawer slides `220ms`. |

### 7.3 Where NOT to Use Animations
- Do **not** animate body text while reading, long lists of search results (no heavy stagger), or background illustrations.
- Avoid bouncing, continuous spinning (except active loading spinners), parallax scrolling, or celebratory confetti explosions that feel gamified.

### 7.4 Accessibility (`prefers-reduced-motion`)
Global CSS rule:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
