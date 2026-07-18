from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import SiteConfigModel
from app.serializers import serialize_site_config
from app.schemas import SiteConfig


router = APIRouter(tags=["settings"])


@router.get("/settings/site", response_model=SiteConfig)
def get_site_settings(db: Session = Depends(get_db)) -> SiteConfig:
    config = db.scalar(select(SiteConfigModel).where(SiteConfigModel.id == 1))
    if config is None:
        raise HTTPException(status_code=404, detail="Site config not found")
    return serialize_site_config(config)
