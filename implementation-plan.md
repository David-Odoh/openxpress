# openxpress: Implementation Plan

## Context

The repo has only `project-scope.md` (what the MVP must do, Milestones 0–6, 50 acceptance criteria) and `tech-stack.md` (TypeScript, pnpm workspaces, Fastify + Zod, PostgreSQL + Drizzle, pg-boss worker, Next.js web, Expo rider app, Better Auth, Docker Compose + Caddy). Scope §17.1 says to propose a milestone plan before building. This plan splits the work into small tasks (roughly 0.5–2 days for one developer each), grouped into phases that follow the scope's milestones. Each phase ends with a "done when" check and lists the acceptance criteria (AC#, from scope §14) it must pass.

**Deliverable once approved:** save this plan as `implementation-plan.md` in the project root, next to the scope and tech-stack documents. No code is written until the plan is approved.

**Conventions for every task**
- Business rules live in `apps/api/src/modules/<area>/` and don't depend on Fastify, Drizzle or providers (tech-stack §4.1).
- Each state-changing endpoint follows the transaction recipe in tech-stack §4.2: lock order row → check idempotency key → check rules → write change, history, audit, idempotency result and jobs together.
- Each endpoint has a response schema for its audience (§4.4). Tests check raw responses for private fields.
- Each task ships with tests: Vitest unit tests for rules, and Testcontainers PostgreSQL tests for transactions and constraints.

---

## Phase 0: Decisions and field tests (Milestone 0)

Mostly owner decisions and throwaway spikes. Nothing here is production code.

- [ ] **0.1** Run the rider phone survey; approve the list of models and Android versions to test (D2).
- [ ] **0.2** Compare map tile providers (Lagos coverage, terms, cost, privacy); get approval.
- [ ] **0.3** Estimate the full monthly cost (VPS, backups, tiles, email, uptime, error reporting) against the $50 limit.
- [ ] **0.4** Set Milestone 0 targets: tracking gaps, page-update intervals, launch volume, rider data use (set before field tests).
- [ ] **0.5** Set operating limits that have no default (rider response time, outdated-location threshold, max shift length, bus-stop distance, session length, etc.).
- [ ] **0.6** Collect the remaining "before building" answers: D3 and D4 open parts.
- [ ] **0.7** Recheck Android developer verification rules and Nigeria's date.
- [ ] **0.8** **Rider phone spike:** Expo dev build with `expo-location` + task manager + foreground service, FCM via `expo-notifications`, SQLite outbox, MapLibre map, Google Maps link.
- [ ] **0.9** Full-shift field test in Lagos on the approved phones (locked screen, Google Maps open, battery saver, weak/no signal, restart, swipe away, force-stop, permission removed). Record gaps, battery and data use.
- [ ] **0.10** Decide on the location library from the results: confirm `expo-location`, or plan the Kotlin foreground-service module, or escalate to the owner.
- [ ] **0.11** **Server spike:** competing deliver vs cancel on real PostgreSQL (exactly one wins); idempotent retry; pg-boss job saved in the same Drizzle transaction and removed on rollback; wrong-code count survives rollback.
- [ ] **0.12** **Better Auth spike:** phone + password with no SMS; OTP routes, sign-up and self-service reset disabled; email placeholder if needed; one session under concurrent sign-ins; expired session doesn't block; lost-phone reset + revoke-all is atomic or has a safe recovery design.
- [ ] **0.13** Write a short architecture note, data model (ERD of scope §12) and confirm this plan; update `tech-stack.md` with spike results.

**Done when:** main technical risks are tested, the location library is chosen, and needed scope changes are approved.

---

## Phase 1: Project foundation

