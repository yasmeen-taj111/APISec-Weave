from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict

class TransactionOut(BaseModel):
    id: str
    account_id: str
    description: str
    amount: float
    transaction_type: str
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)

class AccountOut(BaseModel):
    id: str
    owner_id: str
    tenant_id: str
    account_type: str
    account_number: str
    balance: float
    currency: str
    status: str
    created_at: datetime
    transactions: List[TransactionOut] = []

    model_config = ConfigDict(from_attributes=True)

class AccountSummaryOut(BaseModel):
    id: str
    account_type: str
    account_number: str
    balance: float
    currency: str
    status: str

    model_config = ConfigDict(from_attributes=True)
