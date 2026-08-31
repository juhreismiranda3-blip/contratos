import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.config import settings
from app.scheduler import start_scheduler, run_alert_sync, run_revision_reminders
from app.routers import auth, users, contracts, alerts, requests as requests_router, pendencias, export

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)  # em produção, prefira Alembic — isso é conveniente pra dev/primeira subida
    scheduler = start_scheduler()
    yield
    scheduler.shutdown()


app = FastAPI(title="Provida Contratos API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.APP_BASE_URL, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(contracts.router)
app.include_router(alerts.router)
app.include_router(requests_router.router)
app.include_router(pendencias.router)
app.include_router(export.router)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/dev/run-alert-sync")
def dev_run_alert_sync():
    """Atalho útil em desenvolvimento pra disparar a sincronização manualmente, sem esperar o intervalo do scheduler."""
    count = run_alert_sync()
    return {"new_alerts": count}


@app.post("/dev/run-revision-reminders")
def dev_run_revision_reminders():
    """Idem, pro job de lembrete de revisão de contrato."""
    count = run_revision_reminders()
    return {"reminders_sent": count}
