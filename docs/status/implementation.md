# Implementation status

Every feature and component carries exactly one label:

- **Complete**: built, tested to its acceptance criteria, merged and running against the real backend.
- **Prototype**: works for demonstration, but isn't production-hardened or fully tested.
- **Mock**: uses fake data or a simulated external service; says what it stands in for.
- **Scaffold**: structure only (folder, config, empty shell), no behaviour yet.
- **Planned**: designed in the docs, no code yet.

Last updated: 2026-12-08. Phase 0 is complete: PR #1 was merged into `main` as `23cdac5`, so
"Complete" below is final. See [phase-0-closeout.md](phase-0-closeout.md).

## Phase 0

| Component                                                                                                   | Label     | Notes                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo (pnpm, Turborepo, TypeScript strict, ESLint, Prettier)                                             | Complete  |                                                                                                                                                                               |
| Import-boundary enforcement                                                                                 | Complete  | dependency-cruiser + self-test                                                                                                                                                |
| CI (`ci.yml`) and security workflows (`security.yml`), Dependabot                                           | Complete  | Branch protection must be switched on by an admin: pending                                                                                                                    |
| API skeleton: `/health`, `/ready`, `/v1/meta`, error model, request IDs, security headers, CORS, body limit | Complete  |                                                                                                                                                                               |
| Deny-by-default route access policy                                                                         | Complete  | Non-public routes return 401 until Phase 1                                                                                                                                    |
| OpenAPI contract generation and typed client                                                                | Complete  |                                                                                                                                                                               |
| Database: migration pipeline, migration `0000`, advisory-locked runner, test databases                      | Complete  | No domain tables (by design)                                                                                                                                                  |
| Environment validation and `.env.example`                                                                   | Complete  | staging/production defined, not provisioned                                                                                                                                   |
| Web app shell (status page)                                                                                 | Scaffold  | Renders live API status; no product features                                                                                                                                  |
| Mobile app shell (status screen, Expo Router, environment variants)                                         | Scaffold  | Placeholder bundle IDs until D3                                                                                                                                               |
| Mobile proof-of-concept screens (1,000-item feed, screen-reader form)                                       | Prototype | Synthetic data; nothing is sent anywhere                                                                                                                                      |
| Design tokens (`packages/ui`)                                                                               | Scaffold  | Placeholder brand values until D3                                                                                                                                             |
| Living registers and threat model                                                                           | Complete  |                                                                                                                                                                               |
| Physical-device verification (criteria 13 and 14)                                                           | Complete  | Passed on iPhone and Android (owner-attested, 2026-11-16); see `phase-0-acceptance.md`                                                                                        |
| Repository settings: branch protection, required checks, secret scanning (criterion 15)                     | Complete  | Ruleset and security settings verified through the API on 2026-11-08; three settings the build session can't read confirmed by owner screenshots. See `phase-0-acceptance.md` |

Criterion-by-criterion acceptance status: [phase-0-acceptance.md](phase-0-acceptance.md).

## Deviations from the approved Phase 0 specification

| Spec said                                                                   | What was built                                                                                        | Why                                                                                                                                                                                                       |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Android `usesCleartextTraffic` off in non-development builds via app config | Not set in `app.config.ts`                                                                            | Not a valid Expo config key. Android release builds already block cleartext HTTP by default (API 28+); an explicit setting via `expo-build-properties` can be added with the first store build in Phase 1 |
| `docs/status/test-results.md` generated by CI on every merge                | CI writes coverage to the job summary and uploads artifacts; the file is updated in each pull request | CI has read-only permissions by design; letting it commit to branches would need write tokens                                                                                                             |
| Local Postgres 17                                                           | Docker Compose and CI use Postgres 17; the code is tested on 16 and 17                                | The build environment for this pull request had Postgres 16 available, not Docker                                                                                                                         |
| `CODEOWNERS` naming the owner as required reviewer                          | `* @patchworkeducation-lab`, with code-owner review not mandatory                                     | Owner decision (2026-11-08): one maintainer, so mandatory code-owner review would deadlock self-authored pull requests                                                                                    |
| Mobile variants selected by `APP_ENV` in `app.config.ts`                    | Selected by `APP_VARIANT` (development, staging, production); `APP_ENV` stays the API's setting       | Device testing on 2026-11-13 showed the shared name breaks the mobile config when `.env` is loaded; renamed with owner approval on 2026-11-16                                                             |

## App shell and design system (owner-approved, ahead of Phase 1)

Built on 2026-12-08 at the owner's request while D7 testing is deferred. No sign-in, accounts,
uploads, user data or paid services.

