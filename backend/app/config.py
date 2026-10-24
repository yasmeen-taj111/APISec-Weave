import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "APISec Weave"
    SUBTITLE: str = "Context-Aware API Access Firewall"
    TAGLINE: str = "Connect the access. Catch the abuse."
    VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./apisec_weave.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret-key-apisec-weave-cyber-shield-2026")
    DEFAULT_POLICY_MODE: str = os.getenv("DEFAULT_POLICY_MODE", "enforcement")
    
    model_config = SettingsConfigDict(case_sensitive=True)

settings = Settings()
