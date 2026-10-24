from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from backend.app.database import engine, Base
from backend.app.models.user import User
from backend.app.models.account import Account, Transaction
from backend.app.models.policy import PolicyConfig
from backend.app.models.audit import AuditEvent
from backend.app.core.auth import hash_password

def seed_database(db: Session):
    """Seed initial synthetic users, accounts, transactions, and policy configuration."""
    Base.metadata.create_all(bind=engine)

    # 1. Ensure PolicyConfig exists
    policy = db.query(PolicyConfig).filter(PolicyConfig.id == 1).first()
    if not policy:
        policy = PolicyConfig(
            id=1,
            mode="enforcement",
            enumeration_threshold=4,
            enumeration_window_seconds=60,
            harvesting_threshold=6,
            harvesting_window_seconds=300,
            repeated_failures_threshold=3,
            repeated_failures_window_seconds=60,
            burst_threshold=10,
            burst_window_seconds=10
        )
        db.add(policy)
        db.commit()

    # 2. Users
    users_data = [
        {
            "id": "usr_alice",
            "username": "alice",
            "password": "PasswordAlice123!",
            "full_name": "Alice Vance",
            "role": "customer",
            "tenant_id": "tenant-alpha",
            "demo_token": "demo-token-alice"
        },
        {
            "id": "usr_bob",
            "username": "bob",
            "password": "PasswordBob123!",
            "full_name": "Bob Diaz",
            "role": "customer",
            "tenant_id": "tenant-alpha",
            "demo_token": "demo-token-bob"
        },
        {
            "id": "usr_carol",
            "username": "carol",
            "password": "PasswordCarol123!",
            "full_name": "Carol Zhang",
            "role": "customer",
            "tenant_id": "tenant-beta", # Segregated tenant!
            "demo_token": "demo-token-carol"
        },
        {
            "id": "usr_admin",
            "username": "dave_admin",
            "password": "PasswordAdmin123!",
            "full_name": "Dave Admin",
            "role": "security_admin",
            "tenant_id": "tenant-alpha",
            "demo_token": "demo-token-admin"
        },
        {
            "id": "usr_eve",
            "username": "eve_attacker",
            "password": "PasswordEve123!",
            "full_name": "Eve Malory",
            "role": "customer",
            "tenant_id": "tenant-alpha",
            "demo_token": "demo-token-eve"
        }
    ]

    for u_data in users_data:
        existing = db.query(User).filter(User.username == u_data["username"]).first()
        if not existing:
            user = User(
                id=u_data["id"],
                username=u_data["username"],
                password_hash=hash_password(u_data["password"]),
                full_name=u_data["full_name"],
                role=u_data["role"],
                tenant_id=u_data["tenant_id"],
                demo_token=u_data["demo_token"],
                is_active=True
            )
            db.add(user)
    db.commit()

    # 3. Accounts
    accounts_data = [
        # Alice (tenant-alpha)
        {
            "id": "ACC-1001",
            "owner_id": "usr_alice",
            "tenant_id": "tenant-alpha",
            "account_type": "checking",
            "account_number": "****4821",
            "balance": 14250.00,
            "currency": "USD"
        },
        {
            "id": "ACC-1002",
            "owner_id": "usr_alice",
            "tenant_id": "tenant-alpha",
            "account_type": "savings",
            "account_number": "****9104",
            "balance": 45100.00,
            "currency": "USD"
        },
        # Bob (tenant-alpha)
        {
            "id": "ACC-2001",
            "owner_id": "usr_bob",
            "tenant_id": "tenant-alpha",
            "account_type": "checking",
            "account_number": "****3302",
            "balance": 8920.00,
            "currency": "USD"
        },
        {
            "id": "ACC-2002",
            "owner_id": "usr_bob",
            "tenant_id": "tenant-alpha",
            "account_type": "investment",
            "account_number": "****7721",
            "balance": 62000.00,
            "currency": "USD"
        },
        # Carol (tenant-beta)
        {
            "id": "ACC-3001",
            "owner_id": "usr_carol",
            "tenant_id": "tenant-beta",
            "account_type": "checking",
            "account_number": "****1199",
            "balance": 21400.00,
            "currency": "USD"
        },
        # Eve (tenant-alpha)
        {
            "id": "ACC-9001",
            "owner_id": "usr_eve",
            "tenant_id": "tenant-alpha",
            "account_type": "checking",
            "account_number": "****9901",
            "balance": 100.00,
            "currency": "USD"
        }
    ]

    for acc_data in accounts_data:
        existing = db.query(Account).filter(Account.id == acc_data["id"]).first()
        if not existing:
            acc = Account(
                id=acc_data["id"],
                owner_id=acc_data["owner_id"],
                tenant_id=acc_data["tenant_id"],
                account_type=acc_data["account_type"],
                account_number=acc_data["account_number"],
                balance=acc_data["balance"],
                currency=acc_data["currency"],
                status="active"
            )
            db.add(acc)
    db.commit()

    # 4. Transactions
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    txns = [
        # Alice 1001
        {"id": "TXN-1001-1", "account_id": "ACC-1001", "description": "Payroll Direct Deposit", "amount": 4200.00, "transaction_type": "credit", "offset_hours": 12},
        {"id": "TXN-1001-2", "account_id": "ACC-1001", "description": "CyberShield Coffee Bar", "amount": 6.50, "transaction_type": "debit", "offset_hours": 8},
        {"id": "TXN-1001-3", "account_id": "ACC-1001", "description": "Monthly Cloud Hosting", "amount": 149.99, "transaction_type": "debit", "offset_hours": 3},
        # Bob 2001
        {"id": "TXN-2001-1", "account_id": "ACC-2001", "description": "Consulting Fee Deposit", "amount": 5500.00, "transaction_type": "credit", "offset_hours": 24},
        {"id": "TXN-2001-2", "account_id": "ACC-2001", "description": "Hardware Supplier Invoice", "amount": 1240.00, "transaction_type": "debit", "offset_hours": 18},
        # Carol 3001
        {"id": "TXN-3001-1", "account_id": "ACC-3001", "description": "Tenant Beta Intra-fund Transfer", "amount": 10000.00, "transaction_type": "credit", "offset_hours": 6}
    ]

    for t in txns:
        existing = db.query(Transaction).filter(Transaction.id == t["id"]).first()
        if not existing:
            txn = Transaction(
                id=t["id"],
                account_id=t["account_id"],
                description=t["description"],
                amount=t["amount"],
                transaction_type=t["transaction_type"],
                timestamp=now - timedelta(hours=t["offset_hours"])
            )
            db.add(txn)
    db.commit()

def reset_database(db: Session):
    """Clean all audit events and restore seed state."""
    db.query(AuditEvent).delete()
    db.query(Transaction).delete()
    db.query(Account).delete()
    db.query(User).delete()
    db.query(PolicyConfig).delete()
    db.commit()
    seed_database(db)