| Component                                                                                                              | Label     | Notes                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------- |
| Design system (`packages/ui`): colour, spacing, radius and type tokens; WCAG contrast utilities; CSS variables for web | Prototype | Every text colour pair tested at WCAG AA in light and dark; placeholder brand values until D3                    |
| Shared app sections (Discover, Opportunities, Messages, Profile)                                                       | Scaffold  | One definition drives both apps' navigation and placeholder copy                                                 |
| Mobile tab navigation and components (Screen, Text, Heading, Button, Card, EmptyState, ListRow)                        | Prototype | Tests cover tab order, labels, icons, contrast and the developer-tools gate; not yet checked on physical devices |
| Mobile section screens                                                                                                 | Scaffold  | Empty states until each feature phase (4, 6, 7)                                                                  |
| Mobile developer tools (API status, Phase 0 test screens)                                                              | Prototype | Moved under Profile; shown in development builds only                                                            |
| Web layout: top navigation on wide screens, bottom tab bar on phones, skip link, landmarks, light and dark             | Prototype | Automated WCAG 2.2 AA scan (axe) on every page in both modes and at phone width                                  |
| Web section pages and `/status`                                                                                        | Scaffold  | `/status` replaces the old home page's API check                                                                 |

## Slice 1: Home feed and five-section shell (2026-12-10)

First slice under the Full Platform Development Authorization. Per-screen status is in
[screen-inventory.md](screen-inventory.md); the map to code is in
[implementation-matrix.md](implementation-matrix.md).

| Component                                                                   | Label     | Notes                                                                                                   |
| --------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------- |
| Feed contract, filters and state logic (`packages/domain`)                  | Complete  | One copy shared by API, web and mobile                                                                  |
| `GET /v1/feed`                                                              | Mock      | Serves synthetic content only, behind `DEMO_CONTENT`; stands in for the database-backed feed of Phase 5 |
| Home feed on web and mobile                                                 | Prototype | Loading, empty, error, load-more failure and filter states tested; read-only until accounts exist       |
| Five-section navigation with Home first; Notifications behind a header bell | Prototype | Blueprint defaults BD-1 and BD-2, pending owner approval                                                |
| Notifications screen                                                        | Scaffold  | Empty state only                                                                                        |

## Slice 2: Discover and public profiles (2026-12-10)

| Component                                                                                                           | Label     | Notes                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Directory contract: disciplines, search query, result and profile types; paged-list state logic (`packages/domain`) | Complete  | One copy shared by API, web and mobile                                                                                                 |
| `GET /v1/discover`, `GET /v1/people/:id`                                                                            | Mock      | Synthetic directory behind `DEMO_CONTENT`: 16 people across all six discipline groups, 6 projects, 6 organizations                     |
| Discover on web and mobile                                                                                          | Prototype | Text search, type, discipline, location and availability filters, counts, paging, every state tested; web searches are shareable links |
| Public profile on web and mobile                                                                                    | Prototype | Multiple disciplines with one primary, about, skills, credits, public portfolio previews; read-only                                    |
| Web 404 page                                                                                                        | Complete  | Unknown or private profiles return a real 404                                                                                          |

## Slice 3: Admin foundation (2026-12-10)

| Component                                                                   | Label     | Notes                                                                             |
| --------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------- |
| Staff roles, permissions, admin modules, audit contract (`packages/domain`) | Complete  | 7 roles, 19 permissions, 16 modules; least privilege, tested                      |
| Staff access level in the route policy                                      | Complete  | Server-enforced; admin routes cannot be declared without it                       |
| `audit_log` table and store (`packages/db`, migration 0001)                 | Complete  | Append-only at the database; first real product table                             |
| Admin API: me, overview, verification queue and decision, audit log         | Prototype | Permission matrix tested for every role and route; verification data is synthetic |
| Staff identity                                                              | Mock      | Preview mode stands in for staff sign-in (local and test only; refused elsewhere) |
| Admin app (`apps/admin`): overview, verification, audit                     | Prototype | Browser-tested with accessibility scans                                           |
| Admin app: 13 other modules                                                 | Scaffold  | Planned-state pages, permission-aware                                             |

## Slice 4: Opportunities (2026-12-21)

| Component                                                                  | Label     | Notes                                                                                             |
| -------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------- |
| Opportunities contract and deadline rules (`packages/domain`)              | Complete  | 9 kinds, 6 categories, pay types, status and deadline wording shared by every client; tested      |
| Application draft rules (`packages/domain/src/application-draft.ts`)       | Complete  | Pure validation shared by web and mobile; becomes the server's rules when sending is built        |
| `GET /v1/opportunities`, `GET /v1/opportunities/:id`                       | Prototype | Filters, search, paging, urgency order; synthetic listings behind `DEMO_CONTENT`                  |
| Web: list, listing, application draft                                      | Prototype | Browser-tested with accessibility scans in light and dark mode, phone width and 320px             |
| Mobile: list, listing, application draft                                   | Prototype | Component-tested; not yet run on a phone or simulator                                             |
| Sending an application, attachments, saved listings, tracker, RSVP records | Planned   | Need member accounts (D7), media storage and the organization model; not represented as available |
| Draft storage                                                              | Mock      | Browser storage on web, memory on mobile; nothing leaves the device                               |

## Slice 5: Creator Studio and my profile (2026-12-21)

