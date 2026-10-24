export interface User {
  id: string;
  username: string;
  full_name: string;
  role: string;
  tenant_id: string;
  demo_token?: string;
}

export interface Account {
  id: string;
  owner_id: string;
  tenant_id: string;
  account_type: string;
  account_number: string;
  balance: number;
  currency: string;
  status: string;
  created_at: string;
  transactions?: Transaction[];
}

export interface Transaction {
  id: string;
  account_id: string;
  description: string;
  amount: number;
  transaction_type: string;
  timestamp: string;
}

export interface AuditEvent {
  event_id: string;
  timestamp: string;
  identity: string;
  tenant_id?: string;
  role?: string;
  endpoint: string;
  method: string;
  resource_id?: string;
  resource_owner?: string;
  auth_result: string;
  func_auth_result: string;
  obj_auth_result: string;
  behavioural_signals: string;
  final_decision: "ALLOW" | "ALERT" | "BLOCK";
  reason_code: string;
  policy_mode: string;
  client_ip?: string;
  latency_ms: number;
  is_synthetic_replay: boolean;
}

export interface MetricsSummary {
  total_requests: number;
  allowed_count: number;
  alerted_count: number;
  blocked_count: number;
  mandatory_denials: number;
  behavioural_blocks: number;
  unauthorized_disclosures_prevented: number;
  active_policy_mode: string;
  top_reason_codes: Array<{ code: string; count: number }>;
}

export interface PolicyConfig {
  id: number;
  mode: "monitor_only" | "enforcement";
  enumeration_threshold: number;
  enumeration_window_seconds: number;
  harvesting_threshold: number;
  harvesting_window_seconds: number;
  repeated_failures_threshold: number;
  repeated_failures_window_seconds: number;
  burst_threshold: number;
  burst_window_seconds: number;
  updated_at: string;
}

export interface ReplayScenarioInfo {
  id: string;
  name: string;
  description: string;
  category: string;
  request_count: number;
  expected_baseline_behaviour: string;
  expected_protected_behaviour: string;
}

export interface ReplayStepResult {
  step_number: number;
  account_id: string;
  token_used: string;
  identity_used: string;
  description: string;
  baseline_status: number;
  baseline_disclosed: boolean;
  baseline_sample?: string;
  protected_status: number;
  protected_decision: string;
  protected_reason_code: string;
  protected_disclosed: boolean;
  match_expected: boolean;
}

export interface ReplayRunResult {
  scenario_id: string;
  scenario_name: string;
  total_requests: number;
  unauthorized_requests: number;
  baseline_disclosures: number;
  protected_disclosures: number;
  behavioural_alerts: number;
  behavioural_blocks: number;
  false_positives: number;
  steps: ReplayStepResult[];
  passed_invariant: boolean;
  status: "PASSED" | "FAILED";
}

export interface GraphNode {
  id: string;
  label: string;
  type: "identity" | "resource" | "tenant";
  role?: string;
  tenant_id?: string;
  owner?: string;
  resource_id?: string;
  risk_score?: number;
  data?: Record<string, any>;
  stats?: { total: number; blocks: number; alerts: number; allows: number };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: "access" | "ownership" | "membership";
  relation?: string;
  outcome?: string;
  count?: number;
  reason_codes?: string[];
  last_timestamp?: string;
  is_cross_customer?: boolean;
  is_cross_tenant?: boolean;
}

export interface IntentGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  summary: {
    total_nodes: number;
    total_edges: number;
    total_identities: number;
    total_resources: number;
    high_risk_identities: string[];
  };
}
