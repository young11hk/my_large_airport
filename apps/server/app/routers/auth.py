from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AdminUserModel
from app.schemas import LoginRequest, LoginResponse


router = APIRouter(tags=["auth"])


@router.post("/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    user = db.scalar(select(AdminUserModel).where(AdminUserModel.email == payload.email))
    if user is None or user.password != payload.password:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return LoginResponse(access_token=f"dev-token-{user.id}", user_name=user.name)