- [x] **1.1** Create pnpm workspace: `apps/api`, `apps/web`, `apps/rider`, `packages/contracts`, `packages/db`, `infra`, `docs`. Pin versions, commit lockfile, add `LICENSE` (MIT) once the copyright holder is confirmed.
- [x] **1.2** Shared tooling: TypeScript configs, ESLint, Prettier, Vitest, CI pipeline (lint, typecheck, tests).
- [x] **1.3** Docker Compose for local dev: PostgreSQL, API, worker, web, Caddy. Secrets as mounted files.
- [x] **1.4** Fastify app skeleton: config loading, Zod type provider with response schemas (confirm undeclared fields are stripped), OpenAPI output, health check.
- [x] **1.5** Pino logging with redaction rules for codes, tokens, OTPs, passwords, contacts and coordinates; token stripping for URL logs.
- [ ] **1.6** Drizzle setup in `packages/db` with reviewed SQL migrations; Testcontainers test helper.
- [ ] **1.7** Worker process skeleton with pg-boss; helper to enqueue a job inside a Drizzle transaction.
- [ ] **1.8** Core helpers: transaction-with-order-lock, idempotency-key store (tied to user + action, rejects reuse with different payload), audit event writer (no secrets), status history writer.
- [ ] **1.9** Crypto module: AES-256-GCM with key versions and record-bound associated data; HMAC lookup with a separate key; key files loaded from mounts.
- [ ] **1.10** `CompanySettings` table and admin-only settings service (branding, contacts, hub, hours, time zone, currency, operating limits) with launch defaults (Lagos, `Africa/Lagos`, NGN).
- [ ] **1.11** Contracts package: client-safe Zod schemas and generated API client; rule that server-only schemas stay out.
- [ ] **1.12** Next.js app skeleton (standalone output, Tailwind, shadcn/ui, TanStack Query) with separate route groups: admin, recipient, business, public. Settings loaded at runtime, no `NEXT_PUBLIC_*` company settings.
- [ ] **1.13** Expo rider app skeleton with dev build, company build config (name, icon, package, API URL, Firebase), SecureStore and SQLite set up.

**Done when:** `docker compose up` runs all services, CI passes, and a sample transactional endpoint writes audit + history + job atomically under test.

---

## Phase 2: Staff, riders and shifts (Milestone 1)

- [ ] **2.1** Schema: `StaffUser`, `Rider`, `RiderShift` (partial unique index: one active shift per rider).
- [ ] **2.2** Better Auth integration: database sessions, cookie cache off; admin web sign-in; role checks that keep admins on web routes and riders on rider routes.
- [ ] **2.3** First-admin setup command (A1).
- [ ] **2.4** Admin account management; block disabling the last active admin.
- [ ] **2.5** Rider phone + password sign-in with one-session rule enforced under concurrent sign-ins; expired sessions don't block.
- [ ] **2.6** Admin actions: end rider sessions; lost-phone reset (password reset + end all sessions + audit, retry-safe). Ending sessions doesn't touch shift/custody (A45).
- [ ] **2.7** Rider CRUD: name, phone (normalized), status `ACTIVE/INACTIVE/SUSPENDED`, rider type, bike ownership, registration, make, model.
- [ ] **2.8** Shift API: clock in, clock out (server-only, not queued); `BUSY` derived from active orders. Clock-out-with-parcels block is added in Phase 6.
- [ ] **2.9** Admin rider list and detail pages: status, shift, active order count.
- [ ] **2.10** Rider app: sign-in, sign-out, clock in/out screens.

**Covers:** AC1, AC2.

---

## Phase 3: Orders, assignment and push (Milestone 1)

- [ ] **3.1** Schema: basic `Customer` (name, contacts, status), `Area`, `BusStop`. Admin CRUD for areas and basic customers.
- [ ] **3.2** Schema: `Order` (unique reference, addresses, areas, landmarks, pins, parcel details, status, custody, typed-in fee and source), `StatusHistory`.
- [ ] **3.3** Order state machine module: allowed-transitions table from scope §8.1 as data; rejects everything else; unit tests for every pair.
- [ ] **3.4** Create order API + admin form (mobile-friendly), with map pin picker (MapLibre) for pickup and drop-off. Generates delivery code and recipient link (Phase 4 crypto).
- [ ] **3.5** Edit order before pickup; order search and filters (reference, status, customer, recipient, rider, date) with pagination.
- [ ] **3.6** Order detail page: status, assignment, custody, attempt, charge and audit history tabs; codes never shown.
- [ ] **3.7** Schema: `DeliveryAssignment`, `AssignmentRejection`; partial unique index for one active assignment.
- [ ] **3.8** Assign: active + clocked-in rider, both pins set, offline warning (A4). Reassign before pickup; remove rider → `CREATED` (A5). Each with admin and reason.
- [ ] **3.9** Rider accept / reject (optional reason) → order stays `ASSIGNED`, assignment `REJECTED`.
- [ ] **3.10** Cancel before pickup with reason.
- [ ] **3.11** Push: FCM HTTP v1 sender in worker, device-token registration, jobs for assign / reassign / remove / cancel.
- [ ] **3.12** No-response check: scheduled job + query-time check flags assignments past the response limit, without status change.
- [ ] **3.13** Admin dashboard: status totals (failed and cancelled separate, valid orders only), active orders, shortcuts.
- [ ] **3.14** M1 work queues: needs assignment, rejected, no response, delivery-code lockouts.

