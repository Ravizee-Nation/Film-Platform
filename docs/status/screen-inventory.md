# Screen inventory

Every screen in the Master UI/UX Blueprint (draft v0.1), with its real status in the code. Updated in
the same pull request as the work that changes a status. A screen existing is not the same as it
being complete: the statuses below are cumulative and strict.

| Status     | Meaning                                                                              |
| ---------- | ------------------------------------------------------------------------------------ |
| Designed   | In the blueprint only; no code                                                       |
| Scaffolded | Route and shell exist, showing an empty state; no behaviour                          |
| Mocked     | Interactive with synthetic data held in the client; no API                           |
| Functional | Works end to end against the API (the data may still be synthetic; the note says so) |
| Tested     | Functional, with automated tests for its states, accessibility and responsiveness    |
| Accepted   | Reviewed and accepted by the owner against the blueprint's acceptance criteria       |

Last updated: 2026-12-21 (slice 11). Counts: Tested 14, Mocked 36, Scaffolded 10, Designed 42, Accepted 0. Total 102.

Phase marked * is a proposed roadmap change awaiting owner approval. Workstream numbers are from the
Full Platform Development Authorization (2026-12-10).

## Public

| ID     | Screen                                    | Who      | Surface  | Phase | Workstream | Status   | Notes                                                                                                                                     |
| ------ | ----------------------------------------- | -------- | -------- | ----- | ---------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| PUB-01 | Welcome and landing                       | Visitor  | App, web | 1     | 1          | Tested   | Web `/welcome` and a mobile Welcome screen: what the platform is, who it is for, and the ways in that exist today. Placeholder brand (D3) |
| PUB-02 | Public profile (shared link)              | Visitor  | Web, app | 4     | 1          | Tested   | Web `/people/[id]`: public items only, real 404 for unknown profiles; synthetic data                                                      |
| PUB-03 | Public opportunity (shared link)          | Visitor  | Web, app | 7     | 1          | Tested   | Web `/opportunities/[id]`: readable without an account, real 404 for unknown listings, closed listings say so; synthetic data             |
| PUB-04 | Agency, policies and community guidelines | Everyone | Web      | 1     | 1          | Designed |                                                                                                                                           |

## Sign up and sign in

| ID      | Screen                          | Who     | Surface  | Phase | Workstream   | Status     | Notes                                                                                                                                  |
| ------- | ------------------------------- | ------- | -------- | ----- | ------------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| AUTH-01 | Sign up: email only             | Visitor | App, web | 1     | 7 (needs D7) | Scaffolded | Web `/sign-up` says accounts are not open and describes the verify-first flow. It has no fields and collects nothing. No mobile screen |
| AUTH-02 | Check your email                | Visitor | App, web | 1     | 7 (needs D7) | Designed   |                                                                                                                                        |
| AUTH-03 | Set your password from the link | Visitor | App, web | 1     | 7 (needs D7) | Designed   |                                                                                                                                        |
| AUTH-04 | Sign in                         | Visitor | App, web | 1     | 7 (needs D7) | Scaffolded | Web `/sign-in`: the same "accounts are not open" page, with no fields. No mobile screen                                                |
| AUTH-05 | Forgot password                 | Visitor | App, web | 1     | 7 (needs D7) | Designed   |                                                                                                                                        |
| AUTH-06 | Continue with Apple or Google   | Visitor | App, web | 1     | 7 (needs D7) | Designed   |                                                                                                                                        |
| AUTH-07 | Age and terms confirmation      | Visitor | App, web | 1     | 7 (needs D7) | Designed   |                                                                                                                                        |

## Onboarding

