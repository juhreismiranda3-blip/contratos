from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import UserOut, UserCreate, UserUpdate, PasswordReset
from app.security import get_current_user, hash_password, is_manager_profile
from app.email_service import send_welcome_access, send_password_reset
from app.config import settings

router = APIRouter(prefix="/users", tags=["users"])


def _require_quality_or_admin(user: User):
    if is_manager_profile(user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Apenas Gestão da Qualidade/Administrador.")


@router.get("/directory")
def directory(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """Lista mínima de pessoas (qualquer usuário autenticado) — usada nos
    seletores do front: escolher a outra área ao solicitar contrato, escolher
    os envolvidos a comunicar ao responder um alerta. Não expõe dados sensíveis."""
    users = db.query(User).order_by(User.full_name).all()
    return [
        {"id": u.id, "full_name": u.full_name, "email": u.email,
         "setor_principal": u.setor_principal, "access_profile": u.access_profile, "status": u.status}
        for u in users
    ]


@router.get("", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    _require_quality_or_admin(current)
    return db.query(User).order_by(User.full_name).all()


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    _require_quality_or_admin(current)
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Já existe um usuário com este e-mail.")

    user = User(
        full_name=payload.full_name, email=payload.email.lower(), password_hash=hash_password(payload.password),
        area=payload.area, role_title=payload.role_title, access_profile=payload.access_profile,
        setor_principal=payload.setor_principal, science_sectors=payload.science_sectors,
        receives_ack=payload.receives_ack, status="Ativo",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    try:
        send_welcome_access(to=user.email, first_name=user.full_name.split(" ")[0],
                             login_url=f"{settings.APP_BASE_URL}/login", temp_password=payload.password)
    except Exception:
        pass  # a criação do usuário não deve falhar por causa do e-mail

    return user


@router.patch("/{user_id}", response_model=UserOut)
def update_user(user_id: str, payload: UserUpdate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    _require_quality_or_admin(current)
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@router.post("/{user_id}/reset-password", status_code=status.HTTP_204_NO_CONTENT)
def reset_password(user_id: str, payload: PasswordReset, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    _require_quality_or_admin(current)
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado.")
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    try:
        send_password_reset(to=user.email, first_name=user.full_name.split(" ")[0],
                             new_password=payload.new_password, login_url=f"{settings.APP_BASE_URL}/login")
    except Exception:
        pass  # senha já foi redefinida; falha no e-mail não deve quebrar a resposta da API