**Covers:** AC3, AC4, AC7, AC8, AC10.

---

## Phase 4: Pickup, delivery, codes and recipient page (Milestone 1)

- [ ] **4.1** Schema: `DeliveryCode` (encrypted, key version, attempt counters), `RecipientTrackingLink` (encrypted token + HMAC lookup, expiry, revoked), `CustodyTransfer`, `DeliveryAttempt`, `OrderCharge`. Partial unique indexes from scope §12.5.
- [ ] **4.2** Pickup confirmation as one transaction: `ACCEPTED → PICKED_UP`, custody `SENDER → RIDER`, order becomes valid, fee becomes charge, attempt 1 opens.
- [ ] **4.3** Rider code entry: checks status, custody, assignment, shift and code in one locked operation; wrong-code count persists outside the rolled-back transaction; locks after 5 (A21).
- [ ] **4.4** Delivery closure: status, custody → `RECIPIENT`, assignment `COMPLETED`, attempt outcome, code invalidated, closure method recorded with rider involved.
- [ ] **4.5** Admin closure: `ADMIN_CODE` (separate attempt limit) and `ADMIN_OVERRIDE` (reason + recipient-has-parcel confirmation).
- [ ] **4.6** Admin code reveal (status-limited, audited) and link copy (alone or with message, audited).
- [ ] **4.7** Recipient page: lookup by HMAC, access check on every request, sender name, areas only, public status labels and merged timeline, code only when usable, support contact. `no-referrer`, `no-store`, no third-party resources, safe link preview.
- [ ] **4.8** Unified "link unavailable" response for expired, revoked, deleted and unknown tokens; rate limits that tolerate shared mobile IPs.
- [ ] **4.9** Link lifecycle: 30-day max age, 24h after delivery, immediate revoke and token delete on cancel; cleanup job that is rerun-safe and never the thing that ends access.
- [ ] **4.10** Concurrency tests: delivery vs cancellation, double submission, wrong rider.
- [ ] **4.11** Audience response tests: rider and sender responses never include the code; recipient never sees addresses, rider name or coordinates.

**Covers:** AC5, AC11–AC17, AC19.

---

## Phase 5: Rider app flow (Milestone 1)

- [ ] **5.1** Order list (active and recent) with refresh on push and on interval; new-assignment accept/reject.
- [ ] **5.2** Order detail: exact locations, contacts, parcel details, instructions; MapLibre map with labeled, different-colored pickup and drop-off pins.
- [ ] **5.3** "Get directions" opens Google Maps with the selected location.
- [ ] **5.4** Confirm pickup and code entry screens (code entry online-only, clear lockout message).
- [ ] **5.5** SQLite outbox: idempotency key + phone time per action, Pending state, retry with backoff, survives restart, tied to the rider account (A46).
- [ ] **5.6** Conflict handling: show conflict and current status; never overwrite newer data.
- [ ] **5.7** Shared-phone sign-out guard: unsent actions must be sent or handled before switching riders.
- [ ] **5.8** Maestro flows for sign-in → accept → pickup → deliver.
- [ ] **5.9** M1 end-to-end internal test: several deliveries from creation to verified closure (Playwright for admin, Maestro for rider).

**Covers:** AC6, AC9, AC45. **Milestone 1 done when** the internal test passes.

---

## Phase 6: Problem handling (Milestone 2)

Settle D6–D10 before starting (defaults apply if no answer).