| ID     | Screen                                           | Who        | Surface  | Phase | Workstream | Status   | Notes                                                                                                                                                                                                                                 |
| ------ | ------------------------------------------------ | ---------- | -------- | ----- | ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ONB-01 | What brings you here                             | New member | App, web | 1     | 2          | Mocked   | Several reasons can be chosen; one is required. Partner and investor reasons say plainly that those workspaces do not exist yet. Kept on the device only; nothing is sent and no account is created. Tested                           |
| ONB-02 | Professional roles (choose several, one primary) | New member | App, web | 4     | 2          | Mocked   | Up to six disciplines with one primary, written straight into the Creator Studio draft; one is required. Kept on the device only; nothing is sent and no account is created. Tested                                                   |
| ONB-03 | Disciplines, skills and experience level         | New member | App, web | 4     | 2          | Mocked   | Experience level is on the disciplines step. Skills are added in Creator Studio, not in setup. Kept on the device only; nothing is sent and no account is created. Tested                                                             |
| ONB-04 | Professional interests                           | New member | App, web | 4     | 2          | Mocked   | Six kinds of opportunity, optional. Kept on the device only; nothing is sent and no account is created. Tested                                                                                                                        |
| ONB-05 | Location and availability                        | New member | App, web | 4     | 2          | Mocked   | City and availability, both optional. Kept on the device only; nothing is sent and no account is created. Tested                                                                                                                      |
| ONB-06 | Name, headline and photo                         | New member | App, web | 4     | 2          | Mocked   | Name (required) and headline. No photo: uploads do not exist yet, and the step says so. Kept on the device only; nothing is sent and no account is created. Tested                                                                    |
| ONB-07 | Privacy defaults and notifications               | New member | App, web | 4     | 2          | Mocked   | Explains private-by-default and that adding work transfers no rights; an acknowledgement is required. Notification choices are stored but nothing is sent. Kept on the device only; nothing is sent and no account is created. Tested |
| ONB-08 | Your next steps checklist                        | New member | App, web | 4     | 2          | Mocked   | Summary and next steps that open real screens; unavailable steps are text, not links. Kept on the device only; nothing is sent and no account is created. Tested                                                                      |
| ONB-09 | Register an organization                         | Member     | Web, app | 7*    | 2          | Designed |                                                                                                                                                                                                                                       |
| ONB-10 | Request investor status                          | Member     | Web      | New*  | 2          | Designed |                                                                                                                                                                                                                                       |

## Home

| ID      | Screen              | Who                           | Surface  | Phase | Workstream | Status   | Notes                                                                                                          |
| ------- | ------------------- | ----------------------------- | -------- | ----- | ---------- | -------- | -------------------------------------------------------------------------------------------------------------- |
| HOME-01 | Home feed           | Member                        | App, web | 5     | 2          | Tested   | Functional on web and mobile against `GET /v1/feed`; synthetic data only; read-only (no posting or engagement) |
| HOME-02 | Agency news article | Member, visitor (public news) | App, web | 5*    | 2          | Designed |                                                                                                                |
| HOME-03 | Post and comments   | Member                        | App, web | 5     | 2          | Designed |                                                                                                                |
| HOME-04 | Create a post       | Member                        | App, web | 5     | 2          | Designed |                                                                                                                |

## Discover

| ID      | Screen                                          | Who    | Surface  | Phase | Workstream | Status   | Notes                                                                                                                                    |
| ------- | ----------------------------------------------- | ------ | -------- | ----- | ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| DISC-01 | Discover                                        | Member | App, web | 4     | 2          | Tested   | Functional on web and mobile against `GET /v1/discover`; synthetic data                                                                  |
| DISC-02 | Search results: people, projects, organizations | Member | App, web | 4     | 2          | Tested   | People, projects and organizations; text search, counts, paging; people open profiles; project and organization detail screens not built |
| DISC-03 | Filters                                         | Member | App, web | 4     | 2          | Tested   | Discipline group, location, availability; inline controls (no separate sheet yet)                                                        |
| DISC-04 | Saved searches                                  | Member | App, web | 4     | 2          | Designed |                                                                                                                                          |

## Opportunities

