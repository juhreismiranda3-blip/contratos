"""Configuração central, lida de variáveis de ambiente (.env)."""
import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./provida_dev.db")
    JWT_SECRET: str = os.getenv("JWT_SECRET", "dev-secret-change-me")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))

    RESEND_API_KEY: str = os.getenv("RESEND_API_KEY", "")
    EMAIL_FROM: str = os.getenv("EMAIL_FROM", "Provida Contratos <sistema@provida.com.br>")

    ALERT_SYNC_INTERVAL_MINUTES: int = int(os.getenv("ALERT_SYNC_INTERVAL_MINUTES", "15"))
    APP_BASE_URL: str = os.getenv("APP_BASE_URL", "http://localhost:5173")


settings = Settings()
