# openxpress: MVP Project Scope

**Version:** 2

This document says what the MVP must do. It doesn't choose technologies; those will be decided separately (see [17.2](#172-constraints-for-the-tech-stack-conversation)).

Tags such as **[A4]** mark assumptions that haven't been explicitly confirmed. [Section 16](#16-assumptions-and-open-decisions) lists them all. Assumptions apply until changed.

---

## 1. Overview

### 1.1 Product

openxpress is an open-source delivery-management platform for motorcycle delivery companies. A business asks the company to collect parcels. An admin creates the orders, riders collect and deliver them, and each recipient gives the rider a code to confirm delivery.

Each delivery company **self-hosts one copy with its own data**. The first will be the project owner's delivery service in Lagos, Nigeria. Company details are settings, so other companies can use openxpress without changing its code.

Launch defaults: Lagos, Nigeria; `Africa/Lagos` time zone; Nigerian naira (NGN).

### 1.2 Goals

1. Let admins turn delivery requests into orders, estimate fees and assign riders.
2. Let riders carry many parcels, choose their own sequence and receive more orders during a shift.
3. Always know who has each parcel, including after handoffs, failed deliveries and returns to the hub.
4. Confirm deliveries with a recipient's code, or through a logged admin closure.
5. Record every delivery attempt, and whether each retry is free or paid.
6. Show senders and recipients useful progress without exposing a rider's exact location.
7. Give businesses secure access to their own orders and history.
8. Support general and customer-specific prices.
9. Support internal and external riders.

### 1.3 Product principle

**Make every delivery easy to create, manage and track, and difficult to falsely confirm as delivered.**

### 1.4 Glossary

| Term | Meaning |
|---|---|
| **Company** | The delivery business running a copy of openxpress. |
| **Customer**, **business** or **sender** | The party that requests a pickup and has a customer record. These terms mean the same party. |
| **Recipient** | The person receiving a parcel. Recipients are never called customers in this document. |
| **Rider** | A dispatch rider who collects and delivers parcels, sometimes called a dispatcher. |
| **Request** | A request for delivery. It isn't an order. |
| **Order** | One parcel delivery to one recipient. |
| **Valid order** | An order whose pickup has been confirmed. |
| **Assignment** | The internal record of the rider responsible for an order. |
| **Custody** | Who physically has the parcel, or whether it is lost, stolen or destroyed. |
| **Hub** | The company location where undelivered parcels are kept. |
| **Attempt** | One try at completing a delivery, with its own record and outcome. |
| **Handoff** | A rider giving a parcel to another rider in person. |
| **Delivery code** | The recipient's code, used to confirm delivery. |
| **Handoff code** | A rider's daily code, used to receive parcels from other riders. It can't confirm a delivery. |
| **Shift** | The time between a rider's clock-in and clock-out, or until the shift is ended another way. |
| **Online** | The rider's app has sent data recently. This is separate from being on shift. |

---

## 2. Roles and access

### 2.1 Who can use what

| Who | Access |
|---|---|
| **Admin** (`ADMIN`) | Full web portal. This is the only web staff role. |
| **Rider** (`RIDER`) | Mobile app only. There is no separate dispatcher role. |
| **Customer** | Their own orders and history, using the business link and an email one-time password (OTP). This isn't a staff account. |
| **Recipient** | One order, using a private link without an OTP. |
| **Public** | Home, Contact us and Request delivery pages. |

- The first admin is created during setup. Admins manage admin and rider accounts. The last active admin can't be disabled. **[A1]**
- Admin actions are recorded against the individual admin's account, including who closed each delivery.
- Rider type (`INTERNAL` or `EXTERNAL`) is separate from bike ownership and doesn't change app permissions.

### 2.2 Who can see what

| Information | Admin | Rider | Sender | Recipient |
|---|---|---|---|---|
| Pickup and drop-off | Exact | Exact, own orders | Exact, own orders | Area only |
| Rider's live location | Exact, during shifts | Own area only | Area only, when allowed by [9.3](#93-what-senders-and-recipients-see) | Area only, when allowed by [9.3](#93-what-senders-and-recipients-see) |
| Delivery code | Through a logged reveal | Never | Never | Only when usable |
| Sender name | Yes | Yes | Yes | **Always** |
| Sender and recipient contacts | Yes | As needed for own orders | Own orders | No |
| Rider's name **[A43]** | Yes | Own name, and names needed for handoffs | No | No |
| Rejections, assignments, custody and handoffs | Yes | As needed for own orders | No | No |
| Online status | Yes | Own status | No | No |
| Failure reason | Yes | Own orders | Sender-facing reason **[A44]** | No; only that the attempt failed **[A44]** |
| `IMPOSSIBLE` flag and reason | Yes | Only what's needed to handle the parcel | Only if an admin shares it | Never |
| Fees and price lists | Yes | No | No **[A44]** | No |

**Only admins see a rider's exact location.** Senders and recipients don't see rider names because a name change could reveal an internal reassignment. **[A43]**

---

## 3. MVP boundaries

### 3.1 In scope

- Admin portal, rider app, recipient page, business pages and public pages
- Requests, orders, assignments, custody, handoffs, attempts, retries and returns
- Delivery codes, admin closure and audit logs
- Shift-based rider tracking and approximate public locations
- Customer records, price lists, charges and manually updated balances
- Rider reports and override counts
- Rider push notifications and OTP emails
- Company settings and self-hosting

### 3.2 Handled outside openxpress

- All payments, including rider pay
- Physical parcel handling
- Discussions with senders about failed deliveries and returns
- Investigations, claims and compensation

openxpress still records the resulting statuses, attempts, custody changes, decisions and charges.

### 3.3 Out of scope

Don't build these without an approved scope change:

- Online payments, payment records, cash collection or reconciliation, calculated balances, rider pay, commissions or settlements
- Route optimization, complex route planning, automated or AI dispatch, and automated pricing optimization
- Several companies sharing one hosted copy; third-party logistics marketplaces; multi-branch or franchise management
- Multi-city operations beyond the company's configured areas
- Orders created directly by customers, or customer accounts with complex hierarchies
- Automated SMS or WhatsApp messages
- In-app chat or calls
- Delivery photos or signatures, although the design should allow them to be added later
- Full offline use beyond the rules in [section 11](#11-notifications-and-unreliable-connections)
- Motorcycle maintenance, inventory or warehouse management; recording parcels held at the hub is included
- Loyalty, promotional codes or marketing automation
- Advanced analytics or business intelligence

Carrying several parcels at once **is in scope**.

---

## 4. Main flow

1. **Request:** A business contacts the company or submits the public form. The form creates a request, not an order.
2. **Create:** An admin creates an order for each recipient, selects the customer, sets exact locations and estimates the fee. The system generates the recipient link and delivery code.
3. **Share:** The admin copies the recipient link, with or without a short message, and sends it through an existing channel. They can also share the customer's business link. The recipient page shows "Awaiting pickup" and hides the code.
4. **Assign:** The admin assigns an active, clocked-in rider, who gets a push notification.
5. **Accept or reject:** If the rider accepts, the order becomes `ACCEPTED`. If they reject it, the order stays `ASSIGNED`, the rejection is recorded, and an admin is alerted.
6. **Pick up:** The rider confirms pickup. The order becomes valid, its estimated fee becomes a charge, attempt 1 starts, and the code appears on the recipient page.
7. **Deliver:** The rider chooses the sequence of their deliveries. At drop-off, they enter the recipient's code, and the server confirms it.
8. **Handle problems:** If delivery fails, the rider records the reason. An admin chooses whether to retry, return the parcel or use another allowed closure.
9. **End of day:** Undelivered parcels go back to the hub. An admin confirms receipt and notifies the sender.

---

## 5. Admin portal

### 5.1 Dashboard and work queues

The dashboard shows:

- Unassigned, assigned, accepted, out-for-delivery, failed, delivered, returned and cancelled orders, with a date filter where useful
- Active and recent orders
- Shortcuts to create an order and manage riders

`FAILED_DELIVERY` and `CANCELLED` have separate totals because a failed delivery still needs a decision. Delivery totals count only valid orders. Operational queues also include orders awaiting pickup.

| Queue | What it shows |
|---|---|
| New requests | Requests waiting to be converted or declined |
| Needs assignment | Orders without a rider, including parcels at the hub that need one |
| Rejected: needs reassignment | Rejected assignments |
| No response | Assignments past the response time limit |
| Pickup problems | Unresolved pickup problems |
| Failed deliveries | Failed orders awaiting a decision |
| Parcels at hub | Parcels in hub custody, including whether the sender was notified |
| Pending transfers | Parcels waiting for a custody change to be confirmed |
| Delivery-code lockouts | Orders that have reached the code attempt limit |
| Expiring links | Open orders whose recipient links will soon expire |
| Rider alerts | Location permission removed, outdated location data, or a shift that ended automatically |

### 5.2 Requests and orders

Admins can:

- Review, convert or decline requests. Converting a request twice must not create duplicate orders.
- Create one or more orders from a request. It can have one pickup and several drop-offs; each drop-off becomes a separate order. **[A2]**
- Review suggested customer matches based on normalized phone or email. The system never links or merges records automatically. **[A3]**
- Create, view, search and filter orders by reference, status, customer, recipient, rider and date.
- Save written addresses, areas, landmarks, instructions and exact map pins. Both pins are required before assignment. **[A4]**
- Edit permitted details before pickup. The rules for address changes after pickup are still open ([D10](#162-open-decisions)).
- Assign, reassign or remove riders, and record allowed cancellations.
- View status, assignment, custody, attempt, charge and audit history.
- Copy the recipient or business link, alone or with a short message.
- Reveal or replace the code, replace or extend the recipient link, enter a code or override verification, following [8.6](#86-delivery-verification) and [8.7](#87-recipient-link).
- Decide what happens after failed deliveries, manage the `IMPOSSIBLE` flag, confirm hub receipt, and record returns and sender notifications.

Codes never appear in order lists, search results, exports or general order details. Admins must use the logged reveal action.

### 5.3 Riders

Admins can:

- Create and edit riders, including name, phone, account status, rider type, bike ownership, registration, make and model.
- Set accounts to `ACTIVE`, `INACTIVE` or `SUSPENDED`.
- View each rider's shift, online status, active order count, held parcels and delivery history.
- End a shift with a reason, and reset a rider's handoff code.
- View exact rider locations and update times on a map during shifts.

`BUSY` is calculated from active orders. It doesn't prevent more assignments, and there is no maximum number of orders.

### 5.4 Customers, areas, prices and settings

Admins can:

- Create, edit, search and view customers, their orders and their OTP email list.
- Manage areas, bus stops, price lists, charges and manual balance changes.
- View rider and override reports.
- Manage company settings: branding, contacts, hub location, working hours, time zone, currency and operating limits.

Operating limits include rider response time, outdated-location threshold, maximum shift length, bus-stop matching distance, code and OTP limits, session length, link lifetime and warning time, rider access to recipient contacts, and data retention. Limits without a default in this document must be set in Milestone 0.

---

## 6. Rider app

### 6.1 Sign-in, shifts and availability

- Only active riders can sign in and start work. Riders can sign out. What happens when a rider is suspended while holding parcels is still open ([D9](#162-open-decisions)).
- Riders sign in with their phone number and a password. Admins create rider accounts and reset their passwords. Sign-in doesn't use SMS.
- **A rider can be signed in on only one phone at a time.** Sign-in on a second phone is blocked while the first session is active, until the rider signs out or an admin ends that session. An expired session doesn't block sign-in.
- If a phone is lost, an admin ends all of the rider's sessions and resets their password. The old session and password must both stop working.
- Ending a rider's session doesn't change their shift, custody or assignments. An admin handles those separately under the existing rules. **[A45]**
- Riders can share a phone one at a time. Before switching riders, the first must sign out under the rules below and any unsent actions must be handled. One rider's actions must never be sent from another's account. **[A46]**
- Riders clock in to start work and clock out when finished. An active shift is required to accept orders, receive parcels or update deliveries. **[A42]**
- The work screens require location permission, including the background access needed for full-shift tracking.
- Without that permission, the app shows only permission help, support contacts and sign-out.
- The app clearly shows when location sharing is active. Network or GPS problems don't count as denied permission.
- Signing out doesn't release parcels from a rider's custody. Riders must clock out before signing out, unless an admin or automatic limit has already ended the shift. If permission has been removed, signing out is still allowed and alerts an admin. **[A26]**

### 6.2 Orders

- List active and recent orders. Riders choose their sequence and can receive more orders at any time.
- Show new assignments, with accept and reject actions and an optional rejection reason.
- Show each order's exact pickup and drop-off locations, contacts, parcel details, notes and instructions.
- Plot the locations on a map using **different-colored pickup and drop-off pins**.
- Show the rider's own current area or nearest bus stop, not a precise live location.
- **Get directions** opens the Google Maps app with the selected location. Paid navigation inside openxpress isn't required.
- Remove recipient contact details after a configurable period. **[A29]**

### 6.3 Rider actions

| Action | When it's available |
|---|---|
| Accept or reject an assignment | The assignment is waiting for this rider's response |
| Confirm pickup | The order is `ACCEPTED` and assigned to this rider |
| Report a pickup problem | The order is `ACCEPTED` and assigned to this rider |
| Enter the delivery code | The order is `PICKED_UP` or `RETRY_DELIVERY`, and this rider has the parcel |
| Report a failed delivery | The order is `PICKED_UP` or `RETRY_DELIVERY`, and this rider has the parcel |
| Hand off | The order is `PICKED_UP`, `FAILED_DELIVERY` or `RETRY_DELIVERY`; this rider has the parcel; and no transfer is pending |
| Confirm or decline a transfer | An admin has selected this rider to receive the parcel |

Riders can't cancel orders, approve retries, set the `IMPOSSIBLE` flag, return an order to its sender in the system, or bypass the delivery code.

### 6.4 Handoff

The order details screen has a **Hand off** button. It opens a popup where the current rider:

1. Enters the new rider's daily handoff code.
2. Checks the name shown for that rider.
3. Confirms the handoff.

The server then changes the assignment and custody together and notifies the new rider. Full rules are in [8.4](#84-custody-and-transfers).

---

## 7. Recipient, business and public pages

### 7.1 Recipient page

The page works without an app, account or OTP. It shows:

- Order reference and **sender name**
- Pickup and drop-off areas, but not full addresses
- Parcel description, if provided
- Simple delivery status and timeline
- Nearest bus stop or area and the update time, when allowed
- Delivery code, only when usable
- Company support contact

After delivery, the page shows that the order was delivered and hides the code and rider location. It never shows rider coordinates, rider names, other orders or internal activity.

### 7.2 Business pages

After verifying an OTP, a business can see:

- All of its current orders and statuses
- Order history
- Exact pickup and drop-off details for its own orders
- Approximate rider area and update time, when allowed
- Delivery attempts and sender-facing failure reasons, without internal notes or fees **[A44]**
- The `IMPOSSIBLE` flag and sender-facing reason, if an admin shares them

Businesses never see delivery codes, other customers' data, rider names, exact rider locations or internal activity. They can request deliveries but can't create or change orders.

### 7.3 Public pages

- **Home:** company introduction, with links to the other public pages
- **Contact us:** company contact details
- **Request delivery:** requester contact details, optional business name, pickup, one or more drop-offs, and parcel details **[A2]**

The request form needs spam protection and a clear success message explaining that a request isn't an order. It doesn't show price estimates. **[A35]**

### 7.4 Public status labels

| Order status | Sender and recipient see |
|---|---|
| `CREATED`, `ASSIGNED`, `ACCEPTED` | Awaiting pickup |
| `PICKED_UP` | Picked up, expect delivery |
| `RETRY_DELIVERY` | Delivery being retried |
| `FAILED_DELIVERY` | Delivery attempt unsuccessful |
| `DELIVERED` | Delivered |
| `RETURNED` | Returned to sender |
| `CANCELLED` | Sender: Cancelled. Recipient: link unavailable. |

Public timelines use these labels and combine internal changes that have the same label. This hides acceptance and reassignment. Corrections show the order's current status without internal notes.

---

## 8. Business rules

### 8.1 Order statuses

The server must reject every transition not listed here. It records the previous status, new status, person or system responsible, time and reason, where required.

| From | To | Who and conditions |
|---|---|---|
| New | `CREATED` | Admin |
| `CREATED` | `ASSIGNED` | Admin; selects an active, clocked-in rider; pins are set and the order isn't marked `IMPOSSIBLE` |
| `ASSIGNED` | `ACCEPTED` | Assigned rider |
| `ACCEPTED` | `ASSIGNED` | Admin; reassigns before pickup, and the new rider must accept |
| `ASSIGNED`, `ACCEPTED` | `CREATED` | Admin; removes the rider without choosing another **[A5]** |
| `ACCEPTED` | `PICKED_UP` | Accepted rider; confirms pickup |
| `PICKED_UP`, `RETRY_DELIVERY` | `DELIVERED` | Rider with the parcel enters the valid code, or admin closes the order under [8.6](#86-delivery-verification) |
| `PICKED_UP`, `RETRY_DELIVERY` | `FAILED_DELIVERY` | Rider with the parcel, or admin on their behalf **[A6]**; reason required. Admin only if the parcel isn't with a rider. |
| `FAILED_DELIVERY` | `RETRY_DELIVERY` | Admin; records a free/paid decision, and the order isn't marked `IMPOSSIBLE` |
| `FAILED_DELIVERY` | `RETURNED` | Admin; agreed with the sender and recorded that the sender has the parcel **[A7]** |
| `FAILED_DELIVERY` | `DELIVERED` | Admin; confirms that the recipient has the parcel and uses the code or an override **[A8]** |
| `CREATED`, `ASSIGNED`, `ACCEPTED` | `CANCELLED` | Admin; reason required |
| `FAILED_DELIVERY` | `CANCELLED` | Admin; the order is `IMPOSSIBLE` because the parcel is lost, stolen or destroyed **[A9]** |
| `DELIVERED`, `RETURNED` | Immediately previous status | Admin; correction only, reason required **[A12]** |

`DELIVERED`, `RETURNED` and `CANCELLED` are final, apart from the corrections listed above. A cancelled order can't be reopened. If a lost parcel is found after cancellation, it's handled outside openxpress. **[A9]**

**Valid orders:** An order becomes valid when pickup is confirmed. Orders that haven't been picked up don't count in delivery totals, charges or rider delivery performance. Their rejections are still recorded.

**Pickup problems:** Record the problem and alert an admin. The order stays `ACCEPTED` until the admin reassigns it, removes the rider, cancels it or asks the rider to try again. Admins can mark the problem resolved. **[A10]**

**Sender recalls:** If the sender asks for a parcel back after pickup, record `FAILED_DELIVERY` with that reason. Once the sender has it, record `RETURNED`. This doesn't count as a rider failure. **[A11]**

**Mistaken closures:** A correction: **[A12]**

- Restores the status immediately before closure and adds to the history without deleting anything.
- Requires an admin to confirm who has the parcel. Recording that custody doesn't change the restored status.
- Keeps the original attempt outcome, adds a correction, and uses the corrected outcome in reports. Restoring `PICKED_UP` or `RETRY_DELIVERY` reopens that attempt; restoring `FAILED_DELIVERY` keeps its failed outcome.
- Restores the assignment if its rider has the parcel. If another rider has it, creates an assignment for them. Otherwise, the order has no active assignment.
- Cancels the old recipient link and code, if they still exist, and issues new ones. The code appears only when usable.

### 8.2 Assignments before pickup

- An order can have many assignment records but at most one active assignment.
- Internal assignment statuses are `ASSIGNED`, `ACCEPTED`, `REJECTED`, `REASSIGNED`, `CANCELLED` and `COMPLETED`. Only `ASSIGNED` and `ACCEPTED` are active.
- Admins can assign only active, clocked-in riders. If a clocked-in rider is offline, warn the admin but allow the assignment.
- **If a rider rejects an order:**
  - The order stays `ASSIGNED`.
  - Their assignment becomes `REJECTED`, so there's temporarily no active assignment.
  - The rider, time and optional reason are recorded.
  - Admins see "Rejected: needs reassignment".
- **If a rider doesn't respond in time**, alert admins without changing the order or assignment status.
- Reassigning an order that is already `ASSIGNED` doesn't change its order status.
- Reassignments and removals are recorded with the admin and reason.

### 8.3 Assignments after pickup

- Assignment and custody changes after pickup don't change the order status.
- The rider keeps the assignment after a failed delivery until the parcel is transferred, received at the hub or the order is closed.
- When a parcel moves directly between riders, the old assignment becomes `REASSIGNED`. The new rider gets an `ACCEPTED` assignment when the transfer is complete, so there's never more than one active assignment. **[A40]**
- When the hub receives a parcel, the current assignment becomes `COMPLETED`. It also becomes `COMPLETED` when the order is delivered or returned, and `CANCELLED` when the order is cancelled. The reason it ended is always recorded. **[A40]**
- For a parcel at the hub, an admin assigns a rider, who accepts or rejects the assignment and then confirms receipt. This doesn't change the order status. A rejection is recorded and needs reassignment. **[A16]**
- If the same rider still has the parcel, they keep their assignment for an approved retry and get a push notification.
- To return a parcel from the hub, an admin can create an assignment marked as a return. The order stays `FAILED_DELIVERY` until the sender has the parcel. **[A39]** If a rider already has the parcel, they can return it under their current assignment.

### 8.4 Custody and transfers

Custody is tracked separately from order status: `SENDER`, `RIDER`, `HUB`, `RECIPIENT`, `LOST`, `STOLEN` or `DESTROYED`. For `RIDER`, the specific rider is also recorded.

| Event | Custody change |
|---|---|
| Pickup confirmed | `SENDER` → `RIDER` |
| Rider handoff or admin reassignment completed | One rider → another |
| Hub receipt confirmed by an admin | `RIDER` → `HUB` |
| Rider confirms receipt from the hub | `HUB` → `RIDER` |
| Delivery completed | Current custody → `RECIPIENT` |
| Return completed | Current custody → `SENDER` |
| Admin records a loss | Current custody → `LOST`, `STOLEN` or `DESTROYED` |
| Admin corrects custody as part of a closure correction | Recorded custody → confirmed custody **[A12]** |

Every custody change creates a `CustodyTransfer` record with the previous and new custody, people involved, times and status. A transfer is `PENDING`, `COMPLETED` or `CANCELLED`, and an order can have only one pending transfer. Changes that need no separate confirmation are recorded as `COMPLETED` immediately.

**Rider handoff**

- Only the rider with the parcel can start a handoff. The new rider must be active, clocked in and a different person.
- Each rider gets a new handoff code every company business day. It's shown only in that rider's app, unique among that day's riders, reusable until the day ends, attempt-limited and resettable by an admin. **[A13]**
- The handoff happens only after the current rider checks the new rider's name and confirms.
- If an admin transfer is pending, it must be completed or cancelled before the rider can start a handoff. **[A14]**

**Admin reassignment after pickup [A14]**

- The admin selects an active, clocked-in rider. This creates a pending transfer and notifies them.
- The current rider keeps the assignment and custody, and is the only rider who can enter the delivery code, until the transfer is complete.
- Either the new rider or an admin confirms the physical handover. This also covers situations where the current rider can't use the app, such as after a crash.
- The new rider can decline. This cancels the transfer, is recorded as a rejection and alerts an admin. Admins can also cancel the transfer.
- If the parcel is delivered before the handover, the pending transfer is cancelled.

**Hub**

- Undelivered parcels go to the hub at the end of the day. Custody changes only when an admin confirms receipt.
- The admin tells the sender outside openxpress, then records when they did so. **[A37]**
- If the rider hasn't tried the drop-off yet, the order stays `PICKED_UP` and attempt 1 stays open. Sending it out again isn't a retry and doesn't add a fee. **[A15]**
- A parcel still out on an unfinished retry also keeps its status and open attempt when it returns to the hub. Sending it out again doesn't add another retry fee. **[A15]**
- A rider taking a parcel from the hub must confirm receipt. This completes a pending transfer. **[A16]**

### 8.5 Failed deliveries, attempts and retries

**Attempts**

- Attempt 1 starts at pickup. Each approved retry creates a new, numbered attempt.
- Each attempt records its riders, times, outcome, failure reason, responsibility and notes. Later attempts never overwrite earlier ones.
- Handoffs and hub visits don't create new attempts.

**Failures**

- Failure reasons are predefined, with optional notes. They include recipient unavailable or unreachable, wrong address, delivery refused, sender recall, parcel damaged, lost, stolen or destroyed, vehicle or rider problem, not attempted, and other. "Other" requires notes.
- Parcel problems are recorded as failure reasons. They don't add order statuses.
- Responsibility is recorded as openxpress, sender, recipient or outside cause. It can be suggested by the reason, but an admin must confirm it. **[A17]**
- `FAILED_DELIVERY` doesn't automatically lead to a retry, return or cancellation. An admin decides what happens next.

**Retries**

- **Only an admin can approve a retry, including on the same day.**
- Each retry records `FREE` or `PAID`, its fee, the reason and the approving admin. A free retry has a fee of zero, for example when openxpress was at fault.
- The order stays `RETRY_DELIVERY` while its rider or custody changes, until it is delivered or fails.
- If an approved retry never goes out, record it as failed with the reason "Not attempted" before choosing what's next. It doesn't count as a rider failure. An admin can void its charge with a logged reason. **[A18]**

**`IMPOSSIBLE` flag [A19]**

- `IMPOSSIBLE` is an admin-set feasibility flag, **not an order status**. It requires a reason and can be set on any order that isn't closed.
- Until an admin clears it, the order can't get a new delivery assignment or retry. Setting the flag doesn't change the order status or existing assignment; the admin must decide what to do next.
- Moving a parcel safely is still allowed, including handoffs, pending transfers, hub receipt and return trips.
- Admins choose whether the sender sees the flag and write a separate sender-facing reason. Internal notes stay private. Recipients never see the flag.
- Setting, changing, sharing or clearing the flag is logged.

**Returns**

- An admin and the sender agree on the return outside openxpress.
- An admin marks the order `RETURNED` only after recording that the sender has the parcel, including who received it, when, and any notes. **[A7]** Any stronger proof is still open ([D6](#162-open-decisions)).
- There's no automatic return fee ([D7](#162-open-decisions)).

### 8.6 Delivery verification

**Delivery code**

- The server securely generates a random six-digit code when an admin creates an order.
- The code is **encrypted, not hashed**. The encryption key is stored outside the database.
- Recipients can see it only during `PICKED_UP` and `RETRY_DELIVERY`. Riders and senders never see it in openxpress.
- It can't be used before pickup and is invalidated after delivery, return or cancellation.
- The same code is used for retries unless an admin replaces it. **[A20]**
- Admins can reveal the code only during `PICKED_UP`, `RETRY_DELIVERY` or `FAILED_DELIVERY`. Every reveal is logged. **[A22]**

**Ways to close a delivery**

| Method | Who | Requirement |
|---|---|---|
| `RIDER_CODE` | Rider with the parcel | Valid code |
| `ADMIN_CODE` | Admin | Valid code |
| `ADMIN_OVERRIDE` | Admin | Confirms that the recipient has the parcel and gives a reason; no code needed |

- Each closure records the method, who closed it, the time, and the rider involved. The rider involved is whoever has the parcel; otherwise, it's the last rider who had it.
- Admins can close an order from the statuses allowed in [8.1](#81-order-statuses), even if the parcel was last recorded at the hub. They must first confirm that the recipient has the parcel.
- Overrides are counted by admin and by rider involved. `ADMIN_CODE` closures are reported separately.

**Attempt limits**

- After five incorrect rider attempts, the code is locked for rider use. **[A21]**
- After a lockout, an admin can issue a new code, which resets the count, or use the normal override process. An override never happens automatically. The existing recipient link shows the new code when it's usable. **[A22]**
- Admin code attempts are limited and logged separately. They don't use up the rider's attempts. **[A22]**

**Preventing conflicts:** The server checks the order status, current custody, assignment and code as one operation. A delivery can't conflict with a cancellation, handoff, transfer or repeated submission. Admin closures check the same current information but don't require an active assignment. Only one conflicting action can succeed; the others must return the current status.

### 8.7 Recipient link

- Each order has a private link with a long, random and unguessable token. Anyone with a valid link can open it.
- The token must be **recoverable and protected at rest** so admins can share the link again. A separate keyed lookup value can be used to find the link, but can't replace the recoverable token. The token must be kept out of logs, analytics, referrers and third-party resources.
- Link previews must not include codes, personal details or order details.
- Admins can copy the link alone or with a short message. Each copy action in the portal is logged.
- **Replace link and code** immediately cancels the old link and code and creates new ones. Use this when a link was sent to the wrong person or the recipient's phone number changes.
- Expired, revoked, deleted and unknown links all show the same "link unavailable" message.
- Rate limits must prevent abuse without blocking many mobile users who share an IP address.

| Situation | Link behavior |
|---|---|
| Open order, including `FAILED_DELIVERY` and `RETRY_DELIVERY` | Active until its maximum age: 30 days from link creation by default. Admins are warned beforehand and can extend or replace it. **[A23]** |
| Maximum age reached while the order is open | Access stops. The token is kept so an admin can extend the link, or they can replace it. **[A23]** |
| `DELIVERED` or `RETURNED` | If still active, it works for 24 hours from closure, even if it reaches its maximum age during that time. Access then stops and the token record is deleted. **[A23]** A link that had already expired stays unavailable and its token is deleted on the same schedule. |
| `CANCELLED` | Access stops immediately and the token record is deleted. |
| Mistaken closure corrected | Any old link is cancelled, and a new link and code are created. **[A12]** |

Every request checks whether access is still allowed, even if scheduled cleanup is late. Deleting a token doesn't delete the order, attempts, charges or audit history.

**Audit limits:** A copied link isn't proof that it was sent or received. If an admin opens a recipient link, openxpress can't identify them from that public page visit. Page visits also don't prove that the recipient saw the code, because link-preview tools may open links.

### 8.8 Business link and OTP

- Each customer has a reusable business link to all their orders and order history. The recipient link's 24-hour rule doesn't apply. New orders appear on the same link automatically.
- Admins can replace a business link, which disables the old link and ends its sessions. **[A25]**
- Each customer has a list of allowed emails that admins can add to or remove from at any time.
- The server checks the list **before sending an OTP**. Listed and unlisted emails get the same on-screen response, and unlisted emails receive nothing. Response times must not reveal whether an email is listed.
- By default, OTPs expire after 10 minutes and allow 5 attempts, with limited resends. Sessions last 24 hours. All are configurable. OTPs can be used only once. **[A24]**
- Removing an email immediately cancels its OTPs and sessions for that customer.
- The server limits every request to the customer whose link and OTP were used, even if the email is allowed for several customers.

---

## 9. Location and privacy

### 9.1 When riders are tracked

- Tracking runs from **clock-in until the shift ends**, for internal and external riders, with or without active orders.
- It must continue while the phone is locked or another app, such as Google Maps, is open, within the limits of the phone and its operating system.
- Admins can't see a rider's live location outside shifts. Tracking stops when the rider clocks out, an admin ends the shift, or the maximum shift length is reached.
- **Online is separate from the shift.** A rider can be on shift but offline because of a weak network. Only admins can see another rider's online status.
- Riders can't clock out while they have parcels. They must deliver them, hand them off or have the hub confirm receipt. An admin can end the shift with a reason, but parcel custody and assignments don't change. **[A26]**
- Riders are reminded to clock out at closing time. If they forget, the maximum shift length ends the shift and tracking, and alerts an admin. Parcel custody doesn't change. To continue working, the rider must clock in again. **[A27]**
- If location permission is removed during a shift, block the work screens and alert an admin. The shift, orders and custody stay unchanged, but no new location is collected until permission is restored. The admin can end the shift and arrange a parcel transfer.

### 9.2 Location data

- Each update includes the rider, shift, coordinates, time recorded on the phone and time received by the server.
- The server rejects updates recorded outside a shift. It can accept delayed updates from during the shift, but doesn't show them as current.
- Location data isn't required to confirm delivery.
- Update frequency, the outdated-location threshold and retention are configurable. Access to location history is restricted to admins and logged.
- Raw location data is kept for 30 days by default, subject to legal review ([D15](#162-open-decisions)).

### 9.3 What senders and recipients see

They see a rider's approximate location only when **all** of these are true:

1. The order is `PICKED_UP` or `RETRY_DELIVERY`.
2. A rider has the parcel.
3. The rider is on shift.
4. The location is recent enough to show.
5. The viewer has valid access to that order.

- The location is the nearest configured bus stop or area, such as Lekki, Jakande or Ikate, with the time it was updated.
- If nothing is close enough, show "area unavailable". **[A28]**
- Never present an old location as live. Hide it or clearly mark it as outdated.
- Public and business responses never include rider coordinates, precise live markers, distances or details of the rider's other orders. Hiding this information only on the page isn't enough.

### 9.4 Areas and bus stops

Admins manage areas and bus stops, including alternative names and reference coordinates. Bus stops belong to areas. Areas are also used for pricing. **[A28]**

---

## 10. Customers, prices, charges and reports

### 10.1 Customer record

| Field | Notes |
|---|---|
| Customer ID | Unique and easy to read |
| Business name | |
| Contact person | |
| Phone number and alternative number | Stored in a consistent format |
| Email address | Doesn't grant access unless it's on the OTP email list |
| Business address and pickup address | Stored separately |
| State/location | |
| Business type and service type | |
| Payment terms | For information; payments happen outside openxpress |
| Agreed delivery rate | Points to the customer's price list instead of storing the rate twice |
| Date registered | |
| Customer status | `ACTIVE` or `INACTIVE`. Inactive customers can't get new orders, but existing orders and business access aren't affected. **[A41]** |
| Total deliveries | Calculated from `DELIVERED` orders |
| Outstanding balance | **Updated manually, not calculated** |
| Remarks | Internal notes |
| OTP email list | Emails that can access the business pages |

Every balance change records the old and new amounts, admin, time and reason.

### 10.2 Price lists

- There's one general price list. A customer can also have their own, created ahead of time or while creating an order.
- Each price covers a **pickup area → drop-off area** route. Prices can differ in each direction. **[A30]**
- Changing a price doesn't affect existing orders.

### 10.3 Setting an order's fee

1. Preselect the customer's price list if they have one. Otherwise, preselect the general list. **[A31]**
2. Suggest the route's price. If the customer's list doesn't include the route, offer the general price and label it clearly. **[A31]**
3. The admin can select either list, use its price or type a different fee. If neither list has a price, they enter the fee.
4. If they change the fee, they can:
   - Use it for this order only.
   - Update the selected price list, or add the missing route.
   - Create a customer price list with this price, if the customer doesn't have one.
5. Before updating the general list, warn that the change affects future orders for other customers. **[A32]**

Each order saves its fee and where it came from: general list, customer list or typed in. Price-list changes are logged.

### 10.4 Charges

- The delivery fee is an estimate until pickup, when it becomes a charge.
- Charge adjustments require a reason and are logged. The original charge is kept. **[A33]**
- A retry is charged when an admin approves it. Suggest the order's original delivery fee for a paid retry, but let the admin change it. Free retries appear as zero. **[A34]**
- **Order total = delivery fee + paid retry fees ± logged adjustments, excluding voided charges.**
- Only admins see price estimates, including estimates for requests. **[A35]**
- Charges don't change the customer's outstanding balance automatically.

### 10.5 Reports

Admins can filter the rider report by date and rider type. For each rider, it shows:

- Deliveries, failed attempts, retries and handoffs given or received
- Rejections, closures by method and overrides involving the rider **[A36]**
- Responsibility for failed attempts. Sender recalls and retries that never went out aren't counted as rider failures.

Credit for a delivery goes to the rider who has the parcel at delivery, or the last rider who had it if it's elsewhere. Failed attempts use the same rule, based on who has or last had the parcel when the failure is recorded. **[A36]** Retries count once for the rider credited with the attempt's outcome; open retries aren't included. Corrected outcomes replace the originals in report totals, but both stay in the history. **[A12]**

A separate override report groups overrides by admin and rider and includes reasons and links to the orders. Admins use the rider report to calculate external riders' pay **outside openxpress**.

---

## 11. Notifications and unreliable connections

### 11.1 Notifications

- **Rider push notifications are required** for new assignments, reassignments or removals, handoffs and transfers, approved retries, and cancellations.
- Assignments also appear in the app if push notifications fail. Unanswered assignments go to the admin queue.
- Admins contact senders and recipients manually, using links and messages copied from openxpress. They can record when a sender was told that a parcel is at the hub. This doesn't prove that the message was received. **[A37]**
- OTP is the only automatic email. **[A37]**
- The notification design should allow other channels to be added later.

### 11.2 Weak or lost connections

- The app safely saves rider status updates and retries them without creating duplicates. This applies to accepting, rejecting, confirming pickup, reporting pickup problems, reporting failed deliveries, and confirming or declining transfers.
- Saved actions show **Pending** until the server confirms them. Closing and reopening the app must not lose them.
- The system records both the time on the phone and the time received by the server. Server rules decide whether an action is valid; the phone's time can't bypass them. A delayed action is rejected if the order or shift no longer allows it.
- If the order has changed, show the conflict and current status. Never silently overwrite newer information.
- Delivery-code checks, code handoffs, and clocking in or out require a server response. They are never shown as complete while offline. **[A38]**
- If there's no connection at drop-off, the rider can try again when connected or call an admin, who can close the delivery under the normal rules.

---

## 12. Conceptual data model

These are the records the product needs, not a database design. Records need unique IDs and relevant creation and update times. Historical records must be kept, subject to approved retention rules.

### 12.1 People and access

| Record | Main information |
|---|---|
| `StaffUser` | Name, contact and sign-in details, role (`ADMIN` or `RIDER`), account status |
| `Rider` | Staff user, rider type, bike ownership (`COMPANY`, `RIDER` or `OTHER`), and optional bike registration, make and model. Uses the staff account's status. |
| `RiderShift` | Rider, start, end, how and why it ended, and the admin who ended it, if applicable |
| `RiderLocation` | Rider, shift, coordinates, phone time and server time |
| `RiderHandoffCode` | Rider, business day, protected code, failed-attempt information and reset history |
| `Customer` | Fields in [10.1](#101-customer-record); the delivery total is calculated |
| `CustomerAccessEmail` | Customer, normalized email, who added or removed it and when |
| `BusinessAccessLink` | Customer, link identifier, created and replaced times |
| `BusinessOtp` | Customer link, email, protected OTP, expiry, attempts and used time |
| `BusinessSession` | Customer link, email, expiry and revoked time |
| `CustomerBalanceChange` | Customer, old and new amounts, reason, admin and time |

### 12.2 Requests, areas and prices

| Record | Main information |
|---|---|
| `DeliveryRequest` | Requester, pickup, status (`NEW`, `CONVERTED` or `DECLINED`), reviewing admin and decline reason |
| `RequestDropoff` | Request, recipient, drop-off, parcel details and resulting order |
| `Area` | Name, alternative names, state and reference coordinates |
| `BusStop` | Area, name, alternative names and reference coordinates |
| `PriceList` | General or customer-specific, with a customer where applicable |
| `PriceEntry` | Price list, pickup area, drop-off area and amount |

### 12.3 Orders and deliveries

| Record | Main information |
|---|---|
| `Order` | Unique reference, customer, recipient, addresses, areas, landmarks, pins, instructions, parcel details, status, current custody, feasibility flag and reasons, validity time, saved fee and source, closure details, and creating admin |
| `OrderCharge` | Order, type (delivery, retry or adjustment), amount, attempt where applicable, reason, void details and admin |
| `DeliveryAssignment` | Order, rider, purpose (delivery or return), internal status, times, assigning admin or handoff rider, and end reason |
| `AssignmentRejection` | Order, rider, assignment or declined transfer, optional reason and time |
| `PickupIssue` | Order, rider, reason, notes, resolution and resolving admin |
| `DeliveryAttempt` | Order, number, riders, start, effective and original outcomes, reason, responsibility, and free/paid decision, fee, reason and admin for retries |
| `CustodyTransfer` | Order, previous and new custody, riders, type, status, confirmation details and times |
| `DeliveryCode` | Order, encrypted code, encryption-key version, rider and admin attempt information, replaced or invalidated time |
| `RecipientTrackingLink` | Order, recoverable token protected at rest, optional keyed lookup value, created, expiry and revoked times |

### 12.4 History and settings

| Record | Main information |
|---|---|
| `StatusHistory` | Order, previous and new statuses, person or system responsible, reason, phone time where relevant, and server time |
| `AuditEvent` | Person or system responsible, action, affected record, time and relevant details, **without secrets**. Required in the MVP. |
| `CompanySettings` | Branding, contacts, hub, working hours, time zone, currency and operating limits |

**Required audit events** include link copies, code reveals and replacements, link replacements and extensions, admin closures, corrections, assignment and custody changes, retry decisions, charge and price changes, balance changes, feasibility changes, access-email changes, account changes, admin-ended rider sessions, rider password resets, admin-ended shifts, location-history access and sender-notification records.

### 12.5 Rules the data must enforce

- Order references, customer IDs and recipient-link tokens are unique.
- An order has at most one active assignment, one pending transfer, one open attempt, one valid delivery code and one usable recipient link.
- Attempt numbers are unique within an order.
- A rider has at most one active shift.
- There's one general price list, at most one list per customer, and at most one current price for each route and direction in a list.
- Each request drop-off creates at most one order.

---

## 13. Quality requirements

### 13.1 User experience

- Admin pages focus on daily operations. Order creation is short, clear and works on small screens.
- The rider app has large touch targets, few steps and clear instructions, and can be used outdoors.
- Public pages work on common mobile browsers without installing an app.
- Every main screen has loading, empty, error and success states where they apply.
- Pending, outdated and locked states are clear and don't rely on color alone. Map pins also have labels.
- Validation messages explain how to fix the problem. Risky actions ask for confirmation.
- The design is consistent and responsive, and uses the company's branding.

### 13.2 Security

- The server enforces sign-in, roles, customer separation and access to individual records. It also validates all input.
- Sessions are secure, expire when appropriate and can be revoked. Disabling an account normally ends its access. Suspending a rider who is holding parcels follows [D9](#162-open-decisions).
- The server enforces the one-phone rule in [6.1](#61-sign-in-shifts-and-availability), even when sign-ins happen at the same time. Ending a rider's sessions and resetting their password are logged. Ending sessions follows **[A45]**, and shared phones follow **[A46]**.
- Deployed systems use HTTPS. Secrets are stored securely, outside source code.
- Sensitive public, code, OTP, sign-in and handoff actions have suitable abuse protection.
- Codes, tokens, OTPs, secrets and unnecessary location or personal details don't appear in logs or error messages.
- Backups containing personal data, link tokens or encrypted codes have the same protection as live data. Backups don't include the encryption key.
- The security review covers common web, mobile and API vulnerabilities, including attempts to access another customer's or rider's data.

### 13.3 Privacy

- Collect and show only the personal information needed for each task.
- Riders are told when, why and how they're tracked, who can see their location and how long it's kept.
- Retention and deletion rules cover location data, order contacts, requests, sessions and audit logs. They must be set before the pilot.
- A legal review covers Nigerian data-protection requirements before the pilot. This document isn't legal advice.

### 13.4 Reliability and performance

- The server has final authority over statuses, assignments, custody and verification.
- Repeated requests don't create duplicate orders, charges, attempts, transitions or transfers.
- Related changes succeed or fail together. For example, pickup updates status, custody, charge and attempt 1 as one operation.
- Scheduled jobs can be rerun safely. Late cleanup never extends access.
- Backups are restored successfully before the pilot. Admins have monitoring and a way to keep operating during an outage.
- Order, rider, customer and history lists use pagination. Common searches and active-order views stay responsive at the agreed launch volume.
- Location updates balance freshness, battery life and data use.
- Page updates are timely enough for daily operations. Update targets are set in Milestone 0.

### 13.5 Maintainability

- Business rules are enforced on the server and kept separate from screens and external services.
- Public and business responses are designed separately from internal records, so sensitive fields aren't exposed accidentally.
- Maps, email and push providers can be replaced without changing core business rules.
- Company details and operating limits are settings, not fixed in code.
- Important rules, permissions and workflows have automated tests.
- Documentation covers installation, configuration, upgrades, backup, recovery and encryption-key management.

---

## 14. Acceptance criteria

Each item shows the milestone where it must pass. Earlier items must continue to pass in later milestones.

### Staff and orders

1. **(M1)** Staff can sign in securely. Admins can use only the web portal and riders only the mobile app, and the server blocks other access. Riders sign in with their phone number and password. Sign-in on a second phone is blocked, including when sign-ins happen at the same time, until the rider signs out, the session expires or an admin ends it. After a phone is lost, an admin can end all of the rider's sessions and reset their password, so the old session and password stop working. Both actions are logged. The last active admin can't be disabled.
2. **(M1)** Admins can manage riders, including type, bike ownership and account status as separate fields.
3. **(M1)** Admins can create, find and manage orders with unique references. Orders can't be assigned until both pins are set. The dashboard shows order totals and the work queues available in M1, with failed and cancelled orders counted separately. Later milestones add their queues.
4. **(M1)** The server rejects every order transition that isn't allowed and records every successful one.
5. **(M1)** Orders aren't counted as valid, charged or included in delivery performance before pickup.
6. **(M1)** A rider receives push notifications, accepts several orders, gets another during the shift and completes them in any sequence.
7. **(M1)** A rejected order stays `ASSIGNED`, records the rejection, has no active assignment and appears in the rejected queue. An unanswered assignment appears in the no-response queue without a status change.
8. **(M1)** If an accepted order is reassigned before pickup, the new rider must accept it. Senders and recipients don't see the change.
9. **(M1)** Order details show labeled, different-colored pickup and drop-off pins. **Get directions** opens Google Maps with the selected location.
10. **(M1)** An active order doesn't prevent another assignment, and there's no limit on active orders.

### Verification and recipient links

11. **(M1)** Before pickup, the recipient link shows "Awaiting pickup" without the code, and the server rejects the code.
12. **(M1)** After pickup, recipients can see the code. Rider and sender responses never include it. Recipients see the sender name and areas, but not full addresses.
13. **(M1)** A valid code from the rider with the parcel closes the order. The server rejects other riders and repeated submissions. After delivery, the code is hidden and invalid.
14. **(M1)** Admins can close an order with a valid code or an override. Overrides require a reason and confirmation that the recipient has the parcel. Every closure records its method, the account used and the rider involved.
15. **(M1)** The code locks after the configured number of incorrect rider attempts and appears in the lockout queue. It never triggers an automatic override. In **M2**, an admin can issue a new code, which appears on the existing link when usable.
16. **(M1)** Admins can copy the recipient link alone or with a short message. Link copies and code reveals are logged. Codes are encrypted with a separate key. Link tokens are recoverable and protected at rest; a keyed lookup value is allowed but doesn't replace them. Codes and tokens don't appear in logs or link previews.
17. **(M1)** A delivered order's active link works for 24 hours. Access then stops and its token is deleted; cancellation does both immediately. Unavailable and unknown links show the same message, and order history is kept. **M2** repeats the 24-hour checks for returns.
18. **(M2)** Links work through failures and retries until their maximum age. Admins are warned before expiry and can extend or replace links. Replacing a link and code immediately cancels both old ones.
19. **(M1)** Simultaneous delivery and cancellation attempts can't both succeed. **M2** repeats this check for handoffs and transfers.
20. **(M2)** An admin can correct a mistaken delivery or return. The correction restores the previous status, confirms custody, keeps the history and creates a new link and code.

### Problem handling and custody

21. **(M2)** Pickup problems alert admins, and the order stays `ACCEPTED` until an admin chooses what's next.
22. **(M2)** A failure reason is required. Each attempt is kept, and an admin confirms responsibility.
23. **(M2)** Only admins can approve retries, including same-day retries. Each retry creates a new attempt and records its free/paid decision, fee, reason and admin.
24. **(M2)** A retry that never goes out is recorded as "Not attempted", isn't counted as a rider failure, and its charge can be voided.
25. **(M2)** `IMPOSSIBLE` requires a reason and blocks new delivery assignments and retries until cleared. Parcel transfers and returns remain available. Senders see only shared information, and recipients never see the flag.
26. **(M2)** A lost, stolen or destroyed parcel can be cancelled only from `FAILED_DELIVERY`, with the matching `IMPOSSIBLE` reason and custody.
27. **(M2)** A valid handoff changes the assignment and custody together without changing order status. Invalid, expired, own, inactive or clocked-out riders' codes don't work, and attempts are limited.
28. **(M2)** After an admin reassigns a picked-up order, the current rider keeps custody and delivery-code access until the new rider or an admin confirms handover. The new rider can decline.
29. **(M2)** Admins can confirm hub receipt and record when the sender was told. Sending out a parcel again without a failed attempt doesn't create a retry or fee.
30. **(M2)** A rider must confirm receipt before taking a parcel from the hub. Accepting or rejecting a hub assignment doesn't change the order status.
31. **(M2)** An order becomes `RETURNED` only after an admin records sender receipt. Return trips are supported without adding an order status.
32. **(M2)** Riders can't clock out with parcels. If an admin ends their shift, custody and assignments don't change. Riders can never cancel orders.

### Customers and prices

33. **(M3)** Customer records include every field in [10.1](#101-customer-record). Delivery totals are calculated, and every manual balance change is logged.
34. **(M3)** Admins can manage general and customer price lists by route and direction, including while creating orders.
35. **(M3)** Fee entry supports customer prices, labeled general prices, missing routes, one-time fees, price-list updates and new customer lists. Changing the general list shows a warning.
36. **(M3)** Price changes don't affect existing orders. Totals include delivery fees, paid retries and adjustments, but not voided charges. Free retries show as zero.

### Location

37. **(M4)** Riders can't use the work screens without the required location permission. Removing it mid-shift alerts admins without changing the shift, orders or custody. GPS or network loss alone doesn't block the work screens.
38. **(M4)** On each supported phone model, tracking continues throughout an agreed field test with Google Maps open and the phone locked. Tracking gaps and phone limitations are documented, and results meet the Milestone 0 target.
39. **(M4)** During shifts, admins see exact locations, update times, online status and outdated-data warnings, with or without active orders. Tracking stops when shifts end, including at the maximum length.
40. **(M4)** Recipients see a bus stop or area only when [9.3](#93-what-senders-and-recipients-see) allows it. Responses never include rider coordinates or other orders. Old and unmatched locations are handled correctly. **M5** repeats these checks on business pages.

### Business and public pages

41. **(M5)** Only listed emails receive OTPs. Other emails get the same on-screen response, and expiry, attempt, reuse and resend limits work.
42. **(M5)** Verified businesses see only their own orders and history, even if their email is allowed for several customers. Removing an email or replacing the business link ends the affected sessions immediately.
43. **(M5)** Business pages never show codes, rider names, exact rider locations, fees or internal activity. Failure and `IMPOSSIBLE` information follows [2.2](#22-who-can-see-what).
44. **(M5)** Home and Contact us work. The request form creates only a request, resists spam and doesn't show prices. Converting each drop-off creates one order, with no duplicates or automatic customer links.

### Reliability, reports and launch

45. **(M1)** Saved rider actions survive an app restart, show Pending, retry without duplicates and keep both times. Conflicts are shown clearly. Deliveries never appear complete without server confirmation. **M2** repeats these checks for problem-handling actions and handoffs.
46. **(M6)** Rider reports show the results in [10.5](#105-reports), including corrected outcomes and delivery credit after handoffs. Override reports match closure records by admin and rider.
47. **(M6)** Someone who didn't build openxpress can install, configure, back up and restore it using the documentation, without changing code.
48. **(M6)** **A new rider completes a delivery without help** after standard onboarding, on a supported phone and using a real mobile network.
49. **(M6)** Main screens pass the agreed checks for loading, empty, error, success, pending and outdated-data states, where they apply.
50. **(M6)** Automated tests, privacy and security reviews, and recovery tests pass, with no unresolved launch-blocking problems. Pilot targets and a backup process are agreed before real deliveries begin.

---

## 15. Milestones

Build small, testable parts that work from start to finish. Each milestone includes automated tests for its important rules.

### Milestone 0: Rules and field tests

- Agree on statuses, permissions and assumptions, and settle the decisions needed before building.
- Choose the technology in its separate conversation, then set up the project and company settings.
- Test background location, push notifications, Google Maps handoff and bus-stop matching on riders' real phones in Lagos.
- Set targets for location gaps, page updates and launch volume, plus any operating limits without defaults.

**Done when:** the main technical risks have been tested, and any needed scope changes are approved.

### Milestone 1: Full delivery flow

- Admin dashboard and the work queues needed for this flow
- Staff sign-in, admin and rider management, basic customers and areas, exact pins, typed-in fees and basic shifts
- Create → assign → push → accept or reject → pickup → deliver
- Pre-pickup reassignment, removal and cancellation
- Several active orders, rider maps and directions
- Recipient page, code, rider and admin closure, code limits and link expiry
- Custody, attempt 1, history, audit logs and safe retries

**Done when:** an internal test completes several deliveries from order creation to verified closure.

### Milestone 2: Problem handling

- Pickup problems, failed deliveries, attempts, the `IMPOSSIBLE` flag, and free or paid retries with typed-in fees
- Handoffs, admin transfers, hub receipt, sending parcels out again, return trips and returns
- Rules for ending shifts while holding parcels
- Code replacement, link replacement and extension, and closure corrections
- Work queues for pickup problems, failed deliveries, hub parcels, pending transfers and expiring links

**Done when:** every problem-handling path has an allowed outcome and clear custody in internal tests.

### Milestone 3: Customers and pricing

- Full customer records and manual balance history
- General and customer price lists, including changes during order creation
- Suggested delivery and retry fees, and charge adjustments

**Done when:** every pricing option works without changing existing orders.

### Milestone 4: Location

- Required location permission and full-shift tracking
- Admin map, rider alerts queue, online status, outdated-location warnings, closing reminders and maximum shift length
- Approximate rider area on recipient pages
- Location retention and cleanup

**Done when:** tracking meets the agreed targets on supported phones without exposing exact locations publicly.

### Milestone 5: Business and public pages

- Customer email lists, business links, OTPs and sessions
- Business orders and history, including approximate rider area
- Home and Contact us pages
- Delivery requests, new-request queue, customer matching, review and conversion

**Done when:** customer data is kept separate, and requests become orders only after an admin converts them.

### Milestone 6: Reports, launch and pilot

- Rider and override reports
- Security, privacy, accessibility, performance, field and recovery testing
- Monitoring, self-hosting guide, operating procedures and open-source release materials
- A small pilot in Lagos, followed by a review against the agreed targets

**Done when:** all acceptance criteria pass, the pilot is complete, and the owner decides whether to launch more widely.

**Earlier milestones use internal tests only. Real deliveries start with the Milestone 6 pilot, after its launch checks pass.**

---

## 16. Assumptions and open decisions

### 16.1 Assumptions

Use these defaults unless the project owner changes them. A39–A44 were added during the rewrite to close remaining gaps. A45–A46 were added on 1 December 2026 with the rider sign-in decisions.

| ID | Assumption | Section |
|---|---|---|
| **A1** | Setup creates the first admin. Admins manage staff accounts, and the last active admin can't be disabled. | 2.1 |
| **A2** | A request can have one pickup and several drop-offs. Each drop-off becomes an order. | 5.2, 7.3 |
| **A3** | Phone and email can suggest customer matches, but records are never linked or merged automatically. | 5.2 |
| **A4** | Both exact pins are required before assignment. Written addresses and landmarks are also stored. | 5.2 |
| **A5** | Removing a rider before pickup without choosing another returns the order to `CREATED`. | 8.1 |
| **A6** | An admin can record a failed delivery for a rider, or when the parcel isn't with a rider. | 8.1 |
| **A7** | To return an order, an admin records who received the parcel for the sender, when, and any notes. | 8.1, 8.5 |
| **A8** | An admin can close a failed order as delivered if the recipient has the parcel. | 8.1 |
| **A9** | After a failed delivery, a lost, stolen or destroyed parcel can be cancelled if marked `IMPOSSIBLE`. Cancelled orders can't be reopened. | 8.1 |
| **A10** | Pickup problems don't change the `ACCEPTED` status. An admin chooses what's next. | 8.1 |
| **A11** | A sender recall after pickup is recorded as a failed delivery, then a return. It doesn't count as a rider failure. | 8.1 |
| **A12** | Admins can correct mistaken deliveries and returns using the history, custody, assignment, attempt, reporting, link and code rules described. | 8.1, 8.4, 8.7, 10.5 |
| **A13** | Daily handoff codes follow the visibility, uniqueness, reuse, expiry, attempt and reset rules described. | 8.4 |
| **A14** | After pickup, admin reassignment uses a pending transfer. The current rider remains responsible until handover is confirmed, and a pending transfer blocks code handoffs. | 8.4 |
| **A15** | Sending a parcel out again during the same open attempt isn't a new retry and adds no fee. | 8.4 |
| **A16** | Hub assignments are accepted internally without changing order status. Riders must confirm receipt of parcels from the hub. | 8.3, 8.4 |
| **A17** | Each failure records who or what was responsible, and an admin confirms it. | 8.5 |
| **A18** | A retry that never goes out is failed as "Not attempted". It isn't a rider failure, and an admin can void its charge. | 8.5 |
| **A19** | `IMPOSSIBLE` follows the blocking, transfer, sharing and privacy rules described. | 8.5 |
| **A20** | Retries use the same delivery code unless an admin replaces it. | 8.6 |
| **A21** | By default, the code locks after five incorrect rider attempts. | 8.6 |
| **A22** | After a lockout, an admin can replace the code or use the normal override. Code reveals are limited to the listed statuses, and admin attempts are limited separately. | 8.6 |
| **A23** | Recipient links for open orders last up to 30 days by default. The warning, extension and replacement rules apply. An active link still gets its full 24 hours after delivery or return. | 8.7 |
| **A24** | By default, OTPs last 10 minutes, allow 5 attempts, limit resends and can be used once. Sessions last 24 hours. The limits are configurable. | 8.8 |
| **A25** | Admins can replace business links. This disables the old link and ends its sessions. | 8.8 |
| **A26** | Riders can't clock out with parcels, and normally must clock out before signing out. Admins can end a shift without changing custody. If location permission is removed, sign-out is still allowed and alerts an admin. | 6.1, 9.1 |
| **A27** | Riders are reminded to clock out. At the maximum shift length, the shift and tracking end and an admin is alerted. | 9.1 |
| **A28** | Admins manage areas and bus stops. If none is close enough, the rider's area is shown as unavailable. | 9.3, 9.4 |
| **A29** | Riders lose access to recipient contact details after a configurable period. | 6.2 |
| **A30** | Each route direction has its own price. | 10.2 |
| **A31** | Use the customer's price list first. If it doesn't have the route, offer the general price with a clear label. | 10.3 |
| **A32** | Warn admins before they change a general price while creating an order. | 10.3 |
| **A33** | Charge adjustments require a reason, are logged and don't replace the original charge. | 10.4 |
| **A34** | For a paid retry, suggest the original delivery fee and let the admin change it. | 10.4 |
| **A35** | Only admins see price estimates. The public form doesn't show them. | 7.3, 10.4 |
| **A36** | Rider reports also include rejections, closure methods and overrides. Deliveries and failures are credited to the rider who has, or last had, the parcel. | 10.5 |
| **A37** | Senders and recipients are contacted manually. Hub notifications to senders are recorded, and OTP is the only automatic email. | 8.4, 11.1 |
| **A38** | Code handoffs and clocking in or out require a server response. | 11.2 |
| **A39** | An assignment can be marked as a return trip, including when the order is `IMPOSSIBLE`. | 8.3 |
| **A40** | Direct rider transfers create the new accepted assignment when completed. Assignments end under the hub and closure rules described. | 8.3 |
| **A41** | Customers are active or inactive. Inactive customers can't get new orders, but existing orders and access continue. | 10.1 |
| **A42** | Riders need an active shift to accept orders, receive parcels or update deliveries. | 6.1 |
| **A43** | Senders and recipients don't see rider names, because a name change could reveal a reassignment. | 2.2 |
| **A44** | Senders see sender-facing failure reasons but not fees. Recipients see only that an attempt failed. | 2.2, 7.2 |
| **A45** | Ending a rider's session doesn't change their shift, custody or assignments. An admin handles those separately under the existing rules. D9 still covers suspended riders who are holding parcels. | 6.1, 13.2 |
| **A46** | Riders can share a phone one at a time. Before switching riders, the first must sign out under the existing rules, including A26, and any unsent actions must be handled. One rider's actions must never be sent from another's account. | 6.1, 13.2 |

### 16.2 Open decisions

"None" means there's no safe default, so the decision must be made by the deadline. "Before building" means before Milestone 1 begins. Decided items stay here for reference. For partly decided items, the deadline applies to what's still open.

| ID | Decision | Owner | Needed by | Default |
|---|---|---|---|---|
| **D1** | **Decided:** Riders use a phone number and password, on one phone at a time. Admins end sessions and reset passwords. Lost and shared phones follow [6.1](#61-sign-in-shifts-and-availability). A45 and A46 remain changeable assumptions. | Project owner and technical lead | Decided 1 December 2026 | Not needed |
| **D2** | **Decided:** Android only at launch, installed directly from an APK. Riders use their own phones from a tested list. Who pays for mobile data depends on rider type, but the stricter data-use target applies to everyone. **Still open:** the supported models and Android versions, chosen after surveying riders. | Project owner and technical lead | Before field testing, and no later than the start of Milestone 1 | None |
| **D3** | **Decided:** Up to 50 riders per company in the first six months, and up to 5 admins using the portal at once at six months. Load-test with 1,000 orders a day, 50 riders and 5 admins at once; this is a test target, not a forecast. **Still open:** expected orders, riders and admins at launch and after six months. | Project owner | Before building | None |
| **D4** | **Decided:** Running one company's copy must cost under $50 a month, excluding rider phones and data. One developer builds the MVP, and the development team runs the first company's server. **Still open:** pilot deadline, length of support after launch and backup cover for the developer. Support hours and the outage process are in D13. | Project owner | Before building | None |
| **D5** | **Decided:** MIT License | Project owner | Decided 1 December 2026 | Not needed |
| **D6** | Whether returns need stronger proof than the admin's receipt record | Project owner | Before Milestone 2 | Use the admin's receipt record |
| **D7** | Whether returns have a fee | Project owner | Before Milestone 2 | No automatic fee |
| **D8** | Parcel size, weight and value limits; prohibited items; liability for loss or damage | Project owner and legal adviser | Before Milestone 2 | None |
| **D9** | What happens when a rider is suspended while holding parcels | Project owner | Before Milestone 2 | Block new work and have an admin arrange a handover. If the account may be compromised, revoke access immediately and have an admin handle the transfer. |
| **D10** | Who can approve address changes after pickup, and whether the fee changes | Project owner | Before Milestone 2 | Don't change the address after pickup |
| **D11** | Whether the public request form should show estimates | Project owner | Before Milestone 5 | Don't show estimates |
| **D12** | On-demand or scheduled orders, and how to identify late orders | Project owner | Before the pilot | On demand, with an optional requested pickup time; no automatic late status |
| **D13** | Working hours, after-hours support and the backup process for outages | Project owner | Before the pilot | None |
| **D14** | ID, license, guarantor and contract checks for external riders, and where to keep those records | Project owner and legal adviser | Before the pilot | Keep records outside openxpress; required checks have no default |
| **D15** | Rider tracking notice and any required consent, data-retention periods and Nigerian legal review | Project owner and legal adviser | Before the pilot | Keep raw location data for 30 days, subject to review; no default for the other decisions |
| **D16** | Current performance and pilot targets: deliveries verified without an override, time to assign, failed deliveries, "where's my parcel?" calls, and location coverage | Project owner | Before the pilot | None |

---

## 17. Building from this scope

### 17.1 Scope control

- Use this document as the approved baseline, but treat **[A]** items as changeable assumptions.
- Don't silently add features or build future features early.
- If a rule is missing or unclear, ask instead of guessing. Record the answer here.
- Before building, propose a short architecture, project structure, data model and milestone plan for review.
- Build small parts that work from start to finish, with tests for business rules, permissions and important workflows.
- Keep the server in control of statuses, assignments, custody, charges and verification.
- Never include exact rider coordinates in responses to senders or recipients. Never expose secrets in logs or unauthorized responses.
- Record approved scope changes and why they were made. Check the affected rules, records, acceptance criteria and milestones together.
- Choose a reliable, maintainable MVP over unnecessary complexity.

### 17.2 Constraints for the tech-stack conversation

**This section doesn't choose a technology.** The options must support:

1. Full-shift background location on riders' actual phones, including with Google Maps open, plus operating-system permissions, battery limits and app-store requirements
2. Reliable rider push notifications
3. Map pins and opening locations in the Google Maps app, with acceptable map costs
4. Matching coordinates to the nearest managed bus stop or area
5. OTP email delivery
6. Encrypted delivery codes, with the key stored outside the database, and protected, reusable recipient-link tokens
7. Related changes that succeed or fail together, conflict prevention and safe retries
8. Saved rider actions that survive app restarts
9. Scheduled cleanup and shift limits, with access expiry checked on every request
10. Separate responses for admins, riders, senders and recipients
11. Rider app builds, company branding, distribution and updates, including for other companies that self-host
12. Simple installation, configuration, upgrades, backup, recovery and monitoring at a reasonable cost

The technology choices are recorded in [`tech-stack.md`](tech-stack.md).