| Component                                                         | Label     | Notes                                                                                                             |
| ----------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------- |
| Studio rules (`packages/domain/src/studio.ts`)                    | Complete  | Disciplines with one primary, lists, entries, progress, visibility and the visitor view; shared by web and mobile |
| `GET /v1/studio/sample`                                           | Prototype | A fictional member's studio behind `DEMO_CONTENT`; a test proves it agrees with that person's public profile      |
| Web: studio overview, profile, credits, portfolio, works; preview | Prototype | Browser-tested with accessibility scans in light and dark mode, phone width and 320px                             |
| Mobile: the same five screens and the Profile tab preview         | Prototype | Component-tested; iOS and Android bundles export; not yet run on a phone or simulator                             |
| Studio storage                                                    | Mock      | Browser storage on web, memory on mobile. Nothing is published, uploaded or sent                                  |
| Saving to an account, uploads, access requests, project editor    | Planned   | Need member accounts (D7) and media storage (D2); not represented as available                                    |

## Slice 6: Welcome and onboarding (2026-12-21)

| Component                                                    | Label     | Notes                                                                                                       |
| ------------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------- |
| Onboarding rules (`packages/domain/src/onboarding.ts`)       | Complete  | Steps, required answers, the "first unanswered step" rule and the next-steps list; shared by web and mobile |
| Web: welcome, six setup steps and the summary                | Prototype | Browser-tested with accessibility scans in light and dark mode and at 320px; a test asserts nothing is sent |
| Mobile: welcome and setup screens                            | Prototype | Component-tested; iOS and Android bundles export; not yet run on a phone or simulator                       |
| Onboarding storage                                           | Mock      | Browser storage on web, memory on mobile. Profile answers go into the Creator Studio draft                  |
| Web: sign-up and sign-in pages                               | Stub      | Say accounts are not open and describe the verify-first flow. No fields; nothing is collected               |
| Accounts, saved notification choices, organization, investor | Planned   | Need the authentication decision (D7); investor access also needs D12. Shown as "not available yet"         |

## Slice 7: Messages and notifications (2026-12-21)

| Component                                                        | Label     | Notes                                                                                                        |
| ---------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------ |
| Messaging rules (`packages/domain/src/messaging.ts`)             | Complete  | Contract, inbox filters, unread counts, grouping by day, notification groups; shared by web and mobile       |
| `GET /v1/messages/sample`, `/v1/messages/sample/{id}`            | Prototype | One fictional member's inbox behind `DEMO_CONTENT`. Read-only: there is no route that sends or changes       |
| `GET /v1/notifications/sample`                                   | Prototype | The same fictional member's notifications; each leads to a conversation, listing or profile that exists      |
| Web: inbox, conversation, requests, notifications                | Prototype | Server-rendered; browser-tested with accessibility scans in light and dark mode and at 320px                 |
| Mobile: the same screens                                         | Prototype | Component-tested; iOS and Android bundles export; not yet run on a phone or simulator                        |
| Notification settings                                            | Mock      | The setup choices, kept on the device (browser storage on web, memory on mobile). Nothing is delivered       |
| Sending, requests (accept, decline), block, report, mark as read | Planned   | Need member accounts (D7), stored conversations with a participant check on every read, and moderation tools |
| Push and email delivery                                          | Planned   | Needs D7 and an approved delivery service; no service is provisioned                                         |

## Slice 8: Partner workspace (2026-12-21)

| Component                                                                                         | Label     | Notes                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace rules (`packages/domain/src/workspace.ts`)                                              | Complete  | Four seat roles, their permissions, which sections a seat sees, what a seat may do with a listing; shared by the API, web and mobile                                                        |
| `GET /v1/workspace/sample`, `/v1/workspace/sample/{organizationId}`                               | Prototype | One fictional person's seats in two invented organizations behind `DEMO_CONTENT`. The API leaves out what a seat may not see. Read-only: there is no route that creates or changes anything |
| Web: organizations, dashboard, listings, profile, verification, team                              | Prototype | Server-rendered; browser-tested with accessibility scans in light and dark mode and at 320px. No buttons or form fields                                                                     |
| Mobile: organizations, dashboard with verification and listings                                   | Prototype | Component-tested; not yet run on a phone or simulator. Team and profile are web only                                                                                                        |
| "See this workspace as another seat"                                                              | Mock      | A demonstration viewpoint (`?as=`), labelled as not access control. It must not exist once real seats do                                                                                    |
| Organization registration, verification submission, invitations, seat changes                     | Planned   | Need member accounts (D7) and stored organizations with a seat check on every request                                                                                                       |
| Listing editor, sending for approval, applicant review, shortlists, talent search, inbox, reports | Planned   | Later slices; applicant data also needs real applications                                                                                                                                   |
| Plan, invoices, single sign-on                                                                    | Planned   | No pricing or paid service is decided or provisioned                                                                                                                                        |

## Slice 9: Listing editor and applicant review (2026-12-21)

