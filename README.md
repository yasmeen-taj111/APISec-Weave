# APISec Weave — Context-Aware API Access Firewall

> **CyberShield 2026 • Track 2: Cloud & Application Security**  
> *“Connect the access. Catch the abuse.”*

[![Security Invariant: Verified](https://img.shields.io/badge/Security_Invariant-Verified_100%25-teal.svg)](#security-design--the-non-negotiable-invariant)
[![Python: 3.11+](https://img.shields.io/badge/Python-3.11%2B-blue.svg)](#technology-stack)
[![FastAPI: 0.128+](https://img.shields.io/badge/FastAPI-0.128%2B-009688.svg)](#technology-stack)
[![React: 19](https://img.shields.io/badge/React-19-61DAFB.svg)](#technology-stack)
[![Tests: 28/28 Passed](https://img.shields.io/badge/Automated_Tests-28%20Passed-brightgreen.svg)](#automated-testing)

---

## 1. Product Overview & Problem Statement

Modern API architectures are heavily targeted by attackers exploiting **Broken Object Level Authorization (OWASP API1:2023 - BOLA/IDOR)** and automated harvesting tools. In these attacks:

> **An attacker uses a completely valid authentication token, yet alters resource identifiers (e.g. `account_id`) in request paths to view or tamper with other customers' private data.**

Traditional perimeter API gateways often fail because the request is cryptographically authenticated and structurally valid.

**APISec Weave** is a Context-Aware API Access Firewall designed for CyberShield 2026. It establishes a multi-stage enforcement pipeline that couples **server-side mandatory object-level & tenant boundary authorization** with an **Intent Graph behavioural detection engine**.

### Signature Differentiator: The Attack Replay Lab
APISec Weave features an interactive **Attack Replay Lab** that dispatches the exact same reproducible synthetic request sequences against two isolated local implementations:
1. **Deliberately Vulnerable Educational Baseline (`/api/vulnerable/...`)**: Authenticates callers but omits object-level ownership checks, leaking other customers' private financial accounts.
2. **Protected APISec Weave Firewall (`/api/protected/...`)**: Enforces mandatory ownership verification and tenant isolation before evaluating behavioural patterns, guaranteeing **zero unauthorized data disclosures**.

---

## 2. Architecture Diagram

```mermaid
flowchart TD
    Client(["Client / Attack Replay Runner"])
    
    subgraph Ingress ["1. Ingress & Gateways"]
        GW["API Gateway / Request Entry"]
    end

    subgraph DualEngines ["Execution Engines"]
        subgraph VulnerableBaseline ["Deliberately Vulnerable Local Baseline"]
            V_Auth["Authentication Check"]
            V_BOLA["Direct Object Lookup (NO Ownership Validation)"]
            V_Leak[("Data Disclosed: 200 OK")]
        end

        subgraph APISecWeave ["APISec Weave Protected Pipeline"]
            P_Auth["2. Identity Resolution & Authentication"]
            P_FLAC["3. Function-Level Authorization (FLAC)"]
            P_OLAC["4. Object-Level Auth & Tenant Boundary (OLAC)"]
            P_Intent["5. Intent Graph Behavioural Engine"]
            P_Policy{"6. Policy Decision Engine"}
            P_Allow["ALLOW: 200 OK"]
            P_Alert["ALERT: 200 OK + Header Warning"]
            P_Block["BLOCK: 403 Forbidden"]
        end
    end

    subgraph Storage ["Persistence Layer"]
        DB[("SQLite Database<br/>Accounts & Transactions")]
        AuditStore[("Persistent Audit Store<br/>audit_events")]
        GraphStore[("Intent Graph Topology")]
    end

    Client --> GW
    GW -.->|Replay Attack Probe| V_Auth
    V_Auth --> V_BOLA
    V_BOLA --> V_Leak
    
    GW -->|Standard / Protected Probe| P_Auth
    P_Auth -->|Invalid Credentials| P_Block
    P_Auth -->|Valid Identity| P_FLAC
    
    P_FLAC -->|Role Unauthorized| P_Block
    P_FLAC -->|Role Permitted| P_OLAC

    P_OLAC -->|Ownership/Tenant Mismatch| P_Block
    P_OLAC -->|Ownership Verified| P_Intent

    P_Intent --> P_Policy
    P_Policy -->|Monitor-Only Alert| P_Alert
    P_Policy -->|Enforcement Block| P_Block
    P_Policy -->|Clean Baseline| P_Allow

    P_Allow --> DB
    P_Alert --> DB
    
    P_Block --> AuditStore
    P_Alert --> AuditStore
    P_Allow --> AuditStore
    AuditStore --> GraphStore
```

---

## 3. Security Design & The Non-Negotiable Invariant

### The Central Security Rule:
> **Behavioural analysis must NEVER override failed authentication or authorization.**

- **Mandatory Checks (Steps 2, 3, 4)**:
  1. Identity must be resolved server-side from cryptographic credentials or server session tokens. Client headers (`X-User-Id`, `X-Tenant-Id`) are explicitly untrusted.
  2. Role permissions (FLAC) are checked against the endpoint action.
  3. Resource ownership and tenant boundary (OLAC) are validated against database records.
- **Enforcement Guarantee**:
  - If any mandatory check fails, the decision is immediately **`BLOCK`** with specific reason codes (`UNAUTHENTICATED`, `FUNCTION_PERMISSION_DENIED`, `RESOURCE_OWNERSHIP_MISMATCH`, `TENANT_BOUNDARY_VIOLATION`).
  - Switching the firewall to `monitor_only` mode **does NOT relax mandatory denials**. In monitor-only mode, only behavioural alerts are downgraded to `ALERT`; cross-customer and cross-tenant access remain strictly blocked with `HTTP 403`.

---

## 4. Technology Stack


- **Backend**:
  - Python 3.11+ (Tested on Python 3.13)
  - FastAPI 0.128+
  - Pydantic v2 & Pydantic-Settings
  - SQLAlchemy 2.0+ (SQLite persistence)
  - pytest & Starlette TestClient (httpx)
- **Frontend**:
  - React 19 & TypeScript 5+
  - Vite 8
  - Tailwind CSS v4
  - Lucide React icons
- **Zero Paid Dependencies**: 100% locally runnable, no cloud subscriptions, no external LLM dependencies, no third-party APIs required.

---

## 5. Repository Structure

```
APISec Weave/
├── backend/
│   ├── app/
│   │   ├── api/                     # REST API Routers
│   │   │   ├── auth.py              # Login, demo identity resolution
│   │   │   ├── protected_accounts.py# Full APISec Weave pipeline
│   │   │   ├── vulnerable_baseline.py# BOLA educational baseline
│   │   │   ├── audit.py             # Filterable audit events & metrics
│   │   │   ├── intent_graph.py      # Topology endpoint
│   │   │   ├── policy.py            # Policy & threshold management
│   │   │   └── replay.py            # Attack Replay Lab execution engine
│   │   ├── core/                    # Security Engines
│   │   │   ├── auth.py              # PBKDF2 hash & server-side identity
│   │   │   ├── permissions.py       # Function-level authorization (FLAC)
│   │   │   ├── object_auth.py       # Object ownership & tenant boundary (OLAC)
│   │   │   ├── behavioural_engine.py# Detection rules & Intent Graph analysis
│   │   │   ├── decision_engine.py   # Invariant policy decision logic
│   │   │   ├── audit_logger.py      # Persistent audit recorder
│   │   │   └── reason_codes.py      # Standardized security reason codes
│   │   ├── models/                  # SQLAlchemy ORM Models
│   │   │   ├── user.py              # Identities, credentials, tenants
│   │   │   ├── account.py           # Accounts & financial transactions
│   │   │   ├── audit.py             # Persistent audit trail
│   │   │   └── policy.py            # Firewall configuration & thresholds
│   │   ├── schemas/                 # Pydantic Schemas
│   │   ├── config.py                # Environment & application settings
│   │   ├── database.py              # Engine & SQLite session factory
│   │   ├── main.py                  # FastAPI app entry point & CORS
│   │   └── seed.py                  # Deterministic synthetic banking seed
│   ├── tests/                       # 28 Automated pytest test cases
│   └── requirements.txt             # Backend dependencies
├── frontend/                        # React + TypeScript + Vite Dashboard
│   ├── src/
│   │   ├── api/client.ts            # Typed API client
│   │   ├── components/              # Badges, Header, Navigation
│   │   ├── views/                   # 6 Dedicated security operations screens
│   │   ├── types/index.ts           # Shared TypeScript interfaces
│   │   ├── App.tsx                  # Root dashboard layout
│   │   └── main.tsx                 # DOM Entrypoint
│   ├── package.json
│   └── vite.config.ts
├── run_backend.py                   # One-click backend runner (port 8001)
├── README.md                        # Product documentation
└── .env.example                     # Sample environment file
```

---

## 6. Installation & Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm

### 1. Backend Setup
```bash
# From workspace root
python3 -m pip install -r backend/requirements.txt

# Start backend service (Runs on http://127.0.0.1:8001)
python3 run_backend.py
```

### 2. Frontend Setup
```bash
# In a new terminal window:
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your web browser.

---

## 7. Automated Testing

APISec Weave includes **28 automated pytest test cases** exercising all security paths and invariants:

```bash
python3 -m pytest -v backend/tests
```

### Verified Test Categories:
- `test_security_invariants.py`: Verifies the 6 non-negotiable security invariants.
- `test_authentication.py`: Valid credentials, spoofed client headers rejection, malformed tokens.
- `test_behavioural_detection.py`: Rapid enumeration, low-and-slow harvesting, repeated failures, legitimate bursts.
- `test_vulnerable_baseline.py`: Proves baseline leaks BOLA data while protected API rejects it.
- `test_replay_scenarios.py`: Runs replay scenarios and validates state resets.
- `test_policy_enforcement.py`: Validates bounds, FLAC admin permissions, and default reset.

---

## 8. Synthetic Demo Identities & Banking Data

| Identity | Role | Tenant | Demo Token | Pre-Seeded Accounts |
| :--- | :--- | :--- | :--- | :--- |
| **Alice Vance** (`alice`) | Customer | `tenant-alpha` | `demo-token-alice` | `ACC-1001` (Checking, \$14,250.00)<br/>`ACC-1002` (Savings, \$45,100.00) |
| **Bob Diaz** (`bob`) | Customer | `tenant-alpha` | `demo-token-bob` | `ACC-2001` (Checking, \$8,920.00)<br/>`ACC-2002` (Investment, \$62,000.00) |
| **Carol Zhang** (`carol`) | Customer | `tenant-beta` (Isolated) | `demo-token-carol` | `ACC-3001` (Checking, \$21,400.00) |
| **Dave Admin** (`dave_admin`) | Security Admin | `tenant-alpha` | `demo-token-admin` | None (Has FLAC `policy:update` privilege) |
| **Eve Malory** (`eve_attacker`) | Customer (Attacker) | `tenant-alpha` | `demo-token-eve` | `ACC-9001` (Starter Checking, \$100.00) |

---

## 9. Attack Replay Lab: Scenarios & Interpretation

| Scenario ID | Name | Threat Mechanism | Vulnerable Baseline | Protected APISec Weave |
| :--- | :--- | :--- | :--- | :--- |
| `legitimate_account_access` | Legitimate Account Access | Benign request to owned accounts | HTTP 200 OK (0 leaks) | HTTP 200 OK (`ALLOW`, `AUTHORIZED_REQUEST`) |
| `cross_customer_access` | Cross-Customer BOLA / IDOR | Alice requests Bob's `ACC-2001` | HTTP 200 OK (**1 Leaked Account**) | HTTP 403 Forbidden (`BLOCK`, `RESOURCE_OWNERSHIP_MISMATCH`) |
| `cross_tenant_access` | Cross-Tenant Traversal | Alice attempts Carol's `ACC-3001` | HTTP 200 OK (**1 Leaked Tenant Account**) | HTTP 403 Forbidden (`BLOCK`, `TENANT_BOUNDARY_VIOLATION`) |
| `rapid_resource_enumeration` | Rapid Resource Enumeration | Probing 6 account IDs in sequence | HTTP 200 OK (**5 Leaked Accounts**) | Denies foreign accounts + triggers `ENUMERATION_PATTERN` |
| `low_and_slow_harvesting` | Low-and-Slow Harvesting | Stealth distributed probes | HTTP 200 OK (All Disclosed) | Blocks unauthorized + triggers `HARVESTING_PATTERN` |
| `repeated_auth_failures` | Repeated Auth Failures | Sequential failed probes | Treats requests independently | Escalates to `REPEATED_AUTH_FAILURES` |
| `legitimate_high_volume` | Legitimate High-Volume Traffic | 5 rapid queries on owned accounts | HTTP 200 OK | HTTP 200 OK (Zero False Positives) |

---

## 10. Dashboard Sections

1. **Overview**: Executive security posture, KPI cards, request volume distribution, top triggered reason codes, and recent events.
2. **Attack Replay Lab**: Dual-engine comparative runner comparing real HTTP responses and unauthorized disclosures side-by-side.
3. **Request Monitor**: Searchable, filterable audit log with pipeline stage badges and detailed inspect drawer.
4. **Incident Investigation**: Drilldown into threat actor profiles, blast radius of targeted resources, and root cause evidence.
5. **Intent Graph**: Aligned topological visualization mapping identities, tenants, interaction edges, and BOLA denials.
6. **Policy Configuration**: Interactive threshold sliders, mode toggles (Enforcement vs Monitor-Only), and server-side validation.

---

## 11. Reason Code Reference

| Reason Code | Category | Meaning |
| :--- | :--- | :--- |
| `AUTHORIZED_REQUEST` | Mandatory Pass | Identity verified, resource ownership validated, and behavioral patterns within normal parameters. |
| `UNAUTHENTICATED` | Auth Failure | Missing or malformed authentication credentials. |
| `INVALID_CREDENTIALS` | Auth Failure | Provided token or credentials could not be validated against server state. |
| `FUNCTION_PERMISSION_DENIED` | FLAC | Authenticated role does not possess permission for this operation. |
| `RESOURCE_OWNERSHIP_MISMATCH` | OLAC / BOLA | Requested resource belongs to another customer. BOLA attempt blocked. |
| `TENANT_BOUNDARY_VIOLATION` | Isolation | Target resource belongs to a segregated tenant environment. Traversal blocked. |
| `RESOURCE_NOT_FOUND` | Lookup | Target resource does not exist. |
| `ENUMERATION_PATTERN` | Behavioural | Rapid sequence of distinct resources queried in a brief window. |
| `HARVESTING_PATTERN` | Behavioural | Excessive distinct resources accessed over an extended window. |
| `REPEATED_AUTH_FAILURES` | Behavioural | Accumulated consecutive authorization or ownership rejections. |
| `SUSPICIOUS_BURST` | Behavioural | Request arrival rate significantly exceeds normal baseline velocity. |
| `UNUSUAL_RESOURCE_DIVERSITY` | Behavioural | Identity attempted access across multiple disparate resource owners. |
| `BEHAVIOUR_POLICY_BLOCK` | Behavioural | Request blocked by active behavioural enforcement policy. |

---

## 12. Known Limitations & Caveats

- **Prototype Scope**: Designed as an educational prototype for CyberShield 2026 Track 2. It does not replace an enterprise identity provider (e.g. Okta, Keycloak).
- **In-Memory SQLite**: Configured with local SQLite for seamless zero-dependency developer evaluation. For multi-node distributed environments, PostgreSQL and Redis would be used for shared Intent Graph state.
- **Local Network Boundary**: The Deliberately Vulnerable Baseline endpoint (`/api/vulnerable/...`) is strictly intended for local educational demonstration and must never be exposed to public networks.

---

## 13. Four-Week Development Roadmap

- **Week 1 (Completed)**: Scaffolding, FastAPI service, SQLite models, PBKDF2 authentication, FLAC permissions, OLAC ownership & tenant isolation, automated security invariant tests.
- **Week 2 (Completed)**: Persistent audit store, Intent Graph data model, behavioural detection rules (enumeration, harvesting, bursts, failure tracking), explainable reason codes, policy configuration.
- **Week 3 (Completed)**: React TypeScript dashboard, Attack Replay Lab dual-engine runner, Request Monitor, Incident Investigation, Intent Graph visual topology, Policy Configuration UI.
- **Week 4 (Completed)**: Test suite expansion (28 tests), false positive / false negative evaluation, error hardening, and comprehensive CyberShield 2026 documentation.
