"""Configuração central, lida de variáveis de ambiente (.env)."""
import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./provida_dev.db")
    JWT_SECRET: str = os.getenv("JWT_SECRET", "dev-secret-change-me")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))

    # E-mail. EMAIL_PROVIDER: "auto" (padrão) usa SMTP se houver SMTP_HOST,
    # senão Resend se houver RESEND_API_KEY, senão modo dev (só loga). Também
    # pode forçar "smtp" ou "resend".
    EMAIL_PROVIDER: str = os.getenv("EMAIL_PROVIDER", "auto").lower()
    EMAIL_FROM: str = os.getenv("EMAIL_FROM", "Provida Contratos <sistema@provida.com.br>")

    # Opção simples: enviar por um e-mail comum via SMTP (Gmail, Outlook, e-mail
    # institucional...). Ex. Gmail: SMTP_HOST=smtp.gmail.com, SMTP_PORT=587,
    # SMTP_USER=voce@gmail.com, SMTP_PASSWORD=<senha de app>.
    SMTP_HOST: str = os.getenv("SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "true").lower() == "true"

    # Opção hospedada: Resend (https://resend.com/api-keys).
    RESEND_API_KEY: str = os.getenv("RESEND_API_KEY", "")

    ALERT_SYNC_INTERVAL_MINUTES: int = int(os.getenv("ALERT_SYNC_INTERVAL_MINUTES", "15"))
    APP_BASE_URL: str = os.getenv("APP_BASE_URL", "http://localhost:5173")


settings = Settings()
