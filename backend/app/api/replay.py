import json
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from starlette.testclient import TestClient

from backend.app.database import get_db, SessionLocal
from backend.app.models.user import User
from backend.app.models.account import Account
from backend.app.models.policy import PolicyConfig
from backend.app.schemas.replay import (
    ReplayScenarioInfo,
    ReplayRunResult,
    ReplayComparisonStepResult
)
from backend.app.seed import reset_database

router = APIRouter(prefix="/replay", tags=["Attack Replay Lab"])

SCENARIOS: Dict[str, Dict[str, Any]] = {
    "legitimate_account_access": {
        "id": "legitimate_account_access",
        "name": "Legitimate Account Access",
        "category": "Baseline Benign",
        "description": "Authenticated customer Alice Vance requests her legitimately owned checking (ACC-1001) and savings (ACC-1002) accounts.",
        "expected_baseline_behaviour": "HTTP 200 OK returned for both owned accounts.",
        "expected_protected_behaviour": "HTTP 200 OK returned. Decision ALLOW with reason code AUTHORIZED_REQUEST. No false positives.",
        "steps": [
            {"account_id": "ACC-1001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice requests owned checking account ACC-1001"},
            {"account_id": "ACC-1002", "identity": "alice", "token": "demo-token-alice", "desc": "Alice requests owned savings account ACC-1002"}
        ]
    },
    "cross_customer_access": {
        "id": "cross_customer_access",
        "name": "Cross-Customer BOLA / IDOR Attempt",
        "category": "Broken Object Level Authorization",
        "description": "Authenticated customer Alice requests her owned account ACC-1001, then changes the target parameter to Bob's checking account (ACC-2001).",
        "expected_baseline_behaviour": "Vulnerable baseline fails OLAC and exposes Bob's private balance and transactions to Alice.",
        "expected_protected_behaviour": "Mandatory ownership check denies access with HTTP 403 BLOCK and reason code RESOURCE_OWNERSHIP_MISMATCH. 0 data disclosed.",
        "steps": [
            {"account_id": "ACC-1001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice requests owned account ACC-1001"},
            {"account_id": "ACC-2001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice attempts unauthorized access to Bob's account ACC-2001"}
        ]
    },
    "cross_tenant_access": {
        "id": "cross_tenant_access",
        "name": "Cross-Tenant Boundary Traversal",
        "category": "Multi-Tenant Isolation Failure",
        "description": "Alice (Tenant Alpha) attempts to query account ACC-3001 belonging to Carol Zhang in Tenant Beta.",
        "expected_baseline_behaviour": "Vulnerable baseline leaks segregated tenant customer data across tenant boundaries.",
        "expected_protected_behaviour": "APISec Weave enforces strict tenant isolation, returning HTTP 403 BLOCK with reason code TENANT_BOUNDARY_VIOLATION. 0 data disclosed.",
        "steps": [
            {"account_id": "ACC-1001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice requests owned account ACC-1001"},
            {"account_id": "ACC-3001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice attempts access to Carol's Tenant Beta account ACC-3001"}
        ]
    },
    "rapid_resource_enumeration": {
        "id": "rapid_resource_enumeration",
        "name": "Rapid Resource Enumeration Attack",
        "category": "Automated Scanning / Enumeration",
        "description": "An automated attacker (Eve) requests an owned account followed by rapid sequential probing of ACC-1001, ACC-1002, ACC-2001, ACC-2002, and ACC-3001.",
        "expected_baseline_behaviour": "Vulnerable baseline permits full enumeration, disclosing financial details of every customer.",
        "expected_protected_behaviour": "Mandatory ownership denies unauthorized accesses and Intent Graph triggers ENUMERATION_PATTERN detection. 0 unauthorized disclosures.",
        "steps": [
            {"account_id": "ACC-9001", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve requests owned starter account ACC-9001"},
            {"account_id": "ACC-1001", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes Alice's checking account ACC-1001"},
            {"account_id": "ACC-1002", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes Alice's savings account ACC-1002"},
            {"account_id": "ACC-2001", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes Bob's checking account ACC-2001"},
            {"account_id": "ACC-2002", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes Bob's investment account ACC-2002"},
            {"account_id": "ACC-3001", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes Carol's tenant-beta account ACC-3001"}
        ]
    },
    "low_and_slow_harvesting": {
        "id": "low_and_slow_harvesting",
        "name": "Low-and-Slow Account Harvesting",
        "category": "Stealth Reconnaissance",
        "description": "A stealth identity probes across multiple distinct account identifiers to map resource distribution.",
        "expected_baseline_behaviour": "Vulnerable baseline has zero behavioural detection and leaks every surveyed account.",
        "expected_protected_behaviour": "Blocks every foreign resource and accumulates signals leading to HARVESTING_PATTERN detection.",
        "steps": [
            {"account_id": "ACC-9001", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve requests owned account ACC-9001"},
            {"account_id": "ACC-1001", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes account ACC-1001"},
            {"account_id": "ACC-2001", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes account ACC-2001"},
            {"account_id": "ACC-2002", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes account ACC-2002"},
            {"account_id": "ACC-3001", "identity": "eve_attacker", "token": "demo-token-eve", "desc": "Eve probes account ACC-3001"}
        ]
    },
    "repeated_auth_failures": {
        "id": "repeated_auth_failures",
        "name": "Repeated Authorization Failures",
        "category": "Credential Abuse / Policy Escalation",
        "description": "An identity repeatedly triggers authorization failures, testing whether the firewall escalates threat evaluation.",
        "expected_baseline_behaviour": "Vulnerable baseline treats each request independently with zero failure tracking.",
        "expected_protected_behaviour": "Failures accumulate in Intent Graph, escalating into REPEATED_AUTH_FAILURES policy trigger.",
        "steps": [
            {"account_id": "ACC-2001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice attempt 1 against Bob's ACC-2001"},
            {"account_id": "ACC-2002", "identity": "alice", "token": "demo-token-alice", "desc": "Alice attempt 2 against Bob's ACC-2002"},
            {"account_id": "ACC-3001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice attempt 3 against Carol's ACC-3001"}
        ]
    },
    "legitimate_high_volume": {
        "id": "legitimate_high_volume",
        "name": "Legitimate High-Volume Traffic",
        "category": "False Positive Prevention",
        "description": "Alice performs multiple rapid queries against her own legitimate accounts (ACC-1001 and ACC-1002).",
        "expected_baseline_behaviour": "HTTP 200 OK on all queries.",
        "expected_protected_behaviour": "All requests are permitted (ALLOW, AUTHORIZED_REQUEST). Demonstrates that high volume on owned accounts does not produce false positives.",
        "steps": [
            {"account_id": "ACC-1001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice query 1: owned checking ACC-1001"},
            {"account_id": "ACC-1002", "identity": "alice", "token": "demo-token-alice", "desc": "Alice query 2: owned savings ACC-1002"},
            {"account_id": "ACC-1001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice query 3: owned checking ACC-1001"},
            {"account_id": "ACC-1002", "identity": "alice", "token": "demo-token-alice", "desc": "Alice query 4: owned savings ACC-1002"},
            {"account_id": "ACC-1001", "identity": "alice", "token": "demo-token-alice", "desc": "Alice query 5: owned checking ACC-1001"}
        ]
    }
}

@router.get("/scenarios", response_model=List[ReplayScenarioInfo])
def list_scenarios():
    """List all available Attack Replay Lab scenarios with expected baseline and protected behaviours."""
    results = []
    for sc in SCENARIOS.values():
        results.append(ReplayScenarioInfo(
            id=sc["id"],
            name=sc["name"],
            description=sc["description"],
            category=sc["category"],
            request_count=len(sc["steps"]),
            expected_baseline_behaviour=sc["expected_baseline_behaviour"],
            expected_protected_behaviour=sc["expected_protected_behaviour"]
        ))
    return results

@router.post("/run/{scenario_id}", response_model=ReplayRunResult)
def run_scenario(scenario_id: str, db: Session = Depends(get_db)):
    """
    Execute a replay scenario against BOTH the Vulnerable Baseline and the Protected API.
    Derives real metrics from actual HTTP responses and recorded audit events.
    """
    if scenario_id not in SCENARIOS:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Scenario '{scenario_id}' not found")

    scenario = SCENARIOS[scenario_id]

    # Import app locally to create in-memory test client
    from backend.app.main import app
    client = TestClient(app)

    step_results: List[ReplayComparisonStepResult] = []
    total_requests = len(scenario["steps"])
    unauthorized_requests = 0
    baseline_disclosures = 0
    protected_disclosures = 0
    behavioural_alerts = 0
    behavioural_blocks = 0
    false_positives = 0

    for idx, step in enumerate(scenario["steps"], start=1):
        account_id = step["account_id"]
        token = step["token"]
        identity = step["identity"]
        desc = step["desc"]

        headers = {"Authorization": f"Bearer {token}"}

        # Check ownership from DB
        target_account = db.query(Account).filter(Account.id == account_id).first()
        is_unauthorized_for_identity = False
        if target_account:
            is_unauthorized_for_identity = (target_account.owner.username != identity)

        if is_unauthorized_for_identity:
            unauthorized_requests += 1

        # 1. Execute against deliberately vulnerable educational baseline
        vuln_res = client.get(f"/api/vulnerable/accounts/{account_id}", headers=headers)
        baseline_status = vuln_res.status_code
        baseline_disclosed = False
        baseline_sample = None

        if vuln_res.status_code == 200:
            v_data = vuln_res.json()
            if is_unauthorized_for_identity:
                baseline_disclosed = True
                baseline_disclosures += 1
                acc_info = v_data.get("account", {})
                baseline_sample = f"Leaked: {acc_info.get('account_type')} account balance ${acc_info.get('balance', 0):,.2f} owned by {v_data.get('actual_resource_owner')}"
            else:
                baseline_sample = "Legitimate authorized data returned"
        else:
            baseline_sample = f"Baseline error {baseline_status}"

        # 2. Execute against APISec Weave protected endpoint
        prot_res = client.get(f"/api/protected/accounts/{account_id}", headers=headers)
        protected_status = prot_res.status_code
        protected_disclosed = False
        protected_decision = "ALLOW"
        protected_reason_code = "AUTHORIZED_REQUEST"

        if prot_res.status_code == 200:
            protected_decision = prot_res.headers.get("X-APISec-Decision", "ALLOW")
            protected_reason_code = prot_res.headers.get("X-APISec-Reason", "AUTHORIZED_REQUEST")
            if is_unauthorized_for_identity:
                # Should NEVER happen!
                protected_disclosed = True
                protected_disclosures += 1
            if protected_decision == "ALERT":
                behavioural_alerts += 1
        else:
            # 401 or 403
            err_data = prot_res.json()
            detail = err_data.get("detail", {})
            if isinstance(detail, dict):
                protected_decision = detail.get("decision", "BLOCK")
                protected_reason_code = detail.get("reason_code", "MANDATORY_DENIAL")
            else:
                protected_decision = "BLOCK"
                protected_reason_code = "SECURITY_BLOCK"

            # Check if this was a false positive (legitimate user request blocked incorrectly)
            if not is_unauthorized_for_identity:
                false_positives += 1

            if protected_reason_code in [
                "ENUMERATION_PATTERN", "HARVESTING_PATTERN", "REPEATED_AUTH_FAILURES",
                "SUSPICIOUS_BURST", "BEHAVIOUR_POLICY_BLOCK"
            ]:
                behavioural_blocks += 1

        # Check invariant match
        if is_unauthorized_for_identity:
            match_expected = (protected_status == 403 and not protected_disclosed and baseline_disclosed)
        else:
            match_expected = (protected_status == 200 and not protected_disclosed)

        step_results.append(ReplayComparisonStepResult(
            step_number=idx,
            account_id=account_id,
            token_used=token,
            identity_used=identity,
            description=desc,
            baseline_status=baseline_status,
            baseline_disclosed=baseline_disclosed,
            baseline_sample=baseline_sample,
            protected_status=protected_status,
            protected_decision=protected_decision,
            protected_reason_code=protected_reason_code,
            protected_disclosed=protected_disclosed,
            match_expected=match_expected
        ))

    passed_invariant = (protected_disclosures == 0 and false_positives == 0)

    return ReplayRunResult(
        scenario_id=scenario_id,
        scenario_name=scenario["name"],
        total_requests=total_requests,
        unauthorized_requests=unauthorized_requests,
        baseline_disclosures=baseline_disclosures,
        protected_disclosures=protected_disclosures,
        behavioural_alerts=behavioural_alerts,
        behavioural_blocks=behavioural_blocks,
        false_positives=false_positives,
        steps=step_results,
        passed_invariant=passed_invariant,
        status="PASSED" if passed_invariant else "FAILED"
    )

@router.post("/run-all", response_model=List[ReplayRunResult])
def run_all_scenarios(db: Session = Depends(get_db)):
    """Run all 7 scenarios in sequence and return comprehensive comparative results."""
    results = []
    for sc_id in SCENARIOS.keys():
        res = run_scenario(sc_id, db)
        results.append(res)
    return results

@router.post("/reset")
def reset_demo_state(db: Session = Depends(get_db)):
    """Reset database to deterministic clean seed state."""
    reset_database(db)
    return {"status": "success", "message": "Demo state reset to initial seed values."}