| Component                                                                                        | Label     | Notes                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Listing-draft rules (`packages/domain/src/listing-draft.ts`)                                     | Complete  | Required fields, limits, closing date, unpaid work must say what is offered, fixed submission terms, what an unverified organization may send                                 |
| Applicant rules (`packages/domain/src/applicants.ts`)                                            | Complete  | Stages, filters, counts, what each seat may do; shared by the API, web and mobile                                                                                             |
| Web: listing editor                                                                              | Mock      | A draft in this browser, one per organization. There is no route that receives a listing                                                                                      |
| `GET /v1/workspace/sample/{organizationId}/listings/{listingId}/applicants` and `/{applicantId}` | Prototype | Invented applicants behind `DEMO_CONTENT`, in numbers that match the dashboard. One "not found" for no seat, an unknown listing and another organization's listing. Read-only |
| Web and mobile: applicant board and application                                                  | Prototype | Browser-tested (web) with accessibility scans in light and dark mode and at 320px; component-tested (mobile), not yet run on a phone or simulator                             |
| Sending a listing for approval, the agency's approval queue                                      | Planned   | Needs partner accounts (D7) and stored listings                                                                                                                               |
| Shortlist, decline, add a note, message an applicant, withdraw                                   | Planned   | Needs real applications and accounts; decisions must be recorded and applicants told                                                                                          |
| Files in applications                                                                            | Planned   | Needs approved media storage with access limited to seat holders, ending on withdrawal                                                                                        |

## Slice 10: Shortlists and talent search (2026-12-21)

| Component                                                                              | Label     | Notes                                                                                                                                                                                                              |
| -------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Shortlist rules (`packages/domain/src/shortlists.ts`), `talent.search` seat permission | Complete  | Two kinds of list (from a listing, saved from talent search); which lists a public profile is on; what each seat may do. Recruiter, Admin and Owner search talent; a Reviewer does not                             |
| `GET /v1/workspace/sample/{organizationId}/shortlists` and `/{shortlistId}`            | Prototype | Invented lists behind `DEMO_CONTENT`. A listing's list holds exactly the applicants its review board shows as shortlisted. One "not found" for no seat, an unknown list and another organization's list. Read-only |
| Web and mobile: shortlists and one shortlist                                           | Prototype | Browser-tested (web) with accessibility scans in light and dark mode and at 320px; component-tested (mobile), not yet run on a phone or simulator                                                                  |
| Web: talent search                                                                     | Prototype | Searches only public profiles through the existing `GET /v1/discover`; the search lives in the address. A seat without `talent.search` gets no results and no shortlist names from the server                      |
| Adding to and removing from a shortlist, creating lists, notes on a list               | Planned   | Needs partner accounts (D7) and stored shortlists with per-organization checks                                                                                                                                     |
| Saving a person from talent search, messaging them                                     | Planned   | Needs accounts, messaging safeguards (R22) and limits on bulk contact (R29)                                                                                                                                        |
| Talent search on mobile                                                                | Planned   | The Discover tab already searches the same public profiles                                                                                                                                                         |

## Slice 11: Organization inbox and reports (2026-12-21)

| Component                                                                     | Label     | Notes                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inbox rules (`packages/domain/src/org-inbox.ts`)                              | Complete  | Conversation statuses, filters and counts, ordering (what needs a reply first), who may read the inbox                                                                                                           |
| Report rules (`packages/domain/src/reports.ts`)                               | Complete  | A listing's counts from its applicants' stages, totals, share looked at, who may read reports                                                                                                                    |
| `GET /v1/workspace/sample/{organizationId}/inbox` and `/{threadId}`           | Prototype | Invented conversations behind `DEMO_CONTENT`. Served only to seats that may contact people. One "not found" for no seat, a seat without the inbox, an unknown conversation and another organization's. Read-only |
| `GET /v1/workspace/sample/{organizationId}/reports`                           | Prototype | Counts only, from the same applicants the review boards list. Served only to Admin and Owner seats                                                                                                               |
| Web and mobile: organization inbox and one conversation                       | Prototype | Browser-tested (web) with accessibility scans in light and dark mode and at 320px; component-tested (mobile), not yet run on a phone or simulator                                                                |
| Web: reports                                                                  | Prototype | Totals and a per-listing table that scrolls inside its own region on a narrow screen                                                                                                                             |
| Replying, starting a conversation, closing one, assigning it to a seat holder | Planned   | Needs partner accounts (D7), stored conversations and the messaging safeguards in R22 and R29                                                                                                                    |
| Report date ranges, downloads, time-to-review figures                         | Planned   | Needs stored applications with timestamps; downloads need an owner decision on what may leave the platform                                                                                                       |

## Slice 12: Listing approvals and moderation (2026-12-22)

