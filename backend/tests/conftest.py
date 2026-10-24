import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.app.database import Base, get_db
from backend.app.main import app
from backend.app.seed import seed_database, reset_database
from backend.app.models.user import User

TEST_DATABASE_URL = "sqlite:///./test_apisec_weave.db"

engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    seed_database(db)
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)
    if os.path.exists("./test_apisec_weave.db"):
        os.remove("./test_apisec_weave.db")

@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

@pytest.fixture(autouse=True)
def clean_state_per_test(db_session):
    """Ensure clean deterministic state per test so tests never contaminate each other."""
    reset_database(db_session)
    yield
    reset_database(db_session)

@pytest.fixture
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()

@pytest.fixture
def alice_headers():
    return {"Authorization": "Bearer demo-token-alice"}

@pytest.fixture
def bob_headers():
    return {"Authorization": "Bearer demo-token-bob"}

@pytest.fixture
def carol_headers():
    return {"Authorization": "Bearer demo-token-carol"}

@pytest.fixture
def admin_headers():
    return {"Authorization": "Bearer demo-token-admin"}

@pytest.fixture
def eve_headers():
    return {"Authorization": "Bearer demo-token-eve"}
