from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7
    google_api_key: str = ""
    google_model: str = "gemini-3.1-flash-lite-preview"
    cors_origins: str = "http://localhost:5173"


settings = Settings()