| Component                                                                       | Label     | Notes                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Review rules (`packages/domain/src/moderation.ts`)                              | Complete  | Listing and report decisions and the status each leads to, the rule that an unverified organization's listing cannot be approved, queue order, waiting time against target                                                        |
| `GET /admin/v1/listing-reviews`, `POST /admin/v1/listing-reviews/{id}/decision` | Prototype | Staff permission `listings.review`. Approve, request changes or reject with a required reason, written to the audit log before it applies. Approval of an unverified organization's listing is refused. Invented cases, in memory |
| `GET /admin/v1/content-reports`, `POST /admin/v1/content-reports/{id}/decision` | Prototype | Staff permission `reports.review`. No action or remove, with a required reason, audited before it applies. The response carries a count of reporters and never who they are. Invented cases, in memory                            |
| Overview queues                                                                 | Prototype | The listings and reports rows now count the live queues instead of fixed numbers                                                                                                                                                  |
| Admin web: Listing approvals and Reports and moderation                         | Prototype | Browser-tested with accessibility scans in light and dark mode and at tablet width. One shared case card for all three queues                                                                                                     |
| Admin client refusal detail (`packages/contracts/src/admin.ts`)                 | Complete  | A refusal now carries the API's machine-readable status, so a screen can say why (for example that the organization is not verified) instead of a general message                                                                 |
| Effect of a decision on the listing or the content                              | Planned   | Nothing is published, sent back or removed: there are no stored listings, posts or messages yet. Needs organizations and listings in the database (workstream 4) and member content (D7)                                          |
| Telling the organization or the author; appeals; restricting an author          | Planned   | Needs notifications and accounts. Appeals (ADM-12) must go to a different moderator                                                                                                                                               |
| Second approver for removals; conflict-of-interest rule                         | Planned   | Open in ADR 0006                                                                                                                                                                                                                  |

## Slice 13: People and submission oversight (2026-12-22)

| Component                                                                         | Label     | Notes                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account and oversight rules (`packages/domain/src/accounts.ts`)                   | Complete  | Three account standings and the actions that apply to each, email masking, search matching (part of a name, or a whole address), submission flag kinds and decisions. The contracts have no field for private data or for a work |
| `GET /admin/v1/people`, `GET /admin/v1/people/{id}`                               | Prototype | Staff permission `people.read`. Addresses are masked on the server. Opening one account writes a `person.view` audit record first; if that fails the account is not shown. Invented accounts, in memory                          |
| `POST /admin/v1/people/{id}/action`                                               | Prototype | Staff permission `people.act`. Restrict, suspend or reinstate with a required reason, audited before it applies. An action that does not fit the current standing is refused                                                     |
| `GET /admin/v1/submission-flags`, `POST /admin/v1/submission-flags/{id}/decision` | Prototype | Staff permission `submissions.oversee`. Facts about the submission only. End the recipient's access or close with no action, with a required reason, audited. Invented flags, in memory                                          |
| Admin web: People, one account, Submission oversight                              | Prototype | Browser-tested with accessibility scans in light and dark mode and at tablet width                                                                                                                                               |
| Enforcing a standing on a real account                                            | Planned   | Needs member accounts and sessions (D7): a restricted account must be refused by the API, and a suspended one signed out everywhere                                                                                              |
| Really ending a recipient's access; takedown notices                              | Planned   | Needs stored submissions and file storage with per-recipient access (R17). Rights complaints and notices belong to the Rights complaints module                                                                                  |
| Telling the member, appeals, deleting an account, exporting a member's data       | Planned   | Needs notifications and accounts; deletion and export are legal obligations to design with advice                                                                                                                                |

## Slice 14: Partner seats and rights complaints (2026-12-23)

| Component                                                                                   | Label     | Notes                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seat oversight rules (`packages/domain/src/partner-seats.ts`)                               | Complete  | Seats in use, and why a seat cannot be removed: an organization always keeps one active owner                                                                                   |
| Rights complaint rules (`packages/domain/src/rights.ts`)                                    | Complete  | Claim types, three decisions, and the rule that an item is only taken down on a confirmed complaint. The contract has no field for the complainant's contact details            |
| `GET /admin/v1/partner-organizations`, `GET .../{id}`, `POST .../{id}/seat-removal`         | Prototype | Staff permission `seats.manage`. Removal needs a reason and is audited before it applies. There is no route to grant a seat or change a role. Invented organizations, in memory |
| `GET /admin/v1/rights-complaints`, `POST /admin/v1/rights-complaints/{id}/decision`         | Prototype | Staff permission `ip.review`. Take down, ask for more or reject, with a required reason, audited. Invented complaints, in memory. The overview counts the live queue            |
| Admin web: Seats and subscriptions, one organization, Rights complaints                     | Prototype | Browser-tested with accessibility scans in light and dark mode and at tablet width                                                                                              |
| Really removing a seat holder's access; plans, seat limits by plan, billing                 | Planned   | Needs organizations and seats in the database with per-request checks (R23); plans and prices are an open owner decision                                                        |
| Receiving complaints, replies from the poster, restoring an item, repeat-infringer handling | Planned   | Needs a public complaint form, notifications and stored content. The whole procedure needs legal advice first (R38)                                                             |

## Slice 15: Remaining admin modules (2026-12-23)