- [ ] **6.1** Schema + API: `PickupIssue`; rider reports, admin resolves; order stays `ACCEPTED` (A10). Queue: pickup problems.
- [ ] **6.2** Failed delivery: predefined reasons ("Other" needs notes), rider or admin on their behalf (A6); admin confirms responsibility (A17). Queue: failed deliveries.
- [ ] **6.3** Retry approval: admin only, `FREE/PAID` with typed fee, reason; new numbered attempt; retry charge created; push to rider.
- [ ] **6.4** "Not attempted" outcome for retries that never go out; admin voids charge with reason (A18).
- [ ] **6.5** `IMPOSSIBLE` flag: set/clear/share with internal and sender-facing reasons; blocks new delivery assignments and retries but not transfers or returns.
- [ ] **6.6** Cancel from `FAILED_DELIVERY` for lost/stolen/destroyed with matching flag and custody (A9).
- [ ] **6.7** Schema: `RiderHandoffCode` (per business day, unique per day, attempt-limited, admin reset). Rider app shows own code.
- [ ] **6.8** Rider-to-rider handoff: enter code → show name → confirm; assignment and custody change together; blocked while an admin transfer is pending.
- [ ] **6.9** Admin transfer after pickup: pending transfer, current rider keeps custody and code access; new rider or admin confirms; new rider can decline; cancelled if delivered first. Queue: pending transfers.
- [ ] **6.10** Hub receipt: admin confirms, assignment `COMPLETED`, custody → `HUB`; record sender-notified time. Queue: parcels at hub.
- [ ] **6.11** Hub send-out: assign → accept/reject → rider confirms receipt; no new attempt or fee if attempt still open (A15, A16).
- [ ] **6.12** Return trips and `RETURNED`: return-purpose assignment, admin records sender receipt (who, when, notes).
- [ ] **6.13** Sender recall path (failed with recall reason → returned), not counted as rider failure (A11).
- [ ] **6.14** Shift rules: block clock-out with parcels; admin ends shift with reason without changing custody; sign-out rules (A26); suspended rider default (D9).
- [ ] **6.15** Code replacement (resets lockout), link replacement and extension; expiring-links warning queue.
- [ ] **6.16** Closure corrections: restore previous status, admin confirms custody, reopen/keep attempt, restore or create assignment, new link and code (A12).
- [ ] **6.17** Extend rider outbox to problem actions and transfers; push for handoffs, transfers and retries.
- [ ] **6.18** Concurrency tests for handoff vs delivery, transfer vs delivery; full problem-path integration tests.

**Covers:** AC15 (M2 part), AC17 (returns), AC18, AC19 (M2 part), AC20–AC32, AC45 (M2 part). **Done when** every problem path ends in an allowed outcome with clear custody.

---

## Phase 7: Customers and pricing (Milestone 3)

- [ ] **7.1** Full customer record (all scope §10.1 fields), readable customer IDs, calculated delivery total.
- [ ] **7.2** Manual balance changes with `CustomerBalanceChange` history.
- [ ] **7.3** Schema + admin pages: `PriceList` (one general, at most one per customer), `PriceEntry` by directional route, unique current price per route.
- [ ] **7.4** Fee suggestion service: customer list first, labeled general fallback, typed fee when neither has it (A31).
- [ ] **7.5** Order form fee panel: one-off fee, update selected list, add missing route, create customer list; warning before general list change (A32). Save fee source on order.
- [ ] **7.6** Paid retry suggests original delivery fee (A34); charge adjustments with reason, original kept (A33).
- [ ] **7.7** Order total calculation (fee + paid retries ± adjustments, excluding voided); tests that price changes don't affect existing orders.

**Covers:** AC33–AC36.

---

## Phase 8: Location (Milestone 4)

- [ ] **8.1** Rider app permission gate: work screens blocked without foreground + background permission; help, support contacts and sign-out only. GPS/network loss doesn't block.
- [ ] **8.2** Background tracking per Phase 0 decision (expo-location or Kotlin module), with visible "location sharing on" indicator and bounded local point buffer.
- [ ] **8.3** Schema + ingest API: `RiderLocation` (phone and server time), reject points outside shift, accept delayed in-shift points without showing them as current.
- [ ] **8.4** Permission-removed and outdated-location alerts; online status from last contact. Queue: rider alerts.
- [ ] **8.5** Closing-time reminder push; max-shift-length job plus request-time check ends shift and alerts admin (A27).
- [ ] **8.6** Admin live map: exact locations, update times, online and outdated warnings; location-history access logged.
- [ ] **8.7** Haversine nearest bus stop/area service with distance limit; "area unavailable" fallback (A28).
- [ ] **8.8** Recipient page approximate area, only when all scope §9.3 conditions hold; response tests for no coordinates.
- [ ] **8.9** Rider app shows own area / nearest bus stop.
- [ ] **8.10** Location retention: batched deletion job (30-day default). Recipient-contact removal for riders after the configured period (A29).
- [ ] **8.11** Field test of the production build on supported phones against Milestone 0 targets; document gaps.

**Covers:** AC37–AC40.

---

## Phase 9: Business and public pages (Milestone 5)

