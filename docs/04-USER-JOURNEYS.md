# 04 — User Journeys

**Document Status:** Phase 1 — Core Flows  

---

## 1. Journey A: Organizer — From Idea to Completed Project

**Goal:** Publish an idea, assemble a team, guide milestones, and record a completed outcome.

1. **Onboarding:** Maya signs up, verifies her profile basics, and adds skills (`UI Design`, `Product Strategy`) and interests (`Sustainability`, `Web Apps`).
2. **Publish Opportunity:** Maya clicks **"Start a Project"**, fills in:
   - Title: *"Neighborhood Composting Map"*
   - Category: *Community Initiatives & Volunteering*
   - Skills Needed: `React`, `Leaflet/Maps`, `Copywriting`
   - Commitment: `part_time`, Max Team Size: `4`, Remote: `true`
   - Submits → Opportunity is live (`open`).
3. **Review Applications:** Maya receives in-app notifications as 5 users apply. She opens **"Manage Applications"**, reads each applicant's pitch and profile, and accepts 2 contributors (a developer and a writer) and politely rejects 1 with a short note.
4. **Kickoff in Workspace:** Maya switches the opportunity status to `in_progress` (or keeps it `open` for 1 more spot). She opens the **Project Workspace** and creates 4 milestones:
   - *Define MVP map features*
   - *Build interactive map prototype*
   - *Write community onboarding guide*
   - *Pilot with 10 local households*
5. **Track Progress:** Over 3 weeks, team members move milestones to `done` and post short async updates in the workspace. The progress bar reaches 100%.
6. **Complete & Reflect:** Maya clicks **"Complete Project"**, writes a brief outcome summary, attaches the live site link, and submits. All team members are notified and invited to leave feedback.

---

## 2. Journey B: Applicant — Discovering & Joining a Project

**Goal:** Find a meaningful project, submit a compelling application, and join the team.

1. **Discovery:** Alex logs in and visits **Explore Opportunities**. He filters by Category: `Technology` + `Community`, Remote: `Yes`, and searches `"map"`.
2. **Evaluation:** Alex opens *"Neighborhood Composting Map"*, reviews the description, needed skills, commitment level, organizer's profile, and current team size (`1 / 4`).
3. **Application:** Alex clicks **"Apply to Join"**, writes a concise pitch explaining his React + GIS experience, selects his relevant skills, states his availability (`5 hrs/week`), and submits.
4. **Status Tracking:** Alex sees the application under **My Applications** with status `Pending`. (If plans change, he can click **Withdraw** before review.)
5. **Acceptance:** When Maya accepts, Alex receives an in-app notification: *"You've joined Neighborhood Composting Map!"* Clicking it takes him directly to the **Project Workspace**.

---

## 3. Journey C: Team Member — Collaborating & Completing

**Goal:** Contribute effectively inside the workspace and close the loop with feedback.

1. **Workspace Orientation:** Alex opens the workspace, views the team roster, and sees the 4 milestones created by Maya (with *"Build interactive map prototype"* assigned to him).
2. **Execution:** Alex moves his assigned milestone's status from `todo` to `in_progress`, and posts a workspace update with a link to the staging branch.
3. **Completion:** Once finished, Alex marks his assigned milestone `done`. The workspace progress bar updates automatically.
4. **Project Wrap-Up & Feedback:** After Maya marks the project `completed`, Alex receives a notification. He opens the **Feedback** section and leaves constructive feedback on the collaboration experience, and chooses whether to consent to public display on his profile/showcase. The completed project now appears on both Maya's and Alex's profiles.

---

## 4. Journey D: Safety & Reporting Flow

**Goal:** Keep the community trustworthy with low-friction reporting.

1. A user encounters a spammy or misleading opportunity ("Get rich quick crypto scheme").
2. They click the **"Report"** action on the opportunity page, select reason `Misleading / Spam`, add optional details, and submit.
3. The report enters the **Moderation Queue** (`open`) for admin review.
4. An admin reviews the report, hides/closes the offending opportunity, and resolves the report.