| ID     | Screen                          | Who    | Surface  | Phase | Workstream | Status   | Notes                                                                                                                                                                                   |
| ------ | ------------------------------- | ------ | -------- | ----- | ---------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OPP-01 | Opportunities                   | Member | App, web | 7     | 3          | Tested   | Functional on web and mobile against `GET /v1/opportunities`: type, discipline, location and paid filters, search, paging; synthetic data                                               |
| OPP-02 | Opportunity detail              | Member | App, web | 7     | 3          | Tested   | Functional on web and mobile against `GET /v1/opportunities/:id`: requirements, eligibility, materials, rights notice, closed and not-found states                                      |
| OPP-03 | Apply and submit                | Member | App, web | 7     | 3          | Mocked   | Draft only, held on the device (browser storage on web, memory on mobile). Validation, error and complete states tested. Nothing is sent: sending needs accounts (D7) and media storage |
| OPP-04 | Submission confirmed            | Member | App, web | 7     | 3          | Designed |                                                                                                                                                                                         |
| OPP-05 | Saved opportunities             | Member | App, web | 7     | 3          | Designed |                                                                                                                                                                                         |
| OPP-06 | My applications tracker         | Member | App, web | 7     | 3          | Designed |                                                                                                                                                                                         |
| OPP-07 | Application detail and timeline | Member | App, web | 7     | 3          | Designed |                                                                                                                                                                                         |
| OPP-08 | Events and RSVP                 | Member | App, web | 7     | 3          | Mocked   | Events are listed and readable from the API; the request for a place is a local draft only. No calendar or attendee list yet                                                            |

## Messages

| ID     | Screen           | Who    | Surface  | Phase | Workstream | Status | Notes                                                                                                                                                                                                                    |
| ------ | ---------------- | ------ | -------- | ----- | ---------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MSG-01 | Inbox            | Member | App, web | 6     | 2          | Mocked | Inbox with Unread and Requests filters, unread counts, verified markers and what each conversation is about. Nothing can be sent. Read-only: one fictional member's data from the API behind `DEMO_CONTENT`. Tested      |
| MSG-02 | Conversation     | Member | App, web | 6     | 2          | Mocked | Messages by day, links to the profile and the opportunity. No composer: replying needs accounts (D7). Read-only: one fictional member's data from the API behind `DEMO_CONTENT`. Tested                                  |
| MSG-03 | Message requests | Member | App, web | 6     | 2          | Mocked | Requests kept apart from the inbox; one message each; a safety warning on unverified senders. No accept, decline, block or report yet. Read-only: one fictional member's data from the API behind `DEMO_CONTENT`. Tested |

## Notifications

| ID     | Screen                | Who    | Surface  | Phase | Workstream | Status | Notes                                                                                                                                                                                                                   |
| ------ | --------------------- | ------ | -------- | ----- | ---------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NTF-01 | Notifications         | Member | App, web | 6     | 2          | Mocked | Grouped by Today, This week and Earlier; Unread filter; each leads to its conversation, listing or profile. Cannot be marked as read. Read-only: one fictional member's data from the API behind `DEMO_CONTENT`. Tested |
| NTF-02 | Notification settings | Member | App, web | 6     | 2          | Mocked | The same four choices as setup, kept on the device; account and security notices always on. Nothing is delivered. Tested                                                                                                |

## Profile

| ID     | Screen                           | Who    | Surface  | Phase | Workstream | Status   | Notes                                                                                                                                                                                    |
| ------ | -------------------------------- | ------ | -------- | ----- | ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRO-01 | My profile                       | Member | App, web | 4     | 2          | Mocked   | Shows the device draft exactly as a visitor would receive it (same rule and same component as public profiles), or a way into Creator Studio. Tested. Not published: needs accounts (D7) |
| PRO-02 | Member profile, as others see it | Member | App, web | 4     | 2          | Tested   | Functional on web and mobile against `GET /v1/people/:id`; read-only: no connect or message actions until accounts exist                                                                 |
| PRO-03 | Connections and followers        | Member | App, web | 5     | 2          | Designed |                                                                                                                                                                                          |
| PRO-04 | Edit profile                     | Member | App, web | 4     | 2          | Mocked   | Name, headline, city, About, availability, experience. Kept on the device only. Tested                                                                                                   |

## Creator Studio