- [ ] **9.1** Schema: `CustomerAccessEmail`, `BusinessAccessLink`, `BusinessOtp`, `BusinessSession`; admin manages email list and replaces business link (A25).
- [ ] **9.2** OTP request: list check before sending, identical response and timing for unlisted emails, resend limits; OTP email via worker + SMTP (Nodemailer), no OTP in job data.
- [ ] **9.3** OTP verify: 10-minute expiry, 5 attempts, single use; session tied to one customer link + email, 24h. Email removal or link replacement revokes sessions immediately.
- [ ] **9.4** Business pages: current orders, history, exact pickup/drop-off, attempts with sender-facing reasons, shared `IMPOSSIBLE` info, approximate rider area. No error-reporting script.
- [ ] **9.5** Cross-customer access tests, including an email allowed for several customers.
- [ ] **9.6** Public Home and Contact us pages from company settings.
- [ ] **9.7** Request delivery form: one pickup, many drop-offs, spam protection, clear "this isn't an order" message, no prices.
- [ ] **9.8** Schema + admin: `DeliveryRequest`, `RequestDropoff`; new-requests queue; decline with reason.
- [ ] **9.9** Customer match suggestions by normalized phone/email (never auto-linked); convert each drop-off into one order, idempotent.

**Covers:** AC40 (M5 part), AC41–AC44.

---

## Phase 10: Reports, hardening, launch and pilot (Milestone 6)

- [ ] **10.1** Rider report: date and rider-type filters; deliveries, failed attempts, retries, handoffs, rejections, closures by method, overrides; credit rules and corrected outcomes (A36).
- [ ] **10.2** Override report grouped by admin and rider, with reasons and order links.
- [ ] **10.3** UI states pass: loading, empty, error, success, pending, outdated, locked; not color-only.
- [ ] **10.4** Error reporting (Sentry-compatible, optional): scrubbing rules, no browser SDK on recipient/business pages, replay off.
- [ ] **10.5** Production infra: Caddy HTTPS + token log stripping, pgBackRest to off-server encrypted storage, separate key backup, uptime check, alerts for failed jobs, low disk and failed backups.
- [ ] **10.6** APK release pipeline: Expo prebuild + Gradle, signed numbered APKs over HTTPS, minimum-version check in API, outbox-safe upgrades, signing key backup.
- [ ] **10.7** Build and update rider apps for two test companies without source changes.
- [ ] **10.8** Load test: 1,000 orders/day, 50 riders, 5 admins, location uploads and polling.
- [ ] **10.9** Security review (web, mobile, API, cross-customer and cross-rider access) and privacy review (D15, Nigerian legal review).
- [ ] **10.10** Recovery test: fresh VPS install, upgrade, restore on another server; existing codes and links still work with restored keys.
- [ ] **10.11** Docs: install, configure, upgrade, backup, restore, key management, operating procedures, rider onboarding; open-source release materials.
- [ ] **10.12** Independent install test by someone who didn't build it (AC47).
- [ ] **10.13** Pre-pilot checks: D12–D16 decided, Android developer registration done, backup process agreed, launch-blocking issues closed.
- [ ] **10.14** New-rider unassisted delivery test on a real network (AC48), then the Lagos pilot and review against targets.

**Covers:** AC46–AC50. **Done when** all acceptance criteria pass and the pilot is reviewed.

---

## Critical files (to be created)

- `implementation-plan.md` — this plan, saved in the project root
- `apps/api/src/modules/orders/state-machine.ts` — transition table (Phase 3.3)
- `apps/api/src/lib/transaction.ts`, `idempotency.ts`, `audit.ts`, `crypto.ts` — shared helpers (Phase 1.8–1.9)
- `packages/db/src/schema/*.ts` and `packages/db/migrations/` — one schema file per business area
- `apps/rider/src/outbox/` — SQLite outbox (Phase 5.5)
- `infra/docker-compose.yml`, `infra/Caddyfile`, `infra/pgbackrest/`

## Verification

- **Per task:** Vitest unit tests for rules; Testcontainers PostgreSQL tests for transactions, constraints and competing actions; raw-response tests for each audience.
- **Per phase:** run the acceptance criteria listed in the phase as automated tests where possible (Playwright for web, Maestro for rider app), plus a manual walk-through with `docker compose up` and a dev build on a test phone.
- **Regression:** CI runs every earlier phase's tests, since earlier acceptance criteria must keep passing.
- **Milestone gates:** M1 internal multi-delivery test (5.9), M2 problem-path tests (6.18), M4 field test (8.11), M6 load, security, recovery and pilot (10.8–10.14).
