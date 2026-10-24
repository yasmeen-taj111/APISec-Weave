from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.database import Base

def utc_now_naive():
    return datetime.now(timezone.utc).replace(tzinfo=None)

class Account(Base):
    __tablename__ = "accounts"

    id = Column(String, primary_key=True, index=True) # e.g. ACC-1001
    owner_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    tenant_id = Column(String, nullable=False, index=True)
    account_type = Column(String, nullable=False) # "checking", "savings", "investment"
    account_number = Column(String, nullable=False)
    balance = Column(Float, nullable=False, default=0.0)
    currency = Column(String, nullable=False, default="USD")
    status = Column(String, nullable=False, default="active")
    created_at = Column(DateTime, default=utc_now_naive)

    owner = relationship("User", back_populates="accounts")
    transactions = relationship("Transaction", back_populates="account", cascade="all, delete-orphan")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(String, primary_key=True, index=True)
    account_id = Column(String, ForeignKey("accounts.id"), nullable=False, index=True)
    description = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    transaction_type = Column(String, nullable=False) # "credit", "debit"
    timestamp = Column(DateTime, default=utc_now_naive)

    account = relationship("Account", back_populates="transactions")
