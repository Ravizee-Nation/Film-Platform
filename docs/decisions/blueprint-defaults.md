# Defaults taken from the draft blueprint

The Master UI/UX Blueprint is a draft. Where implementation needed an answer the owner has not yet
approved, the code takes a safe, reversible default and records it here. Each row can be changed in a
small follow-up without rework.

| Ref  | Default taken                                                                                                                   | Why it is safe to reverse                                                      | Blueprint item             | Owner decision |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------- | -------------- |
| BD-1 | Home is the first of five tabs; Discover moves to second                                                                        | Tabs come from one list in `packages/ui/src/sections.ts`                       | UX-1                       | Pending        |
| BD-2 | Notifications is a header bell, not a tab                                                                                       | One component per app; the destination is defined once                         | UX-2                       | Pending        |
| BD-3 | The feed is public while it serves only synthetic content                                                                       | It contains no personal data. It moves behind sign-in when real content exists | Section 4                  | Pending        |
| BD-4 | Synthetic content is on by default in local and test, off in staging, and refused in production (`DEMO_CONTENT`)                | A single environment setting                                                   | Constraint: synthetic data | Pending        |
| BD-5 | Feed cards show applause and comment counts but no buttons to applaud, comment, save, follow or report                          | Those actions need member accounts; showing dead buttons would mislead         | Section 9                  | Pending        |
| BD-6 | Feed links ("View casting call") open the relevant section until detail screens exist                                           | One mapping per app                                                            | Section 3                  | Pending        |
| BD-7 | Working product name stays "Film Platform" in the interface                                                                     | D3 is open; the name is one string per app                                     | UX-8                       | Pending (D3)   |
| BD-8 | The investor legal-review decision is numbered **D12** (the blueprint called it D11, which is already the paid-services budget) | Naming only                                                                    | UX-5                       | Pending        |
