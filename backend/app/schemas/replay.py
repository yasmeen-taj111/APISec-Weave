from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class ReplayScenarioInfo(BaseModel):
    id: str
    name: str
    description: str
    category: str
    request_count: int
    expected_baseline_behaviour: str
    expected_protected_behaviour: str

class ReplayComparisonStepResult(BaseModel):
    step_number: int
    account_id: str
    token_used: str
    identity_used: str
    description: str
    baseline_status: int
    baseline_disclosed: bool
    baseline_sample: Optional[str] = None
    protected_status: int
    protected_decision: str
    protected_reason_code: str
    protected_disclosed: bool
    match_expected: bool

class ReplayRunResult(BaseModel):
    scenario_id: str
    scenario_name: str
    total_requests: int
    unauthorized_requests: int
    baseline_disclosures: int
    protected_disclosures: int
    behavioural_alerts: int
    behavioural_blocks: int
    false_positives: int
    steps: List[ReplayComparisonStepResult]
    passed_invariant: bool
    status: str
