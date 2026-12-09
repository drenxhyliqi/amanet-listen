from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Values come from .env, same names in upper case.
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    session_secret: str

    cookie_secure: bool = True

    openai_api_key: str = ""
    openai_classify_model: str = "gpt-5.4-nano"
    openai_draft_model: str = "gpt-5.4-mini"
    classify_max_per_search: int = 100  # cost cap, the rest never reach the AI
    ai_workers: int = 5  # OpenAI calls at the same time
    search_window_days: int = 14  # Bluesky only, X can't go back more than 7 days

    x_bearer_token: str = ""
    x_max_posts_per_search: int = 25

    bluesky_handle: str = ""
    bluesky_app_password: str = ""

    @property
    def sqlalchemy_database_url(self) -> str:
        url = self.database_url
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql://", 1)
        if url.startswith("postgresql://"):
            url = url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url


settings = Settings()