| ID     | Screen                                                   | Who    | Surface  | Phase | Workstream | Status   | Notes                                                                                                                   |
| ------ | -------------------------------------------------------- | ------ | -------- | ----- | ---------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| STU-01 | Creator Studio overview                                  | Member | App, web | 4     | 2          | Mocked   | Profile strength, next steps, sections, counts by visibility, clear studio, fictional sample. Device draft only. Tested |
| STU-02 | Roles and disciplines                                    | Member | App, web | 4     | 2          | Mocked   | Up to six disciplines across six groups, one primary. Tested                                                            |
| STU-03 | Media library: headshots, reels, music, artwork, samples | Member | App, web | 4     | 2          | Mocked   | Items are listed by title, type and description; no files (needs media storage and accounts). Tested                    |
| STU-04 | Upload with rights confirmation                          | Member | App, web | 4     | 2          | Designed | The rights confirmation exists on the add forms; uploading does not                                                     |
| STU-05 | Media item editor                                        | Member | App, web | 4     | 2          | Designed | Only visibility can be changed on an existing item so far                                                               |
| STU-06 | Résumé and credits                                       | Member | App, web | 4     | 2          | Mocked   | Credits add and remove with validation. No résumé file upload. Tested                                                   |
| STU-07 | Skills and experience                                    | Member | App, web | 4     | 2          | Mocked   | Skills and languages lists (up to eight each). Tested                                                                   |
| STU-08 | Written works: screenplays, scripts, pitch decks         | Member | Web, app | 4     | 2          | Mocked   | Works listed by title, type and logline with a rights confirmation; never public. No files. Tested                      |
| STU-09 | Project editor: logline, team, materials, access         | Member | Web, app | 4     | 2          | Designed |                                                                                                                         |
| STU-10 | My submissions and shares                                | Member | App, web | 7     | 2          | Designed |                                                                                                                         |
| STU-11 | Visibility and access requests                           | Member | App, web | 4     | 2          | Mocked   | Visibility per item (Only me, On request, Members, Public), private by default. Access requests are not built           |

## Settings

| ID     | Screen                         | Who    | Surface  | Phase | Workstream | Status     | Notes                                            |
| ------ | ------------------------------ | ------ | -------- | ----- | ---------- | ---------- | ------------------------------------------------ |
| SET-01 | Settings                       | Member | App, web | 1     | 2          | Scaffolded | Appearance and version rows only, inside Profile |
| SET-02 | Account, security and devices  | Member | App, web | 1     | 2          | Designed   |                                                  |
| SET-03 | Privacy and blocking           | Member | App, web | 5     | 2          | Designed   |                                                  |
| SET-04 | Your data and account deletion | Member | App, web | 1     | 2          | Designed   |                                                  |
| SET-05 | Help and report a problem      | Member | App, web | 5     | 2          | Designed   |                                                  |

## Partner workspace

