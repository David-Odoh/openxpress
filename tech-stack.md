# openxpress: Tech Stack

**Date:** 1 December 2026

**Status:** Core stack confirmed. The location library is **provisional**, and the items in [section 2.2](#22-still-to-decide) are still open.

This document records the technology choices for the MVP in [`project-scope.md`](project-scope.md). The scope says what the product must do, and takes priority if the two documents conflict. Codes such as D1 refer to its [decisions list](project-scope.md#162-open-decisions).

---

## 1. Summary

Use **TypeScript throughout**: a Fastify API, PostgreSQL, a Next.js web app, and an Android rider app built with React Native and Expo. Each company runs its own copy on **one VPS with Docker Compose**.

The main technical risk is tracking riders for a full shift. Test it on riders' phones before Milestone 1. If the provisional library fails, build a small Kotlin module and keep the rest of the stack.

```text
Web browsers ── HTTPS ──> Caddy ──> Next.js ──> Fastify API
Rider app ───── HTTPS ──> Caddy ──────────────> Fastify API

API and worker <──> PostgreSQL (data and pg-boss jobs)
Worker ──> FCM and SMTP
```

Caddy can also send browser API requests straight to Fastify. Next.js never connects to the database.

---

## 2. Decisions

### 2.1 Project owner's answers

| Topic | Answer | Effect on the stack |
|---|---|---|
| Phones (part of D2) | Android only at launch | Build and test for Android only. Expo keeps iPhone possible later. |
| Riders | Up to 50 per company in the first six months | Start with one modest VPS and load-test it. |
| Team skills | TypeScript/React and Dart/Flutter | React Native and Flutter are both realistic options. |
| Rider app priority | One language | Use React Native with Expo. |
| Tracking fallback | Custom Kotlin | Don't plan on a paid tracking SDK. |
| App installs (part of D2) | Direct APK | Each company signs and shares its own APK. |
| Hosting | One VPS | Use Docker Compose. |
| Maps | Cost and flexibility | Use MapLibre with a replaceable map provider. |
| Rider sign-in (D1) | Phone number and password, with accounts and resets managed by admins | Use Better Auth's phone number plugin without SMS. |
| Devices and lost phones (D1) | One signed-in phone; an admin ends the session before a move. For a lost phone, an admin ends all sessions and resets the password. | Add the rules in [section 4.10](#410-control-rider-sign-in). |
| Supported phones (part of D2) | Riders' own phones, from a tested list | Survey riders before choosing the models. |
| Mobile data (D2) | Who pays depends on rider type | Use the stricter data-use target for everyone. |
| Load test | 1,000 orders a day, 50 riders and 5 admins using the portal at once | Use this as a test target, **not a forecast**. |
| Budget | Under $50 a month to run one company's copy, excluding rider phones and data | Check the full cost before choosing providers. |
| Team and operations | One developer; the development team runs the first company's server | Keep operations simple. There's no backup person for development or support yet. |
| License (D5) | MIT | Check that dependencies and bundled assets are compatible. |
| Recipient-link tokens | Encrypted and recoverable, with a separate HMAC for lookup | Use different keys for encryption and the HMAC. |
| Map tiles | Hosted provider | Compare providers, then get approval. |
| VPS and backups | Lowest suitable cost | Choose the cheapest providers that pass the checks. |
| Email | Transactional service | Connect through SMTP. |
| Error reporting | Hosted and Sentry-compatible | Remove sensitive data before sending reports. |

### 2.2 Still to decide

| Item | What's needed | When |
|---|---|---|
| **Supported phones (D2)** | Rider survey, then approved models and Android versions | Before field testing, and no later than the start of Milestone 1 |
| **Location library** | [Full-shift field test](#51-full-shift-tracking) on those phones | Before Milestone 1 |
| **Providers** | Approved map tile, VPS, backup, email and error-reporting providers, based on current prices and the $50 limit. Also choose the outside uptime check. | Map provider before the rider phone test; the rest before each is first used |
| **Better Auth** | Tests of the [rider sign-in rules](#410-control-rider-sign-in) | Before building rider sign-in |
| **Android developer verification** | Current rules, costs and Nigeria's date, then registration of each company's app ([section 5.3](#53-android-developer-verification)) | Recheck in Milestone 0 and before the pilot; register before the pilot |

Milestone 0 targets and the other scope decisions (D3, D4 and D6–D16) keep their deadlines in the scope.

**Budget:** estimate the full monthly cost, including the VPS, backups, map tiles, email, uptime checks and error reporting. If no suitable setup costs under $50, ask the project owner to decide. Don't drop backups or required checks to save money.

---

## 3. Core stack

Pin compatible, supported stable versions during project setup and commit the lockfile. This document doesn't choose version numbers.

### 3.1 Server and web

| Part | Choice | Why |
|---|---|---|
| Codebase | TypeScript and pnpm workspaces | One language and shared API contracts, without sharing database models |
| API | Node.js LTS, Fastify, Zod and OpenAPI | One server enforces the rules for every app. With response schemas, Fastify's default serializer removes undeclared fields. Check that any Zod integration does too. |
| Database | PostgreSQL | Transactions, row locks and constraints suit the order and custody rules. |
| Database access | Drizzle with reviewed SQL migrations | Stays close to SQL and supports partial unique indexes. |
| Background jobs | pg-boss in a separate worker process | Can save a job in the same Drizzle transaction as the related change, without Redis. |
| Web | Next.js, Tailwind CSS, shadcn/ui and TanStack Query | One web app for admin, recipient, business and public pages. Use standalone output for Docker. |
| Staff sign-in | Better Auth, with database sessions and cookie cache off. Riders use its phone number plugin with passwords. | The server checks the database, so revoked sessions stop working on the next check. It also has an Expo integration. Rider sign-in needs [extra rules](#410-control-rider-sign-in). |
| Business sign-in | Small email OTP module in the API | Each OTP and session must be tied to one customer, business link and allowed email. Keep these separate from staff accounts. |
| Email | A transactional email service, used over SMTP through Nodemailer. Provider to be chosen. | Companies can change their email provider without changing the code. |

### 3.2 Rider app

| Part | Choice | Why |
|---|---|---|
| App | React Native and Expo, using development builds | Uses the team's TypeScript skills and allows native Android code. |
| Saved actions | `expo-sqlite` outbox | Keeps unsent actions after a restart, including each action's idempotency key and phone time. |
| Session storage | Expo SecureStore | Stores sign-in details separately from the SQLite outbox. |
| Location | **Provisional:** stable `expo-location`, `expo-task-manager` and an Android foreground service | Has no SDK license fee, but must pass the [field test](#51-full-shift-tracking). |
| Push | FCM HTTP v1 from the worker; `expo-notifications` in the app | The app can use native FCM tokens, so it doesn't need Expo's push service. Each company uses its own Firebase project. |
| Directions | Google Maps link | Opens Google Maps with the selected location, with no paid navigation inside openxpress. |

### 3.3 Maps, hosting and testing

| Part | Choice | Why |
|---|---|---|
| Maps | MapLibre on web and mobile, with a configurable hosted tile provider, to be chosen | The provider can be replaced. Compare Lagos coverage, terms, cost and privacy. Tile requests can reveal which area someone is viewing, so include this in the D15 review. Don't rely on OpenStreetMap's public tile servers for production. |
| Hosting | Docker Compose with Caddy, web, API, worker and PostgreSQL | Easy to move between servers. Caddy manages HTTPS. Choose the lowest-cost VPS that passes the load and recovery tests, then check response times from Lagos. |
| Backups | pgBackRest to encrypted storage off the server | Supports point-in-time recovery. Back up encryption keys separately. Choose the lowest-cost storage that passes the backup and recovery tests. |
| Monitoring | Pino logs with redaction, health checks and an outside uptime check | Covers the basics with few services. Also alert admins about failed jobs, low disk space and failed backups. |
| Error reporting | A hosted, Sentry-compatible service, to be chosen | Helps one developer investigate API, worker, web and rider app errors. Companies can configure it or turn it off. Follow the [privacy rules](#411-keep-error-reports-private). |
| Testing | Vitest, Testcontainers with PostgreSQL, Playwright and Maestro | Covers business rules, competing actions, web flows and rider flows. |

Don't expose PostgreSQL to the internet. One VPS is also a single point of failure, so test recovery on a different server and agree a process for outages (D13).

---

## 4. Design rules

### 4.1 Keep business rules in one place

Build the API and worker from one codebase, but run them as separate processes. Organize the code by business area, such as orders, custody, shifts and pricing. Keep business rules separate from Fastify, Drizzle, and the map, email and push providers.

### 4.2 Use one transaction for each business change

For each order change, use one database transaction to:

1. Lock the order row.
2. Check the idempotency key and return the saved result if the action has already been processed.
3. Check the relevant permissions, status, custody, assignment, shift and code.
4. Save the changes, history, audit event, idempotency result and any jobs together.

Further rules:

- Tie each idempotency key to the user and action. Reject it if it's reused with different details.
- **A wrong code is rejected, but its attempt count must still be saved.** Rolling back the transaction must not erase it.
- When a change also affects a shift, always lock the records in the same order. For example, pickup and clock-out must not conflict.
- Don't call FCM or SMTP inside a transaction. The worker sends messages after the transaction is saved.
- Jobs may run more than once, so they must be safe to repeat. A push may occasionally be delivered twice, but must never repeat an order action.
- Don't put OTPs, delivery codes or link tokens in plain text in job data. Load or decrypt what's needed when sending, and delete temporary OTP data promptly.

### 4.3 Enforce limits in PostgreSQL

Use unique constraints and partial unique indexes for the limits in [scope section 12.5](project-scope.md#125-rules-the-data-must-enforce). These include one active assignment, pending transfer and open attempt per order, and one active shift per rider.

Partial indexes can't depend on the current time. Use saved states, such as replaced or revoked, for database limits, and **check link, OTP and session expiry on every request**. Cleanup jobs must never be what ends access.

### 4.4 Use separate responses for each audience

- Define separate admin, rider, sender and recipient response schemas.
- Select only the fields each audience may see. Response filtering is a second safeguard, not a replacement for access checks.
- Test the raw responses to make sure private fields are missing.
- Keep server-only schemas out of the web and rider apps. Put only safe API contracts in the shared package.

### 4.5 Protect codes, links and keys

- **Delivery codes:** encrypt them with AES-256-GCM. Use a unique nonce for every encryption and save the key version. Tie each encrypted value to its record so it can't be moved to another one.
- **Recipient links:** encrypt each token so admins can copy it again. Store a separate HMAC, made with a different key and used only to find the link. The HMAC doesn't replace the recoverable token. The project owner approved this design, and the scope allows it.
- **Keys:** use mounted secret files outside the database and its backups. Back them up separately, and document how to rotate and restore them. Losing a key makes its codes and links unreadable.
- **Token URLs:** remove tokens from Caddy, web, API and error logs. Use `Referrer-Policy: no-referrer` and `Cache-Control: no-store`, and keep private details out of link previews.
- **Recipient pages:** don't load analytics or other third-party resources. They don't need a map because recipients see only an area.

### 4.6 Keep location private and simple

- Store coordinates and both phone and server times in PostgreSQL. Reject points recorded outside a shift, and never show late points as current.
- Use the Haversine formula on the server to find the nearest configured bus stop or area. Add PostGIS only if measurements show it's needed.
- **Never send rider coordinates to senders or recipients.**
- Delete expired location data in small batches. Measure its size and deletion speed before considering table partitions.
- Set one data-use target for all riders before field testing, strict enough for those who pay for their own data. Set location frequency and upload timing in Milestone 0, based on freshness, battery life and that target. Limit how many unsent points a phone can store.

### 4.7 Keep rider actions safe offline

- Save allowed offline actions to SQLite before sending them. Show **Pending** until the server responds.
- If an action conflicts with newer information, show the conflict and the current status.
- Don't queue delivery-code checks, code handoffs, clock-ins or clock-outs. They need a server response.
- Riders can share a phone one at a time (A46). Before switching, the first rider must sign out under the scope's rules, including A26, and any unsent actions must be handled. Never send one rider's actions from another rider's account, including after a session expires or is ended by an admin.

### 4.8 Start with polling

Refresh admin and public pages at intervals set in Milestone 0. Add server-sent events only if polling misses the agreed targets. A push only tells the rider app to refresh; **the server remains the source of truth**, and assignments must still appear if push fails.

### 4.9 Keep company settings out of shared code

- Store web branding, contacts and operating limits in the database. Use server environment settings for technical configuration and mounted files for secrets.
- Don't use `NEXT_PUBLIC_*` for company settings that must change without a rebuild.
- The rider app's name, icon, Android package name, API address, Firebase settings and signing key are set in each company's build. This needs build configuration, not source-code changes.

### 4.10 Control rider sign-in

- **Phone and password:** store phone numbers in one format. Only admins create rider accounts and reset rider passwords. Disable public sign-up, SMS verification and self-service password resets for riders.
- **No OTP sign-in:** the phone number plugin's types require a `sendOTP` callback, and its `requireVerification` option can trigger an OTP. Keep that option off and make the plugin's OTP routes unavailable.
- **Email field:** check whether Better Auth needs an email for every user. If it does, give riders an internal placeholder that is never shown or emailed.
- **One phone:** allow one active session per rider, enforced on the server even when sign-ins happen at the same time. Block a second sign-in until the rider signs out, the session expires or an admin ends it. Check expiry when the rider signs in, so late cleanup can't block them. After a reinstall or lost session data, an admin may need to end the old session.
- **Lost phones:** Better Auth's `setUserPassword` **doesn't end existing sessions**. The lost-phone action must reset the password, end all sessions and write the audit record. If any step fails, it must not report success. Retrying must be safe, and the old session and password must stop working. This must hold even if someone tries to sign in with the old password during the reset. Test whether Better Auth's calls can share one transaction. If they can't, design a safe recovery process before building.
- **Audit:** also log when an admin ends a session or resets a password as a separate action. Never log passwords or session tokens.
- **Ended sessions (A45):** ending a session doesn't change the rider's shift, custody or assignments. An admin handles those separately. D9 still covers suspended riders who are holding parcels.

### 4.11 Keep error reports private

- Let each company configure error reporting or turn it off. openxpress must work without it.
- Before sending a report, remove codes, tokens, OTPs, sign-in details, contact details, addresses, coordinates, request bodies and sensitive URLs. Check messages, breadcrumbs and attached data too.
- **Don't load error-reporting browser code on recipient or business-link pages.** Server errors from those pages must pass the same data-removal tests.
- Turn off session replay.

---

## 5. Rider app risks

### 5.1 Full-shift tracking

Expo's [location documentation](https://docs.expo.dev/versions/latest/sdk/location/) says background location stops if the user terminates the app, and Android won't restart it automatically. Swiping an app out of recent apps also works differently across phone brands. A foreground service helps when the app is in the background, but **doesn't guarantee full-shift tracking**.

The newer [`location-next` API](https://docs.expo.dev/versions/latest/sdk/location-next/) says location updates can continue after the app is terminated. It's still in beta, so don't use it as the production default.

First, survey riders' phone models and Android versions, and approve the list of phones to test. Riders use their own phones, but only models that pass are supported. Set the shared data-use target before testing.

**Before Milestone 1**, test signed release builds for full shifts on those phones in Lagos. Cover:

- A locked screen and Google Maps in use
- Battery saver, weak signal and no signal
- A phone restart, swiping the app away and a force-stop
- Location permission removed during a shift

Record tracking gaps, battery use and data use, then compare them with the Milestone 0 targets. Record how tracking recovers after a restart or force-stop, and what riders need to do.

| Result | Next step |
|---|---|
| `expo-location` meets the targets | Confirm it as the location library. |
| It misses the targets | Review the schedule, since there's only one developer. Build a small Kotlin foreground-service module within Expo, then repeat the tests. |
| The Kotlin module also misses the targets | Ask the project owner for a scope decision before Milestone 1. |

**Don't add a paid SDK without approval.** For example, Transistorsoft's SDK [needs a license for release builds](https://github.com/transistorsoft/react-native-background-geolocation#readme). No library can guarantee tracking after a force-stop or on every phone, so show tracking gaps to admins and publish a list of supported phones.

### 5.2 Direct APK installs

Build signed APKs with Expo prebuild and Gradle. EAS cloud isn't required. For each company:

- Share numbered APK versions over HTTPS, with install and update instructions.
- Keep the package name and signing key the same between updates, increase the Android version code, and **back up the signing key securely**. Losing it could prevent updates to the installed app.
- Let the API set a minimum supported version. Before an update, send saved actions or keep them safely, and test local database upgrades.
- Support the previous app version during rollout so riders aren't locked out mid-shift.

Leave over-the-air updates out of the MVP. `expo-updates` supports a custom server, but that adds another service to run.

### 5.3 Android developer verification

**Direct APK installs don't avoid developer verification.** On 30 November 2026, Google's pages said:

- Protections started on 30 September 2026 for participating stores in four countries. Nigeria isn't one of them. One Google support page lists only three countries. ([Overview](https://developer.android.com/developer-verification), [Android Help](https://support.google.com/android/answer/17065026))
- Verification will cover all apps on certified Android devices in 2027. These pages don't give a specific date for Nigeria. ([Overview](https://developer.android.com/developer-verification))
- Limited distribution is for students and hobbyists, with a 20-device cap, so it doesn't fit this project. ([Guide](https://developer.android.com/developer-verification/guides))
- Unregistered apps can still be installed using ADB or the advanced install flow. Don't rely on either for rider onboarding. ([Android Help](https://support.google.com/android/answer/17065026))

Plan for each company to verify its identity and register its package name and signing key **before the pilot**. Check the rules, costs and Nigeria's date again in Milestone 0 and before the pilot.

---

## 6. How the stack meets the scope

This table covers every constraint in [scope section 17.2](project-scope.md#172-constraints-for-the-tech-stack-conversation). The checks haven't been run yet.

| # | Constraint | How the stack supports it | Check or open item |
|---|---|---|---|
| 1 | Full-shift background location, OS permissions, battery limits and store rules | Provisional Expo location setup, with a Kotlin fallback. Direct APKs don't need Play Store review, but still need location permissions and developer verification. | [Field test](#51-full-shift-tracking) and [verification check](#53-android-developer-verification) |
| 2 | Reliable rider push notifications | Worker sends FCM messages and retries when needed. Assignments also appear when the app refreshes. | Test FCM delivery on Lagos networks. |
| 3 | Map pins, Google Maps directions and acceptable costs | MapLibre, a replaceable tile provider and Google Maps links | Choose a hosted tile provider after comparing coverage, terms, cost and privacy. |
| 4 | Matching coordinates to a bus stop or area | Server-side Haversine calculation using locations managed by admins | Test real Lagos locations and set the distance limit. |
| 5 | OTP email delivery | Custom OTP module, worker and a transactional email service through SMTP | Choose a provider. Test delivery and check that response times don't reveal listed emails. |
| 6 | Encrypted codes, separate key and protected, reusable links | AES-256-GCM, mounted key files, and encrypted, recoverable tokens with a separate HMAC for lookup | The HMAC design is approved. Test link lookup, key rotation and recovery. |
| 7 | Changes that succeed or fail together, conflict prevention and safe retries | PostgreSQL transactions, locks, constraints, idempotency keys and pg-boss | Test competing actions, rollbacks and repeated requests. |
| 8 | Saved rider actions that survive app restarts | SQLite outbox and server-side idempotency | Close the app before and after the server saves an action. |
| 9 | Scheduled cleanup, shift limits and expiry checks | pg-boss schedules, with server checks on every request | Stop the worker and check that expired access and overlong shifts are still blocked. |
| 10 | Separate responses for admins, riders, senders and recipients | Audience-specific queries and response schemas | Test raw responses for private fields and access to other users' records. |
| 11 | Rider app builds, branding, distribution and updates for each company | Expo prebuild, Gradle, company build settings and signed APKs | Build and update apps for two test companies without changing source code. |
| 12 | Simple installation, configuration, upgrades, backup, recovery and monitoring at a reasonable cost | Docker Compose, Caddy, pgBackRest, logs, health checks, alerts and optional error reporting for each company | Check that the full cost is under $50 a month, then test installation, upgrades, alerts and recovery. |

---

## 7. Options to avoid for the MVP

| Option | Why |
|---|---|
| Next.js as the whole backend | The rider app and worker need the same business rules. A separate API keeps them in one clear place. |
| Firebase or Supabase as the main backend | Firebase's document databases don't suit these connected records and rules. Self-hosting Supabase adds services the MVP doesn't need. Use Firebase only for push. |
| Microservices, Redis, Kafka or Kubernetes | They add work without solving a known launch problem. |
| A web-only rider app (PWA) | It can't reliably track a full shift in the background. |
| Flutter | The team knows it, but the project owner chose one language. Flutter adds Dart and faces the same Android background limits. |

---

## 8. Proposed structure

```text
apps/
  api/        Fastify API, worker and business modules
  web/        Next.js admin, recipient, business and public pages
  rider/      Expo app
packages/
  contracts/  Client-safe Zod schemas and generated API client
  db/         Drizzle schema and migrations (server only)
infra/        Docker Compose, Caddy, backup and restore files
docs/         Self-hosting and operations guides
project-scope.md
tech-stack.md
```

This is a starting point. [Scope section 17.1](project-scope.md#171-scope-control) requires a review of the architecture, project structure, data model and milestone plan before building.

---

## 9. Next steps

1. Survey riders' phones and approve the list of phones to test.
2. Compare providers and estimate the full monthly cost. Get approval for the map provider before the rider phone test, and for each other provider before it's first used.
3. Set the Milestone 0 targets for tracking gaps, page updates, launch volume and rider data use. Set the data-use target before field testing. Recheck Android developer verification.
4. Build two throwaway tests:
   - **Rider phone:** tracking, FCM, the SQLite outbox, MapLibre and Google Maps directions
   - **Server:** competing delivery and cancellation actions, a safe retry and a pg-boss job saved in the same transaction
   - Also test the Better Auth [rider sign-in rules](#410-control-rider-sign-in) before building rider sign-in. This can be part of the server test.
5. Use the results to choose the location library, then update this document.
6. Prepare the architecture, data model and milestone plan for review.

**This document doesn't approve the tests or the full product build.**

### Checks to complete

Run the early technical tests in Milestone 0. Complete the rest as the features are built, and before the pilot.

- [ ] **Tracking:** full-shift tests on riders' phones meet the agreed targets.
- [ ] **Data use:** the rider app meets the shared target on supported phones.
- [ ] **Rider sign-in:** phone and password sign-in works without SMS, and OTP routes, public sign-up and self-service resets are unavailable to riders. Simultaneous sign-ins create only one session, and expired sessions don't block sign-in. Lost-phone recovery is logged, handles failed steps safely, and stops the old session and password from working, even if someone signs in during the reset. Ending a session doesn't change the shift, custody or assignments.
- [ ] **Shared phones:** one rider's actions are never sent from another's account, including after a session expires or is ended.
- [ ] **Push:** FCM is tested on Lagos networks, and assignments still appear when push fails.
- [ ] **APKs:** signed apps install and update on every supported phone without losing saved actions. Developer verification and app registration are complete.
- [ ] **Saved actions:** closing the app before or after the server saves an action doesn't lose or repeat it.
- [ ] **Transactions:** when delivery and cancellation compete on a real PostgreSQL database, exactly one succeeds. Rollbacks also remove their jobs, but wrong-code attempts are still counted.
- [ ] **Privacy:** raw responses, logs, job data and error reports contain no data their audience or purpose doesn't allow. Recipient and business-link pages don't load error-reporting code, session replay is off, and openxpress works with error reporting turned off.
- [ ] **Access:** expired links, OTPs and sessions fail even when the worker is stopped.
- [ ] **Maps:** Lagos coverage, bus-stop matching, and provider terms, costs and privacy are acceptable.
- [ ] **Capacity:** the chosen VPS handles the load-test target of 1,000 orders a day, 50 riders and 5 admins using the portal at once, including location uploads and dashboard polling.
- [ ] **Budget:** the full cost of running one company's copy is under $50 a month, excluding rider phones and data.
- [ ] **Recovery:** openxpress can be installed on a new VPS, upgraded, and restored on another server. With the separately stored keys, existing codes and active recipient links still work.
- [ ] **Licenses:** dependencies and bundled assets are compatible with MIT, and required notices are included. The `LICENSE` file is added during project setup, once the copyright holder's name is confirmed.

---

## 10. Sources

These sources informed the main technology choices. Recheck them when choosing versions.

- **Expo:** [Location](https://docs.expo.dev/versions/latest/sdk/location/), [Location (next)](https://docs.expo.dev/versions/latest/sdk/location-next/), [direct FCM notifications](https://docs.expo.dev/push-notifications/sending-notifications-custom/) and [updates](https://docs.expo.dev/versions/latest/sdk/updates/)
- **Server:** [Fastify response schemas](https://github.com/fastify/fastify/blob/main/docs/Reference/Validation-and-Serialization.md), [Drizzle indexes](https://github.com/drizzle-team/drizzle-orm-docs/blob/main/src/content/docs/pg/indexes-constraints.mdx) and [pg-boss transactions](https://github.com/timgit/pg-boss/blob/master/docs/api/adapters.md)
- **Sign-in:** [Better Auth sessions](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/concepts/session-management.mdx), [phone number plugin](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/plugins/phone-number.mdx), [phone number plugin types](https://github.com/better-auth/better-auth/blob/main/packages/better-auth/src/plugins/phone-number/types.ts), [admin plugin](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/plugins/admin.mdx), [admin plugin source](https://github.com/better-auth/better-auth/blob/main/packages/better-auth/src/plugins/admin/routes.ts) and [Expo integration](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/integrations/expo.mdx)
- **Web and maps:** [Next.js standalone output](https://github.com/vercel/next.js/blob/canary/docs/01-app/03-api-reference/05-config/01-next-config-js/output.mdx) and [MapLibre setup for Expo](https://github.com/maplibre/maplibre-react-native/blob/main/docs/content/setup/expo.md)
- **Android:** [developer verification](https://developer.android.com/developer-verification), [verification guide](https://developer.android.com/developer-verification/guides), [Android Help](https://support.google.com/android/answer/17065026) and [rollout update](https://developer.android.com/blog/posts/android-developer-verification-rolling-out-to-all-developers-on-play-console-and-android-developer-console)
