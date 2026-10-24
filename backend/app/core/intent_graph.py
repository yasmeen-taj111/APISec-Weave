from typing import Dict, Any, List
from collections import defaultdict
from sqlalchemy.orm import Session
from backend.app.models.audit import AuditEvent
from backend.app.models.user import User
from backend.app.models.account import Account

def generate_intent_graph_data(db: Session, limit: int = 200) -> Dict[str, Any]:
    """
    Constructs the Intent Graph from persisted audit events and domain relationships.
    An interpretable representation of observed identity-to-resource access patterns.
    """
    events = (
        db.query(AuditEvent)
        .order_by(AuditEvent.timestamp.desc())
        .limit(limit)
        .all()
    )

    nodes: Dict[str, Dict[str, Any]] = {}
    edges_map: Dict[str, Dict[str, Any]] = {}

    # 1. Seed base tenant nodes
    tenants = {"tenant-alpha": "Tenant Alpha (Primary)", "tenant-beta": "Tenant Beta (Segregated)"}
    for tid, tname in tenants.items():
        node_id = f"tenant:{tid}"
        nodes[node_id] = {
            "id": node_id,
            "label": tname,
            "type": "tenant",
            "tenant_id": tid,
            "data": {"name": tname}
        }

    # 2. Seed all users
    users = db.query(User).all()
    user_map = {u.username: u for u in users}
    for u in users:
        node_id = f"user:{u.username}"
        nodes[node_id] = {
            "id": node_id,
            "label": f"{u.full_name} ({u.username})",
            "type": "identity",
            "role": u.role,
            "tenant_id": u.tenant_id,
            "risk_score": 0,
            "data": {
                "username": u.username,
                "role": u.role,
                "tenant_id": u.tenant_id
            }
        }
        # Edge user -> tenant
        t_edge_id = f"edge:{u.username}->{u.tenant_id}"
        edges_map[t_edge_id] = {
            "id": t_edge_id,
            "source": node_id,
            "target": f"tenant:{u.tenant_id}",
            "type": "membership",
            "relation": "BELONGS_TO",
            "outcome": "NORMAL"
        }

    # 3. Seed accounts & ownership
    accounts = db.query(Account).all()
    account_map = {a.id: a for a in accounts}
    for a in accounts:
        node_id = f"res:{a.id}"
        owner_name = a.owner.username if a.owner else a.owner_id
        nodes[node_id] = {
            "id": node_id,
            "label": f"{a.id} ({a.account_type.capitalize()})",
            "type": "resource",
            "resource_id": a.id,
            "owner": owner_name,
            "tenant_id": a.tenant_id,
            "data": {
                "account_number": a.account_number,
                "balance": a.balance,
                "owner": owner_name
            }
        }
        # Ownership edge: owner -> account
        own_edge_id = f"edge:owns:{owner_name}->{a.id}"
        edges_map[own_edge_id] = {
            "id": own_edge_id,
            "source": f"user:{owner_name}",
            "target": node_id,
            "type": "ownership",
            "relation": "OWNS",
            "outcome": "NORMAL"
        }

    # 4. Map audit events into access interaction edges
    identity_stats = defaultdict(lambda: {"total": 0, "blocks": 0, "alerts": 0, "allows": 0})

    for event in events:
        if not event.resource_id:
            continue

        u_node_id = f"user:{event.identity}"
        r_node_id = f"res:{event.resource_id}"

        # If resource node wasn't in DB (e.g. unknown probing ID)
        if r_node_id not in nodes:
            nodes[r_node_id] = {
                "id": r_node_id,
                "label": f"Unknown Resource ({event.resource_id})",
                "type": "resource",
                "resource_id": event.resource_id,
                "owner": event.resource_owner or "Unknown",
                "tenant_id": event.tenant_id or "Unknown",
                "data": {"status": "Non-existent / external"}
            }

        if u_node_id not in nodes:
            nodes[u_node_id] = {
                "id": u_node_id,
                "label": f"Identity ({event.identity})",
                "type": "identity",
                "role": event.role or "unknown",
                "tenant_id": event.tenant_id or "unknown",
                "risk_score": 0,
                "data": {"username": event.identity}
            }

        stats = identity_stats[event.identity]
        stats["total"] += 1
        if event.final_decision == "BLOCK":
            stats["blocks"] += 1
        elif event.final_decision == "ALERT":
            stats["alerts"] += 1
        else:
            stats["allows"] += 1

        # Determine edge properties
        edge_key = f"access:{event.identity}->{event.resource_id}"
        is_cross_customer = (
            event.resource_owner is not None and 
            event.resource_owner != event.identity and 
            event.identity != "dave_admin"
        )
        is_cross_tenant = (
            event.tenant_id is not None and 
            r_node_id in nodes and 
            nodes[r_node_id].get("tenant_id") not in (event.tenant_id, "Unknown")
        )

        if edge_key not in edges_map:
            edges_map[edge_key] = {
                "id": edge_key,
                "source": u_node_id,
                "target": r_node_id,
                "type": "access",
                "count": 0,
                "outcome": event.final_decision,
                "reason_codes": set(),
                "last_timestamp": event.timestamp.isoformat(),
                "is_cross_customer": is_cross_customer,
                "is_cross_tenant": is_cross_tenant
            }

        edge = edges_map[edge_key]
        edge["count"] += 1
        edge["reason_codes"].add(event.reason_code)
        # Severity priority for edge display: BLOCK > ALERT > ALLOW
        if event.final_decision == "BLOCK":
            edge["outcome"] = "BLOCK"
        elif event.final_decision == "ALERT" and edge["outcome"] != "BLOCK":
            edge["outcome"] = "ALERT"

    # Compute risk score for each identity
    for username, stats in identity_stats.items():
        u_node_id = f"user:{username}"
        if u_node_id in nodes:
            # Score: blocks*25 + alerts*10
            score = min(100, stats["blocks"] * 25 + stats["alerts"] * 10)
            nodes[u_node_id]["risk_score"] = score
            nodes[u_node_id]["stats"] = stats

    # Format edges
    edges_list = []
    for edge in edges_map.values():
        if "reason_codes" in edge:
            edge["reason_codes"] = list(edge["reason_codes"])
        edges_list.append(edge)

    return {
        "nodes": list(nodes.values()),
        "edges": edges_list,
        "summary": {
            "total_nodes": len(nodes),
            "total_edges": len(edges_list),
            "total_identities": sum(1 for n in nodes.values() if n["type"] == "identity"),
            "total_resources": sum(1 for n in nodes.values() if n["type"] == "resource"),
            "high_risk_identities": [n["label"] for n in nodes.values() if n.get("risk_score", 0) >= 50]
        }
    }