| ID     | Screen                              | Who              | Surface  | Phase | Workstream | Status   | Notes                                                                                                                                                                                                                                                                                                                                                        |
| ------ | ----------------------------------- | ---------------- | -------- | ----- | ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ORG-01 | Partner dashboard                   | All seats        | Web, app | 7     | 4          | Mocked   | Web and mobile: listing counts and applicant numbers for the seat, verification summary. One person can hold seats in several organizations. Read-only: one fictional person's seats from the API behind `DEMO_CONTENT`. Tested                                                                                                                              |
| ORG-02 | Organization profile and editor     | Admin, Owner     | Web      | 7     | 4          | Mocked   | Web: the profile is shown and each seat is told whether it may edit. The editor is not built. Read-only: one fictional person's seats from the API behind `DEMO_CONTENT`. Tested                                                                                                                                                                             |
| ORG-03 | Verification status                 | Admin, Owner     | Web, app | 7*    | 4          | Mocked   | Web and mobile: state, what the agency asks for, and what is still needed. Nothing can be submitted; a seat without access is told so. Read-only: one fictional person's seats from the API behind `DEMO_CONTENT`. Tested                                                                                                                                    |
| ORG-04 | Team and seats                      | Admin, Owner     | Web      | 7*    | 4          | Mocked   | Web: seats, roles, invitations and seat usage. No inviting or changing seats; a seat without access is told so. Read-only: one fictional person's seats from the API behind `DEMO_CONTENT`. Tested                                                                                                                                                           |
| ORG-05 | Listings                            | Recruiter, Admin | Web, app | 7     | 4          | Mocked   | Web and mobile: drafts, listings with the agency, published and closed, with what the seat may do next as text. No editor and no sending for approval. Read-only: one fictional person's seats from the API behind `DEMO_CONTENT`. Tested                                                                                                                    |
| ORG-06 | Listing editor and submission terms | Recruiter, Admin | Web      | 7     | 4          | Mocked   | Web: a listing written as a draft on the device, with validation, an error summary and the fixed submission terms. Nothing is sent to the agency; no preview and no custom questions yet. Tested                                                                                                                                                             |
| ORG-07 | Applicant review board              | Recruiter, Admin | Web, app | 7     | 4          | Mocked   | Web and mobile: applicants by stage with counts that match the dashboard. No deciding, no paging. Read-only: invented applicants from the API behind `DEMO_CONTENT`. Tested                                                                                                                                                                                  |
| ORG-08 | Applicant detail                    | Recruiter, Admin | Web, app | 7     | 4          | Mocked   | Web and mobile: what the person sent to this listing, the terms that apply, answers and team notes. No files, no decisions, no adding notes. Read-only: invented data from the API behind `DEMO_CONTENT`. Tested                                                                                                                                             |
| ORG-09 | Shortlists and team notes           | All seats        | Web, app | 7     | 4          | Mocked   | Web and mobile: the organization's shortlists and the people on each, linked to their application or public profile. One list per listing with shortlisted applicants, plus lists saved from talent search. No adding, removing or notes. Read-only: invented data from the API behind `DEMO_CONTENT`. Tested                                                |
| ORG-10 | Talent search                       | Recruiter, Admin | Web, app | 7     | 4          | Mocked   | Web only: search of public profiles (the same data as Discover) by word, discipline, location and availability, showing which of the organization's shortlists each person is on. No saving or messaging. A seat without talent search gets no results. Not on mobile yet: the Discover tab searches the same profiles. Tested                               |
| ORG-11 | Organization inbox                  | Recruiter, Admin | Web, app | 6     | 4          | Mocked   | Web and mobile: the organization's shared conversations by status, and one conversation showing which seat holder wrote for the organization. Linked to the application and public profile. No replying, closing or new messages. A Reviewer seat gets no conversations from the server. Read-only: invented data from the API behind `DEMO_CONTENT`. Tested |
| ORG-12 | Reports                             | Admin, Owner     | Web      | 7     | 4          | Mocked   | Web: totals and a table of counts per listing, matching the dashboard and review boards. Counts only; no applicant is named. No date ranges or downloads. Recruiter and Reviewer seats get no numbers from the server. Read-only: invented data from the API behind `DEMO_CONTENT`. Tested                                                                   |
| ORG-13 | Plan and invoices                   | Owner            | Web      | 8     | 4          | Designed |                                                                                                                                                                                                                                                                                                                                                              |
| ORG-14 | Single sign-on settings             | Owner            | Web      | 8     | 4          | Designed |                                                                                                                                                                                                                                                                                                                                                              |

## Investor

| ID     | Screen                                       | Who           | Surface  | Phase | Workstream    | Status   | Notes |
| ------ | -------------------------------------------- | ------------- | -------- | ----- | ------------- | -------- | ----- |
| INV-01 | Investor status                              | Investor      | Web, app | New*  | 5 (needs D12) | Designed |       |
| INV-02 | Discover projects                            | Investor      | Web, app | New*  | 5 (needs D12) | Designed |       |
| INV-03 | Project overview                             | Investor      | Web, app | New*  | 5 (needs D12) | Designed |       |
| INV-04 | Request pitch access                         | Investor      | Web, app | New*  | 5 (needs D12) | Designed |       |
| INV-05 | My access requests                           | Investor      | Web, app | New*  | 5 (needs D12) | Designed |       |
| INV-06 | Document room                                | Investor      | Web      | New*  | 5 (needs D12) | Designed |       |
| INV-07 | Request an introduction                      | Investor      | Web, app | New*  | 5 (needs D12) | Designed |       |
| INV-08 | Investor requests on my project (owner side) | Project owner | Web, app | New*  | 5 (needs D12) | Designed |       |

