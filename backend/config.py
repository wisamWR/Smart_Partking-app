import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    DATABASE_URL: str = Field(default="sqlite:///./parking.db", description="Database URL (PostgreSQL or SQLite fallback)")
    JWT_SECRET: str = Field(default="super-secret-key-for-jwt-tokens-smart-parking", description="JWT secret key for admin authentication")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 1 day
    API_KEY: str = Field(default="jetson_nano_api_key_secret_2026", description="API Key for Jetson Nano ingestion authorization")
    CORS_ORIGINS: str = Field(default="http://localhost:3000,http://127.0.0.1:3000", description="Comma-separated list of allowed CORS origins")

    # Resolve .env next to this file (backend/.env) so it loads regardless of
    # the process working directory (uvicorn is typically launched from repo root).
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(__file__), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

settings = Settings()