| Component                                                                              | Label     | Notes                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Staff queue rules (`packages/domain/src/staff-queues.ts`)                              | Complete  | One case shape for flagged profiles and support requests, each queue with its own decisions, target and permission                                                                     |
| Announcement rules (`packages/domain/src/announcements.ts`)                            | Complete  | Draft, published, withdrawn; a draft can only be published, a published one only withdrawn                                                                                             |
| Insight, system, staff and settings contracts (`packages/domain/src/admin-insight.ts`) | Complete  | Small counts (1 to 4) are withheld                                                                                                                                                     |
| `GET/POST /admin/v1/profile-reviews`, `GET/POST /admin/v1/support-requests`            | Prototype | Permissions `profiles.review` and `support.handle`. Reasoned, audited decisions. Invented cases, in memory. The overview now counts every queue live                                   |
| `GET/POST /admin/v1/announcements`, `.../{id}/publication`, `.../{id}/withdrawal`      | Prototype | Permission `news.publish`. Each step audited; withdrawal needs a reason. Held in memory; not connected to the Home feed                                                                |
| `GET /admin/v1/insights`                                                               | Prototype | Permission `insights.read`. Invented totals                                                                                                                                            |
| `GET /admin/v1/system`, `GET /admin/v1/settings`                                       | Complete  | Real values: the database check, the environment, which modes are on, and the review targets the code uses. Read-only                                                                  |
| `GET /admin/v1/staff`                                                                  | Prototype | Permission `staff.manage` (agency owner). Invented staff; read-only                                                                                                                    |
| Shared audit helper and queue state (`apps/api/src/admin/audited.ts`, `state.ts`)      | Complete  | The audited-before-applied rule now lives in one place used by both admin route files                                                                                                  |
| Admin web: seven module screens                                                        | Prototype | Browser-tested with accessibility scans in light and dark mode and at tablet width. Every module now has a working screen                                                              |
| Changing staff roles; editing settings; measured insights; error rates and jobs        | Planned   | Role changes need staff sign-in with two-factor and a second approver. Insights need real activity and a privacy review. Settings stay code-reviewed until there is a reason otherwise |

## Slice 16: Posts, comments and the composer (2026-12-23)

| Component                                                     | Label     | Notes                                                                                                                                      |
| ------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Feed thread rules (`packages/domain/src/feed-thread.ts`)      | Complete  | Comment shape, article versus post, the three kinds a member can write, post limits, and the no-contact-details rule for public posts      |
| `GET /v1/feed/{id}`                                           | Prototype | Public. One item with its latest 4 comments, oldest first. Invented comments. There is no route that posts, comments or reacts             |
| Web `/posts/{id}`, mobile `post/[id]`                         | Prototype | Loading, not found, failed with retry. Comment authors link to their profiles on the web. Feed cards link to this page from their comments |
| Web `/posts/new`, mobile `post/new`                           | Prototype | A draft on the device, checked against the rules. On the web it survives a reload; in the app it lasts while the app is open               |
| Posting, commenting, applause, saving, reporting, attachments | Planned   | Need member accounts (D7), media storage, rate limits, and the moderation queue connected to real content                                  |

## Slice 17: Applications tracker and saved listings (2026-12-23)

| Component                                                           | Label     | Notes                                                                                                                                                          |
| ------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Member application rules (`packages/domain/src/my-applications.ts`) | Complete  | The member's own status words and what each means, which applications can be withdrawn, filters and counts, and the saved-listings list (up to 50)             |
| `GET /v1/applications/sample`, `GET /v1/applications/sample/{id}`   | Prototype | Public, demonstration only: one fictional member's applications. Nothing from the reviewing team's side is included. No route sends or withdraws               |
| Web `/applications`, `/applications/{id}`; mobile equivalents       | Prototype | Filters have their own address on the web. Loading, empty, not found and failed states                                                                         |
| Web saved listings (`/opportunities/saved`, Save toggle)            | Prototype | Kept in the browser. Listings are reloaded so status and deadlines are current; a same-origin route (`/api/opportunities/{id}`) validates the id               |
| Sending, withdrawing, saved listings on the account, mobile saved   | Planned   | Need member accounts (D7) and private file storage. Real applications must be readable only by the member who sent them and the organization they were sent to |

## Slice 18: Project and organization pages (2026-12-23)