## Agency admin

| ID     | Screen                             | Who                                 | Surface   | Phase | Workstream | Status     | Notes                                                                                                                               |
| ------ | ---------------------------------- | ----------------------------------- | --------- | ----- | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| ADM-01 | Staff sign-in with two-factor      | Agency staff                        | Admin web | 1–2*  | 6          | Designed   | Not built. Preview mode stands in for staff sign-in in local and test only; with it off every admin route is 401                    |
| ADM-02 | Overview and queues                | Agency staff                        | Admin web | 1–2*  | 6          | Tested     | Functional in `apps/admin` against `GET /admin/v1/overview`; queues limited to the role; synthetic counts                           |
| ADM-03 | People                             | Support, Moderator                  | Admin web | 1–2*  | 6          | Scaffolded | Module page in `apps/admin` with a planned-state message; permission-aware; no behaviour                                            |
| ADM-04 | Person detail and actions          | Support, Moderator                  | Admin web | 1–2*  | 6          | Designed   |                                                                                                                                     |
| ADM-05 | Organization verification queue    | Verification                        | Admin web | 7*    | 6          | Tested     | Functional against `GET /admin/v1/verification-cases`; longest-waiting first, with checks as evidence; synthetic organizations      |
| ADM-06 | Verification review                | Verification                        | Admin web | 7*    | 6          | Tested     | Decision in the queue card: approve or deny with a required reason, audited before it applies; synthetic cases reset on API restart |
| ADM-07 | Partner seat management            | Verification, Support               | Admin web | 7*    | 6          | Designed   |                                                                                                                                     |
| ADM-08 | Listing approval queue             | Moderator, Verification             | Admin web | 7     | 6          | Scaffolded | Module page in `apps/admin` with a planned-state message; permission-aware; no behaviour                                            |
| ADM-09 | Listing review                     | Moderator, Verification             | Admin web | 7     | 6          | Designed   |                                                                                                                                     |
| ADM-10 | Reports queue                      | Moderator                           | Admin web | 5     | 6          | Scaffolded | Module page in `apps/admin` with a planned-state message; permission-aware; no behaviour                                            |
| ADM-11 | Report review and action           | Moderator                           | Admin web | 5     | 6          | Designed   |                                                                                                                                     |
| ADM-12 | Appeals                            | Moderator (a different one)         | Admin web | 5     | 6          | Designed   |                                                                                                                                     |
| ADM-13 | Submission oversight and takedowns | Moderator                           | Admin web | 7     | 6          | Scaffolded | Module page in `apps/admin` with a planned-state message; permission-aware; no behaviour                                            |
| ADM-14 | Agency news publishing             | Editor permission                   | Admin web | 5*    | 6          | Scaffolded | Module page in `apps/admin` with a planned-state message; permission-aware; no behaviour                                            |
| ADM-15 | Investor status review             | Verification                        | Admin web | New*  | 6          | Designed   |                                                                                                                                     |
| ADM-16 | Insights                           | Analyst                             | Admin web | 9     | 6          | Scaffolded | Module page in `apps/admin` with a planned-state message; permission-aware; no behaviour                                            |
| ADM-17 | Audit log                          | Super admin; own actions for others | Admin web | 1–2*  | 6          | Tested     | Functional against `GET /admin/v1/audit-log` on a real append-only PostgreSQL table; own-records or all-records scope by role       |
| ADM-18 | Staff roles and access             | Super admin                         | Admin web | 1–2*  | 6          | Scaffolded | Roles and permissions are defined and enforced in code; the management screen is a planned-state page                               |
