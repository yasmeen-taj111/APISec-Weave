# APISec Weave — Feature Architecture, Synthetic Data & Judges Presentation Playbook

> **Event:** CyberShield 2026 • Track 2: Cloud & Application Security  
> **Product:** APISec Weave — Context-Aware API Access Firewall  
> **Tagline:** *“Connect the access. Catch the abuse.”*  
> **Core Architectural Rule:** *“Behavioural analysis must never override failed authentication or authorization.”*

---

## Table of Contents
1. [Executive Summary & Problem Hook](#1-executive-summary--problem-hook)
2. [Detailed Feature Breakdown: What Each Feature Does & How It Works](#2-detailed-feature-breakdown-what-each-feature-does--how-it-works)
   - [Feature 1: Multi-Stage Context-Aware Security Enforcement Pipeline](#feature-1-multi-stage-context-aware-security-enforcement-pipeline)
   - [Feature 2: Attack Replay Lab (Signature Differentiator)](#feature-2-attack-replay-lab-signature-differentiator)
   - [Feature 3: Request Monitor & Full Pipeline Trace](#feature-3-request-monitor--full-pipeline-trace)
   - [Feature 4: Incident Investigation & Threat Actor Profiling](#feature-4-incident-investigation--threat-actor-profiling)
   - [Feature 5: Intent Graph (Access Topology)](#feature-5-intent-graph-access-topology)
   - [Feature 6: Policy Configuration & Invariant Protection](#feature-6-policy-configuration--invariant-protection)
3. [Synthetic Banking Data Reference](#3-synthetic-banking-data-reference)
   - [Pre-Seeded Identities & Tokens](#pre-seeded-identities--tokens)
   - [Pre-Seeded Accounts & Balances](#pre-seeded-accounts--balances)
   - [Synthetic Transactions](#synthetic-transactions)
   - [Multi-Tenant Architecture](#multi-tenant-architecture)
4. [Step-by-Step Judges Presentation Playbook (5-Minute Winning Pitch)](#4-step-by-step-judges-presentation-playbook-5-minute-winning-pitch)
   - [Minute-by-Minute Pitch Script](#minute-by-minute-pitch-script)
   - [Exact On-Screen Click Walkthrough](#exact-on-screen-click-walkthrough)
   - [Anticipated Judge Q&A and Winning Responses](#anticipated-judge-qa-and-winning-responses)
   - [Presentation Delivery Tips](#presentation-delivery-tips)

---

## 1. Executive Summary & Problem Hook

### The Industry Blindspot: OWASP API1:2023 (BOLA / IDOR)
Traditional perimeter security tools (WAFs, API gateways, reverse proxies) inspect tokens and payloads. However, they suffer from a fundamental architectural limitation:
- **Valid Token + Malicious Parameter:** An attacker logs in legitimately with their own account, receives a 100% valid JWT/bearer token, and then simply modifies an endpoint parameter (`GET /api/accounts/ACC-2001` instead of `ACC-1001`).
- **The Failure:** The API gateway validates the token signature, checks that the JSON payload is well-formed, and routes the request to backend microservices. The backend retrieves the requested account directly from the database without validating whether the caller actually owns that object.
- **The Consequence:** Millions of customer records are exposed through Broken Object Level Authorization (BOLA).

### The APISec Weave Solution
APISec Weave is an intelligent, context-aware API firewall that couples **server-side mandatory object ownership and tenant boundary verification** with a lightweight **Intent Graph access history model**. 

It guarantees that:
1. **Legitimate identity does not equal universal access.**
2. **Behavioural analysis never overrides mandatory security denials.** If a caller does not own a resource, they are blocked immediately (`HTTP 403`) regardless of their behavioral score or firewall operating mode.

---

## 2. Detailed Feature Breakdown: What Each Feature Does & How It Works

### Feature 1: Multi-Stage Context-Aware Security Enforcement Pipeline

#### What It Does:
Every incoming API request is routed through a rigorous 7-stage context-aware evaluation chain before touching sensitive backend databases or financial records.

#### How It Works Under the Hood:
1. **Request Ingress & Metadata Capture (`main.py`):**
   - High-resolution monotonic timers start (`time.perf_counter()`) to measure execution latency down to sub-millisecond precision.
2. **Server-Side Authentication & Identity Resolution (`core/auth.py`):**
   - The firewall extracts bearer or demo tokens from headers (`Authorization: Bearer <token>` or `X-Demo-Token`).
   - The identity is resolved strictly from trusted database state (`User` table).
   - **Spoofing Defense:** Untrusted client headers like `X-User-Id`, `X-Customer-Id`, or `X-Tenant-Id` are explicitly ignored as identity proofs.
   - If token is missing $\rightarrow$ `HTTP 401 BLOCK` (`UNAUTHENTICATED`).
   - If token is invalid $\rightarrow$ `HTTP 401 BLOCK` (`INVALID_CREDENTIALS`).
3. **Function-Level Authorization (FLAC) (`core/permissions.py`):**
   - Evaluates whether the caller's role (`customer`, `security_admin`, `auditor`) is permitted to execute the target action.
   - E.g., customer attempting to invoke `/api/protected/admin-policy-action` is immediately denied with `HTTP 403 BLOCK` (`FUNCTION_PERMISSION_DENIED`).
4. **Object-Level Authorization & Tenant Boundary (OLAC) (`core/object_auth.py`):**
   - Fetches target resource from database and performs two mandatory boundary checks:
     - **Tenant Boundary:** `account.tenant_id == user.tenant_id`. If different $\rightarrow$ `HTTP 403 BLOCK` (`TENANT_BOUNDARY_VIOLATION`).
     - **Resource Ownership:** `account.owner_id == user.id`. If different $\rightarrow$ `HTTP 403 BLOCK` (`RESOURCE_OWNERSHIP_MISMATCH`).
5. **Intent Graph Behavioural Analysis (`core/behavioural_engine.py`):**
   - Evaluates caller's historical access window:
     - Rapid enumeration ($\ge N$ distinct resources in $T_{\text{short}}$) $\rightarrow$ `ENUMERATION_PATTERN`.
     - Low-and-slow harvesting ($\ge N$ distinct resources in $T_{\text{long}}$) $\rightarrow$ `HARVESTING_PATTERN`.
     - Repeated authorization failures ($\ge N$ rejections in $T_{\text{fail}}$) $\rightarrow$ `REPEATED_AUTH_FAILURES`.
     - High request frequency ($\ge N$ requests in $T_{\text{burst}}$) $\rightarrow$ `SUSPICIOUS_BURST`.
     - Cross-owner targeting $\rightarrow$ `UNUSUAL_RESOURCE_DIVERSITY`.
6. **Policy Decision Engine (`core/decision_engine.py`):**
   - Enforces the non-negotiable invariant:
     - Mandatory Auth / FLAC / OLAC failure $\rightarrow$ Always `BLOCK`.
     - Mandatory passed + Clean behavioural signals $\rightarrow$ `ALLOW` (`AUTHORIZED_REQUEST`).
     - Mandatory passed + Behavioural signal in `enforcement` mode $\rightarrow$ `BLOCK`.
     - Mandatory passed + Behavioural signal in `monitor_only` mode $\rightarrow$ `ALERT` (passes request, records alert in audit trail and response headers).
7. **Persistent Audit Recording (`core/audit_logger.py`):**
   - Persists all request attributes into SQLite `audit_events` synchronously so subsequent requests immediately reflect updated access counts.

---

### Feature 2: Attack Replay Lab (Signature Differentiator)

#### What It Does:
The Attack Replay Lab is the primary demonstration differentiator of APISec Weave. It allows security operators and judges to send the **exact same reproducible synthetic attack sequences** to two local engines simultaneously:
1. **Deliberately Vulnerable Educational Baseline (`/api/vulnerable/...`)**: Demonstrates standard Broken Object Level Authorization (OWASP API1:2023).
2. **Protected APISec Weave Firewall (`/api/protected/...`)**: Enforces the context-aware pipeline.

#### How It Works Under the Hood:
- Built in `backend/app/api/replay.py`.
- Dispatches synthetic requests sequentially using in-memory HTTP test client dispatch.
- Evaluates the responses from both engines:
  - **Baseline:** If baseline returned `HTTP 200` for an account not owned by the caller, it flags an **Unauthorized Data Disclosure** and captures the leaked financial data snippet (e.g. balance, owner name, transactions).
  - **Protected:** Verifies that protected API returned `HTTP 403 Forbidden` with the expected reason code and that protected disclosures remain strictly **0**.
- Calculates live comparison metrics: Total Requests, Unauthorized Requests, Baseline Disclosures, Protected Disclosures, Alerts, Blocks, and False Positives.

#### The 7 Predefined Replay Scenarios:
1. **Legitimate Account Access (`legitimate_account_access`):**
   - Alice requests her owned accounts (`ACC-1001` and `ACC-1002`).
   - *Baseline:* 200 OK. *Protected:* 200 OK (`ALLOW`, `AUTHORIZED_REQUEST`).
   - *Result:* Proves benign traffic passes smoothly.
2. **Cross-Customer BOLA / IDOR Attempt (`cross_customer_access`):**
   - Alice accesses her account `ACC-1001`, then tampers with the URL to request Bob's account `ACC-2001`.
   - *Baseline:* 200 OK — Leaks Bob's checking account balance ($8,920.00).
   - *Protected:* 403 Forbidden (`BLOCK`, `RESOURCE_OWNERSHIP_MISMATCH`). 0 data leaked.
3. **Cross-Tenant Boundary Traversal (`cross_tenant_access`):**
   - Alice (Tenant Alpha) queries Carol's account (`ACC-3001`) in Tenant Beta.
   - *Baseline:* 200 OK — Leaks cross-tenant enterprise checking balance ($21,400.00).
   - *Protected:* 403 Forbidden (`BLOCK`, `TENANT_BOUNDARY_VIOLATION`).
4. **Rapid Resource Enumeration Attack (`rapid_resource_enumeration`):**
   - Attacker Eve queries 6 distinct accounts in rapid sequence (`ACC-9001`, `ACC-1001`, `ACC-1002`, `ACC-2001`, `ACC-2002`, `ACC-3001`).
   - *Baseline:* 200 OK on all 6 — Discloses financial data across the entire institution.
   - *Protected:* Blocks all foreign accounts and triggers `ENUMERATION_PATTERN`.
5. **Low-and-Slow Account Harvesting (`low_and_slow_harvesting`):**
   - Probing multiple customer IDs spaced out over time.
   - *Baseline:* Leaks every surveyed account without tracking.
   - *Protected:* Blocks unauthorized accesses and triggers `HARVESTING_PATTERN`.
6. **Repeated Authorization Failures (`repeated_auth_failures`):**
   - Attacker accumulates consecutive rejections.
   - *Baseline:* Treats each request independently with zero failure tracking.
   - *Protected:* Accumulates failures and escalates to `REPEATED_AUTH_FAILURES`.
7. **Legitimate High-Volume Traffic (`legitimate_high_volume`):**
   - Alice performs multiple rapid queries on her own legitimate accounts.
   - *Baseline:* 200 OK. *Protected:* 200 OK (`ALLOW`, `AUTHORIZED_REQUEST`).
   - *Result:* Verifies that high-volume benign bursts on owned accounts produce **zero false positives**.

---

### Feature 3: Request Monitor & Full Pipeline Trace

#### What It Does:
Provides real-time visibility into every request passing through the firewall, displaying timestamp, identity, tenant, endpoint, target resource, pipeline stage outcomes, decision, and latency.

#### How It Works Under the Hood:
- Queries `/api/audit/events` with server-side filters:
  - Text search: identity, endpoint, resource ID, or reason code.
  - Decision filter: `ALLOW`, `ALERT`, `BLOCK`.
  - Reason code filter & Identity filter.
- **Pipeline Stage Badging:** Distinguishes between **Mandatory Denials** (Auth, BOLA, Tenant, FLAC) and **Behavioural Blocks/Alerts** (Enumeration, Burst, Harvesting).
- **Inspection Drawer:** Clicking any row opens a comprehensive breakdown displaying:
  - Authentication status (`PASSED` / `FAILED`)
  - Function Auth status (`PASSED` / `FAILED`)
  - Object Auth status (`PASSED` / `FAILED`)
  - Target resource ID & verified resource owner
  - Triggered behavioural signals JSON array
  - Sub-millisecond execution latency

---

### Feature 4: Incident Investigation & Threat Actor Profiling

#### What It Does:
Provides deep-dive forensic analysis into any identity (e.g. `eve_attacker`, `alice`, `bob`).

#### How It Works Under the Hood:
- **Threat Risk Index (0-100):**
  $$\text{Risk Score} = \min\left(100, (\text{Blocks} \times 25) + (\text{Alerts} \times 10)\right)$$
  - Green (0–19): Benign normal user.
  - Amber (20–49): Moderate risk / repeated anomalies.
  - Red (50–100): Critical threat actor actively attempting exploitation.
- **Targeted Resource Blast Radius:**
  - Aggregates all accounts probed by this identity.
  - Badges each resource as **Owned** vs **Foreign Owner**.
  - Summarizes attempts vs blocked counts per resource.
- **Chronological Threat Progression Timeline:**
  - Displays chronological order of actions with visual node connectors.
  - Generates human-readable **Root Cause Analysis** explaining precisely why each request was allowed, alerted, or blocked.

---

### Feature 5: Intent Graph (Access Topology)

#### What It Does:
Provides an interpretable, interactive topological map of observed identity-to-resource access patterns without the operational overhead of a heavy graph database.

#### How It Works Under the Hood:
- Built in `backend/app/core/intent_graph.py`.
- Scans `users`, `accounts`, and recent `audit_events` to construct:
  - **Identity Nodes:** User, role, tenant, and calculated risk score.
  - **Resource Nodes:** Account ID, type, balance, and legitimate owner.
  - **Tenant Boundary Nodes:** Segregated organization environments (`tenant-alpha`, `tenant-beta`).
  - **Edges:**
    - `OWNS`: Legitimate ownership link between user and account (teal).
    - `BELONGS_TO`: Organization membership link to tenant.
    - `ACCESS`: Dynamic interaction edge colored by outcome:
      - **Emerald Green:** Normal authorized access.
      - **Amber:** Behavioural anomaly alert.
      - **Red (Highlighted):** Enforced BOLA/IDOR block with cross-customer warnings.
- Interactive node inspection displays connected edges and access frequencies on click.

---

### Feature 6: Policy Configuration & Invariant Protection

#### What It Does:
Allows security administrators to tune detection windows and thresholds or toggle between **Enforcement Mode** and **Monitor-Only Mode**.

#### How It Works Under the Hood:
- Persisted in the `policy_configs` SQLite table.
- Accessible via `/api/policy` (`GET`, `PUT`, `POST /reset`).
- **Function-Level Authorization (FLAC):** Only users with role `security_admin` (e.g. Dave Admin) are authorized to modify policy settings. Customers attempting to modify thresholds receive `HTTP 403 Forbidden`.
- **Server-Side Input Bounds Validation:** Enforced via Pydantic (`Field(ge=..., le=...)`), rejecting negative values or impossible windows.
- **Invariant Protection Card:** Visually reminds operators that mandatory authorization checks (Auth, BOLA, Tenant isolation) remain active in every mode and cannot be disabled by configuration.

---

## 3. Synthetic Banking Data Reference

All data used in APISec Weave is completely synthetic, deterministic, and self-contained. No real customer data, third-party APIs, or external keys are used.

### Why Do We Have 5 Identities When Scenarios Focus on Alice & Eve?

At first glance, it may seem like only **Alice** (customer) and **Eve** (attacker) are needed. However, in **CyberShield 2026 Track 2 (Cloud & Application Security)**, full multi-tenant isolation, authorization, and administrative boundaries require **5 distinct roles**:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       THE 5 DEMO IDENTITIES ROLES                           │
├───────────────┬──────────────────┬──────────────────────────────────────────┤
│ Identity      │ Security Role    │ Why It Is Essential for the Judges       │
├───────────────┼──────────────────┼──────────────────────────────────────────┤
│ Alice Vance   │ Legitimate User  │ Proves benign traffic & 0 false positives│
│ Bob Diaz      │ Target Victim    │ The victim whose data BOLA tries to leak │
│ Carol Zhang   │ Cloud Tenant Beta│ Proves cross-tenant boundary isolation   │
│ Dave Admin    │ Security Admin   │ Proves Function-Level Authorization(FLAC)│
│ Eve Malory    │ Threat Actor     │ Automated bot: rapid enumeration & bursts│
└───────────────┴──────────────────┴──────────────────────────────────────────┘
```

1. **Why Bob Diaz (`bob`) exists:**
   - **Bob is the Victim!** When Alice or Eve attempts Broken Object Level Authorization (BOLA/IDOR), whose data are they trying to steal? **Bob's accounts (`ACC-2001` and `ACC-2002`)!**
   - Without Bob in the database, there is no "other customer" to demonstrate unauthorized access against. When Alice requests `ACC-2001`, Bob is the legitimate owner whose private balance (\$8,920.00) would be leaked by vulnerable systems.
2. **Why Carol Zhang (`carol`) exists:**
   - **Carol represents Cross-Tenant Cloud Isolation!** Carol belongs to **`tenant-beta`**, a completely separate corporate organization.
   - When Alice or Eve tries to access Carol's account (`ACC-3001`), APISec Weave enforces multi-tenant boundaries and triggers `TENANT_BOUNDARY_VIOLATION`. This directly fulfills Track 2 Cloud Security criteria.
3. **Why Dave Admin (`dave_admin`) exists:**
   - **Dave proves Function-Level Access Control (FLAC)!**
   - A regular customer (Alice or Eve) should *never* be able to modify firewall policies or access admin endpoints. If Alice calls `POST /api/protected/admin-policy-action`, she is blocked with `FUNCTION_PERMISSION_DENIED`. When Dave Admin logs in, the firewall permits the action.
4. **Why Alice Vance (`alice`) exists:**
   - Alice is the **benign baseline customer**.
   - She is used in Scenario 1 and Scenario 7 to prove that legitimate users can access their own accounts (`ACC-1001`, `ACC-1002`) and execute rapid transactions without triggering false positives.
5. **Why Eve Malory (`eve_attacker`) exists:**
   - Eve is the **malicious bot / threat actor**.
   - She has her own starter account (`ACC-9001`), but aggressively probes consecutive IDs across all customers in rapid succession, triggering Intent Graph signals like `ENUMERATION_PATTERN` and `REPEATED_AUTH_FAILURES`.

### How to Use the Identities in the Dashboard

You can use the identities in two distinct ways:

1. **Automated Attack Replay Lab (Tab 2):**
   - The lab executes predefined synthetic scripts where Alice and Eve send requests while targeting Bob's and Carol's accounts. You don't have to change anything manually; just click **Run Selected Scenario** or **Run All 7 Scenarios**.
2. **Interactive Live Access Sandbox (Overview Tab):**
   - Use the **Active Identity** dropdown in the top header to select any user (e.g. `alice`, `bob`, `carol`, `dave_admin`, `eve_attacker`).
   - In the **Interactive Access Sandbox** on the Overview page:
     - Click **Query Account Object** and select any account (e.g. `ACC-2001`).
     - Click **Send Live Request Now**.
     - If you are logged in as **Bob**, you get `HTTP 200 ALLOW` (Owner).
     - If you switch to **Alice** and query `ACC-2001`, you instantly get `HTTP 403 BLOCK (RESOURCE_OWNERSHIP_MISMATCH)`!
     - If you query Carol's `ACC-3001`, you get `HTTP 403 BLOCK (TENANT_BOUNDARY_VIOLATION)`!
     - Switch to **Admin Policy FLAC**, click Send: Alice gets blocked with `FUNCTION_PERMISSION_DENIED`, but Dave Admin succeeds with `HTTP 200 OK`!

---

### Pre-Seeded Identities & Tokens


### Pre-Seeded Accounts & Balances

| Account ID | Legitimate Owner | Tenant | Account Type | Masked Number | Balance (USD) | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ACC-1001` | Alice Vance (`usr_alice`) | `tenant-alpha` | Checking | `****4821` | \$14,250.00 | `active` |
| `ACC-1002` | Alice Vance (`usr_alice`) | `tenant-alpha` | Savings | `****9104` | \$45,100.00 | `active` |
| `ACC-2001` | Bob Diaz (`usr_bob`) | `tenant-alpha` | Checking | `****3302` | \$8,920.00 | `active` |
| `ACC-2002` | Bob Diaz (`usr_bob`) | `tenant-alpha` | Investment | `****7721` | \$62,000.00 | `active` |
| `ACC-3001` | Carol Zhang (`usr_carol`) | `tenant-beta` | Checking | `****1199` | \$21,400.00 | `active` |
| `ACC-9001` | Eve Malory (`usr_eve`) | `tenant-alpha` | Checking | `****9901` | \$100.00 | `active` |

---

### Synthetic Transactions

Each account is pre-populated with realistic synthetic ledger transactions:
- **`ACC-1001` (Alice Checking):**
  - `TXN-1001-1`: Payroll Direct Deposit (+\$4,200.00, credit)
  - `TXN-1001-2`: CyberShield Coffee Bar (-\$6.50, debit)
  - `TXN-1001-3`: Monthly Cloud Hosting (-\$149.99, debit)
- **`ACC-2001` (Bob Checking):**
  - `TXN-2001-1`: Consulting Fee Deposit (+\$5,500.00, credit)
  - `TXN-2001-2`: Hardware Supplier Invoice (-\$1,240.00, debit)
- **`ACC-3001` (Carol Tenant Beta):**
  - `TXN-3001-1`: Tenant Beta Intra-fund Transfer (+\$10,000.00, credit)

---

### Multi-Tenant Architecture
- **`tenant-alpha`:** Primary institutional tenant housing Alice, Bob, Dave Admin, and Eve.
- **`tenant-beta`:** Segregated corporate tenant housing Carol Zhang.
- **Boundary Guarantee:** Even if an attacker somehow bypasses object ownership, the tenant boundary filter blocks cross-tenant access with `TENANT_BOUNDARY_VIOLATION`.

---

## 4. Step-by-Step Judges Presentation Playbook (5-Minute Winning Pitch)

This script is structured for maximum impact during hackathon and competition judging.

### Minute-by-Minute Pitch Script

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    5-MINUTE PRESENTATION TIMELINE                            │
├───────────┬──────────────────────────────────────────────────────────────────┤
│ 0:00-1:00 │ The Hook: The #1 API vulnerability (OWASP API1:2023 - BOLA)      │
│ 1:00-2:00 │ The Core Invariant & APISec Weave Architecture                   │
│ 2:00-3:15 │ Signature Demo: The Attack Replay Lab (Live Side-by-Side Proof)  │
│ 3:15-4:15 │ Forensics: Request Monitor, Threat Profiling & Intent Graph      │
│ 4:15-5:00 │ Policy Tuning, Automated Test Evidence & Conclusion              │
└───────────┴──────────────────────────────────────────────────────────────────┘
```

#### Minute 0:00 – 1:00: The Problem Hook
> *“Judges, today nearly 80% of web and cloud traffic is API-driven. Yet the number-one threat in modern cloud security is OWASP API1: Broken Object Level Authorization (BOLA).*
>
> *Here is the dirty secret of API security: an attacker does not need to break encryption, steal admin keys, or inject SQL. They log in with their own completely valid credentials, get a legitimate token, and simply change the account number in the URL from their account to someone else's.*
>
> *Traditional API gateways let this request straight through because the token is cryptographically valid. That is why we built **APISec Weave: The Context-Aware API Access Firewall**.”*

#### Minute 1:00 – 2:00: The Architectural Invariant
> *“Our product tagline is: ‘Connect the access. Catch the abuse.’*
>
> *We built APISec Weave on one non-negotiable security invariant: **Behavioural analysis must never override failed authentication or authorization.** No matter how low a threat score is, or whether the firewall is in monitor-only mode, a caller can never access another customer's object.*
>
> *Our pipeline validates server-side identity, checks function permissions, enforces object ownership and tenant boundaries, and feeds every access into an interpretable access-history model we call the **Intent Graph**.”*

#### Minute 2:00 – 3:15: Live Demo — The Attack Replay Lab
*(Switch to screen: Click **Attack Replay Lab** tab)*
> *“Rather than just claiming our firewall works, we built our signature differentiator: the **Attack Replay Lab**. It sends identical synthetic request streams to two isolated implementations simultaneously: an educational vulnerable baseline and our protected firewall.*
>
> *Let's run Scenario 2: **Cross-Customer BOLA Attempt**. Here, Alice accesses her checking account, and then changes the ID to Bob's account `ACC-2001`.*
>
> *(Click **Run Selected Scenario**)*
>
> *Look at the live comparative results:*
> - *On the left: The vulnerable baseline failed object authorization. It returned HTTP 200 and leaked Bob's private financial records—balance $8,920.00.*
> - *On the right: APISec Weave evaluated object ownership server-side and returned HTTP 403 Forbidden with reason code `RESOURCE_OWNERSHIP_MISMATCH`. Protected disclosures: exactly zero.*
>
> *Now let's run Scenario 7: **Legitimate High-Volume Traffic**.*
> *(Select Scenario 7 and click Run)*
> *Notice that Alice makes rapid queries on her owned accounts. APISec Weave distinguishes legitimate bursts from enumeration, yielding **zero false positives**.”*

#### Minute 3:15 – 4:15: Deep Forensics & The Intent Graph
*(Switch to screen: Click **Request Monitor** and then **Incident Investigation**)*
> *“Let's look behind the curtain. In the **Request Monitor**, every request is preserved in our persistent audit store. Clicking any request opens our 7-stage pipeline inspection drawer, detailing authentication, FLAC, OLAC, behavioural signals, and sub-millisecond latency.*
>
> *In **Incident Investigation**, we can drill into threat actor `eve_attacker`. We calculate a live Threat Risk Index, map the blast radius across all targeted resources, and generate a chronological threat progression timeline with human-readable root-cause explanations.*
>
> *In the **Intent Graph**, we visually map identities, tenants, and accounts. Legitimate accesses appear in green, while BOLA violations light up in red with explicit foreign-owner warnings.”*

#### Minute 4:15 – 5:00: Policy Tuning, Verification & Close
*(Switch to screen: Click **Policy Configuration**)*
> *“In **Policy Configuration**, security administrators can configure detection windows and toggle between Monitor-Only and Enforcement modes. Notice that our UI and backend enforce the rule that mandatory authorization can never be disabled.*
>
> *Everything you see today is functional, locally runnable, and verified by **28 automated pytest test cases** covering every positive and negative security boundary.*
>
> *With APISec Weave, we prove that **a legitimate identity does not automatically have legitimate access to every resource.** Thank you, and we're ready for your questions!”*

---

### Exact On-Screen Click Walkthrough

Follow these exact clicks during your demonstration:

1. **Start on Overview Tab:**
   - Point to the **Core Security Invariant** banner: *“Behavioural analysis must never override failed authorization.”*
   - Show KPI metrics: Total Requests, Authorized Requests, Blocked Requests, and BOLA Disclosures Prevented.
2. **Navigate to Attack Replay Lab:**
   - Click the **Attack Replay Lab** tab (highlighted with the `SIGNATURE FEATURE` badge).
   - Click Scenario Card 2: **Cross-Customer BOLA / IDOR Attempt**.
   - Click the green **Run Selected Scenario** button.
   - Point to the red **Vulnerable Baseline Card** showing **1 Unauthorized Disclosure** with the leaked text snippet (*“Leaked: checking account balance $8,920.00 owned by bob”*).
   - Point to the green **Protected APISec Weave Card** showing **0 Unauthorized Disclosures (100% Defense)** and `HTTP 403` with `RESOURCE_OWNERSHIP_MISMATCH`.
3. **Run All 7 Scenarios:**
   - Click the **Run All 7 Scenarios** button.
   - Show the summary table proving 7 out of 7 scenarios passed the invariant, with zero protected disclosures and zero false positives.
4. **Inspect the Request Monitor:**
   - Click **Request Monitor**.
   - Point to the badges: Decision (`BLOCK`), Reason Code (`RESOURCE_OWNERSHIP_MISMATCH`), and Stage (`Mandatory Denial`).
   - Click the right arrow (`>`) on the top blocked request to open the **Audit Event Detail Modal**.
   - Show the 4 status cards: Authentication `PASSED`, Function Auth `PASSED`, Object Auth `FAILED`, Final Decision `BLOCK`.
5. **Inspect Incident Investigation:**
   - Click **Incident Investigation**.
   - Select identity `eve_attacker` from the dropdown.
   - Show the **Threat Risk Index** (calculated from blocks and alerts).
   - Point to the **Targeted Resource Footprint** showing which resources belong to Eve vs. foreign owners.
   - Scroll down the **Threat Progression Timeline** to show the root-cause analysis explaining BOLA and rapid enumeration.
6. **Show the Intent Graph:**
   - Click **Intent Graph**.
   - Click on identity `alice` and then `eve_attacker`.
   - Show how the relationship edges highlight green for authorized owned accounts and red for blocked foreign account probing.
7. **Demonstrate Policy Configuration:**
   - Click **Policy Configuration**.
   - Switch the operating mode from `Enforcement Mode` to `Monitor-Only Mode`.
   - Point to the prominent invariant banner reminding judges that mandatory object ownership remains enforced even in monitor-only mode.

---

### Anticipated Judge Q&A and Winning Responses

#### Q1: “Why couldn't an organization just use an API Gateway like Kong, Apigee, or AWS API Gateway to solve this?”
> **Winning Answer:**  
> *“Traditional API gateways are designed for perimeter traffic control—rate limiting, TLS termination, and token verification. Once the gateway confirms that the JWT is signed and valid, it routes the request downstream. Gateways do not have deep context into database object ownership or cross-tenant boundaries.  
> Implementing ownership checks inside every backend microservice leads to inconsistent code, developer error, and authorization bypasses. APISec Weave bridges this gap by acting as a context-aware authorization firewall that couples identity, database ownership, and the Intent Graph access history in one consistent, testable layer.”*

#### Q2: “If an attacker knows you use behavioural detection, can't they evade it with slow, low-volume requests?”
> **Winning Answer:**  
> *“That is the beauty of our core architectural rule: **Behavioural analysis never overrides mandatory authorization.**  
> If an attacker probes Bob's account once every 24 hours, they evade rate limiting and burst detection. But with APISec Weave, that request **still fails at Step 4 (Object-Level Authorization)** because they do not own the account. Behavioural detection is not our only line of defense—it is an intelligence layer that detects enumeration, harvesting, and anomalous patterns on top of non-negotiable object ownership.”*

#### Q3: “Does your Intent Graph require a heavy graph database like Neo4j?”
> **Winning Answer:**  
> *“No. We deliberately engineered the Intent Graph as a lightweight access-history topology model. It derives nodes, ownership edges, and access relationships directly from persistent audit events and relational database constraints. This eliminates the operational complexity, latency, and memory overhead of running an external graph cluster while providing full topological visibility.”*

#### Q4: “How do you ensure you don't block legitimate high-volume users as false positives?”
> **Winning Answer:**  
> *“We demonstrated this in Scenario 7 of our Attack Replay Lab. When Alice queries her owned accounts `ACC-1001` and `ACC-1002` at high frequency, APISec Weave verifies that the resource ownership check passes. We separate resource diversity and unauthorized failure rates from benign bursts on owned assets. As our automated tests verify, legitimate high-volume traffic receives `ALLOW` with `AUTHORIZED_REQUEST` and zero false positives.”*

#### Q5: “What makes APISec Weave different from a standard Web Application Firewall (WAF) like Cloudflare or AWS WAF?”
> **Winning Answer:**  
> *“A standard WAF looks for malformed payloads—SQL injection, cross-site scripting, or path traversal syntax. In a BOLA attack, the payload is completely clean: `GET /api/accounts/ACC-2001`. There are no illegal characters, no SQL syntax, and no anomalies in the HTTP structure. A traditional WAF is blind to BOLA. APISec Weave understands context: who the caller is, what object they own, what tenant they belong to, and their historical access intent.”*

---

### Presentation Delivery Tips

1. **Lead with Confidence:** Keep the focus on the primary differentiator: the **Attack Replay Lab**. Judges love seeing live comparisons between vulnerable code and protected code.
2. **Never Claim Fiction:** Be transparent about the prototype nature. Emphasize that it is an educational, locally runnable prototype backed by 28 automated tests, realistic synthetic data, and SQLite persistence.
3. **Use the Active Identity Switcher:** When demonstrating in the UI, use the top-right **Active Identity Switcher** to switch between Alice (customer), Dave Admin (security admin), and Eve (attacker) to show that permissions change dynamically.
4. **Emphasize the Reason Codes:** Highlight that APISec Weave does not just give generic 403 errors; it outputs stable, auditable reason codes (`RESOURCE_OWNERSHIP_MISMATCH`, `TENANT_BOUNDARY_VIOLATION`, `ENUMERATION_PATTERN`) that integrate directly with SIEMs and SOC workflows.