| Component                                                       | Label     | Notes                                                                                                                                                                                   |
| --------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/projects/{id}`, `GET /v1/organizations/{id}`           | Prototype | Public, demonstration content. A project names its materials and how each is shared; no file or link is ever in the response. An organization's open count is derived from its listings |
| Web `/projects/{id}`, `/organizations/{id}`; mobile equivalents | Prototype | Reached from Discover results, feed links and a listing's publisher. Loading, not found and failed states                                                                               |
| The platform operator's page (`org-ravizee`)                    | Prototype | The agency publishes listings, so it has a page. It is not marked fictional and is not listed in Discover. Its description is placeholder wording                                       |
| Access requests, following, saved searches                      | Planned   | Need member accounts (D7). Material access must be decided by the owner and enforced by the server before any real material is stored                                                   |

## Slice 19: Sharing and in-place editing in Creator Studio (2026-12-23)

| Component                                                | Label     | Notes                                                                                                                                                                          |
| -------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sharing rules (`packages/domain/src/sharing.ts`)         | Complete  | A share names its recipient, the items they can open, why, since when, and how it ended. A request is pending, approved or declined                                            |
| `GET /v1/studio/sample/sharing`                          | Prototype | Public, demonstration only: one fictional member's shares and requests. Application shares are derived from the sample applications, so the two screens agree. Item names only |
| Web `/studio/sharing`; mobile `studio/sharing`           | Prototype | Read-only. Loading, nothing shared, and failed states                                                                                                                          |
| Editing a portfolio item or work in place                | Prototype | Web and mobile. Keeps the entry's id and position; the rights confirmation is required again on each save. Device draft only                                                   |
| Approving or declining a request, ending access, uploads | Planned   | Need member accounts (D7) and private file storage. The server must enforce every share on every open, and record each one                                                     |

## Slice 20: Project editor in Creator Studio (2026-12-23)

| Component                                                     | Label     | Notes                                                                                                                                                                                 |
| ------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project rules (`packages/domain/src/studio-projects.ts`)      | Complete  | Validation, team and material rows, limits, and `publicProjectOf`: the page a visitor would receive, or nothing while the project is private. Private materials are left out entirely |
| Web `/studio/projects`                                        | Prototype | Add, edit and remove. Kept in the browser, separately from the rest of the studio draft                                                                                               |
| Mobile `studio/projects`                                      | Prototype | Add, edit and remove with materials. Team and "looking for" are edited on the web; they are kept when a project is edited on the phone. In memory only                                |
| Publishing a project page, attaching listings, file materials | Planned   | Need member accounts (D7) and private file storage. `publicProjectOf` is the rule the server must apply                                                                               |

## Slice 21: Settings and policies (2026-12-23)

| Component                                                                                                                 | Label     | Notes                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account and privacy rules (`packages/domain/src/my-account.ts`)                                                           | Complete  | Account overview contract, partly hidden address, privacy choices with cautious defaults, data rights, help topics and the list of policies to write                  |
| `GET /v1/account/sample`                                                                                                  | Prototype | A fictional member's sign-in methods and devices. Reads nothing about the caller, changes nothing, 404 when demonstration content is off. Not an authentication route |
| Web `/settings/*`, mobile `settings/*`                                                                                    | Prototype | Account is read-only. Privacy choices are recorded on the device and not enforced                                                                                     |
| Clear everything on this device (web)                                                                                     | Complete  | Removes every draft and choice this website keeps in the browser. A test fails if a new stored draft is not on the list                                               |
| Policies page                                                                                                             | Scaffold  | Six documents listed as not yet written. No legal text exists; all of it needs a lawyer before accounts open                                                          |
| Changing email or password, second step, signing out devices, blocking, account download and deletion, contacting support | Planned   | Need member accounts (D7); deletion and export also need the storage design                                                                                           |

## Slice 22: Sign-in walkthrough (2026-12-23)

| Component                                                         | Label    | Notes                                                                                                                                                               |
| ----------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Walkthrough content (`packages/domain/src/auth-preview.ts`)       | Complete | Two journeys (creating an account; signing in and recovering access) covering AUTH-01 to AUTH-07: what each screen asks for, what happens next, and its protections |
| Web `/sign-up/preview`, `/sign-in/preview`; mobile `auth-preview` | Scaffold | A description of each screen. No input, form or button on the web; on the phone the only buttons move between descriptions. Nothing can be typed or collected       |
| Real sign-up, sign-in, recovery, Apple and Google                 | Planned  | Unchanged: the isolated trial (PR 7) stays unmerged. Needs the physical-device checks, C1 to C5, the security review, an email provider and final D7 approval       |

This slice adds no authentication code and no session, cookie or credential handling.

## Slice 23: Organization registration, plan and sign-in (2026-12-23)

| Component                                                                                 | Label     | Notes                                                                                                                                     |
| ----------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Registration rules (`packages/domain/src/org-registration.ts`)                            | Complete  | Draft, validation (public https website only), what happens after registering, and the facts shown while no plan or single sign-on exists |
| Web `/workspace/register`, mobile `workspace/register`                                    | Prototype | A draft that can be checked, never sent. The web keeps it in the browser and lists it under Your data                                     |
| Workspace section "Plan and sign-in"                                                      | Scaffold  | Owner seat only (`plan.manage`). Read-only: says no plan, price, payment or invoice exists and that single sign-on is off                 |
| Creating an organization, the Owner seat, evidence upload, plans, billing, single sign-on | Planned   | Need member accounts (D7), private file storage, and owner decisions on pricing. No payment service is integrated                         |

## Slice 24: Investor and project partnerships, demonstration only (2026-12-23)

| Component                                                                                                                   | Label          | Notes                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Investor rules (`packages/domain/src/investor.ts`)                                                                          | Complete       | Status, access and introduction states, when a room is open, the room's and introductions' rules, and a pattern of amount and offer language that tests run over every sample payload |
| `GET /v1/investor/sample`, `/v1/investor/sample/projects/{projectId}`, `/v1/studio/sample/pitch-requests`                   | Prototype      | Read-only, fictional, off unless demonstration content is on. The document room is sent only where access is granted and has not ended                                                |
| Web `/investor`, `/investor/apply`, `/investor/projects/[id]`, `/studio/pitch-requests`; mobile `investor`, `investor/[id]` | Prototype      | Nothing can be pressed or typed. Every screen states that nothing is an offer and that the area is closed until legal review                                                          |
| Requesting status, asking for access, opening documents, introductions, the owner's decisions                               | Planned        | Blocked on decision D12 (legal and regulatory review), member accounts (D7) and private file storage                                                                                  |
| Investment transactions, securities offers, escrow, fundraising, payments                                                   | Not authorized | Not built and not planned. Each needs separate legal, regulatory, technical and owner approval                                                                                        |

## Slice 25: Admin appeals, partner status and staff sign-in description (2026-12-23)

| Component                                                                                    | Label     | Notes                                                                                                                                                    |
| -------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Queue rules (`packages/domain/src/staff-queues.ts`)                                          | Complete  | Two more queues on the shared shape, permissions `appeals.review` and `partners.review`, and the rule that the original decider may not decide an appeal |
| `GET /admin/v1/appeals`, `POST /admin/v1/appeals/{id}/decision`                              | Prototype | Audited before applying. The original decider is refused with 409 and the attempt is audited as denied. Synthetic appeals                                |
| `GET /admin/v1/partner-status-requests`, `POST .../{id}/decision`                            | Prototype | Audited. Holds no financial details. Synthetic requests                                                                                                  |
| Admin `/appeals`, `/partner-status`                                                          | Prototype | Both appear on the overview for the roles that work them                                                                                                 |
| Admin `/staff-sign-in`                                                                       | Scaffold  | Describes staff sign-in. No fields; signs nobody in                                                                                                      |
| Staff sign-in, telling the appellant, actually reversing a decision, partner status criteria | Planned   | Need D7, member accounts, and legal review (D12)                                                                                                         |

## Slice 26: Saved searches and connections (2026-12-23)

| Component                                                                                       | Label     | Notes                                                                                      |
| ----------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------ |
| Saved-search rules (`packages/domain/src/saved-searches.ts`)                                    | Complete  | Normalizing, de-duplicating, a cap of 20, and the address a saved search opens             |
| Web Save this search, `/discover/saved`                                                         | Prototype | Kept in the browser only and listed under Your data. No alerts. Not in the phone app       |
| Connection rules (`packages/domain/src/connections.ts`), `GET /v1/connections/sample`           | Prototype | Read-only, fictional. Followers are a count, never a list                                  |
| Web `/profile/connections`, mobile `connections`                                                | Prototype | Nothing can be requested, accepted, removed or followed                                    |
| Saved searches on the account with alerts; requesting, accepting, removing, following, blocking | Planned   | Need member accounts (D7), and block, report and rate limits before connecting opens (R22) |

## Slice 27: Phone parity (2026-12-28)

| Component                                                       | Label     | Notes                                                                                   |
| --------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------- |
| Phone saved searches (Discover tab, `saved-searches`)           | Prototype | Same rules as the web (`saved-searches.ts`). Kept in memory while the app is open       |
| Phone saved opportunities (listing page, `saved-opportunities`) | Prototype | Same rules as the web. Listings reload fresh; a removed listing is counted, not shown   |
| Phone talent search (`workspace/talent`)                        | Prototype | Read-only. A seat without talent search triggers no search and no shortlist request     |
| Saved lists that survive closing the app                        | Planned   | Arrive with member accounts (D7); nothing is written to the phone's storage before then |

## Slice 28: Private preview groundwork (2026-12-28)

| Component                                                                     | Label     | Notes                                                                                                                                     |
| ----------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Website password gate (`apps/web/proxy.ts`, `packages/domain/src/preview.ts`) | Complete  | Off unless configured. Covers pages, data routes and files; fails closed when half-configured; marks every response "do not index"        |
| API access token (`PREVIEW_ACCESS_TOKEN`)                                     | Complete  | With it set, only the website's server gets answers; `/health` stays open. Required at startup for demonstration content on a hosted copy |
| Preview images and server files (`infra/preview/`)                            | Prototype | Both images build and run. The HTTPS front door and the compose file as a whole are untested without a real domain and server             |
| Runbook (`docs/runbooks/private-preview.md`)                                  | Complete  | What the owner provides, the steps, the limits                                                                                            |
| A deployed preview                                                            | Planned   | Needs the owner's domain details and approval of a server cost (D11). Nothing is deployed                                                 |
| Agency Admin and phone app in the preview                                     | Planned   | Admin needs staff sign-in; an installable app needs developer accounts and member sign-in                                                 |

## Later phases

Phases 1 to 9 are **Planned**. See the implementation roadmap. Nothing in Phase 0 implements
accounts, billing, entitlements, enterprise features or any third-party integration.
