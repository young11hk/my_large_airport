from datetime import date

from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import ArticleModel, CategoryModel, SiteConfigModel, TagModel
from app.serializers import serialize_article_detail, serialize_category, serialize_site_config, serialize_tag
from app.schemas import ArticleDetail, ArticleUpsertRequest, Category, CategoryCreateRequest, SiteConfig, SiteConfigUpdateRequest, Tag


router = APIRouter(tags=["admin"])
UPLOAD_ROOT = Path("uploads")


@router.get("/admin/articles", response_model=list[ArticleDetail])
def admin_list_articles(db: Session = Depends(get_db)) -> list[ArticleDetail]:
    articles = db.scalars(
        select(ArticleModel)
        .options(selectinload(ArticleModel.category), selectinload(ArticleModel.tags))
        .order_by(ArticleModel.is_top.desc(), ArticleModel.published_at.desc())
    ).all()
    return [serialize_article_detail(article) for article in articles]


@router.get("/admin/articles/{article_id}", response_model=ArticleDetail)
def admin_get_article(article_id: int, db: Session = Depends(get_db)) -> ArticleDetail:
    article = db.scalar(
        select(ArticleModel)
        .options(selectinload(ArticleModel.category), selectinload(ArticleModel.tags))
        .where(ArticleModel.id == article_id)
    )
    if article is None:
        raise HTTPException(status_code=404, detail="Article not found")
    return serialize_article_detail(article)


@router.post("/admin/articles", response_model=ArticleDetail)
def admin_create_article(payload: ArticleUpsertRequest, db: Session = Depends(get_db)) -> ArticleDetail:
    article = ArticleModel()
    _apply_article_payload(article, payload, db)
    db.add(article)
    db.commit()
    db.refresh(article)
    article = db.scalar(
        select(ArticleModel)
        .options(selectinload(ArticleModel.category), selectinload(ArticleModel.tags))
        .where(ArticleModel.id == article.id)
    )
    return serialize_article_detail(article)


@router.put("/admin/articles/{article_id}", response_model=ArticleDetail)
def admin_update_article(article_id: int, payload: ArticleUpsertRequest, db: Session = Depends(get_db)) -> ArticleDetail:
    article = db.scalar(select(ArticleModel).where(ArticleModel.id == article_id))
    if article is None:
        raise HTTPException(status_code=404, detail="Article not found")

    _apply_article_payload(article, payload, db)
    db.commit()
    article = db.scalar(
        select(ArticleModel)
        .options(selectinload(ArticleModel.category), selectinload(ArticleModel.tags))
        .where(ArticleModel.id == article_id)
    )
    return serialize_article_detail(article)


@router.delete("/admin/articles/{article_id}")
def admin_delete_article(article_id: int, db: Session = Depends(get_db)) -> dict[str, str]:
    article = db.scalar(select(ArticleModel).where(ArticleModel.id == article_id))
    if article is None:
        raise HTTPException(status_code=404, detail="Article not found")

    db.delete(article)
    db.commit()
    return {"status": "ok"}


@router.get("/admin/categories", response_model=list[Category])
def admin_list_categories(db: Session = Depends(get_db)) -> list[Category]:
    categories = db.scalars(select(CategoryModel).order_by(CategoryModel.id.asc())).all()
    return [serialize_category(category) for category in categories]


@router.post("/admin/categories", response_model=Category)
def admin_create_category(payload: CategoryCreateRequest, db: Session = Depends(get_db)) -> Category:
    existing = db.scalar(
        select(CategoryModel).where(
            func.lower(CategoryModel.name) == payload.name.lower()  # type: ignore[arg-type]
        )
    )
    if existing is not None:
        raise HTTPException(status_code=400, detail="Category name already exists")

    existing_slug = db.scalar(select(CategoryModel).where(CategoryModel.slug == payload.slug))
    if existing_slug is not None:
        raise HTTPException(status_code=400, detail="Category slug already exists")

    category = CategoryModel(name=payload.name.strip(), slug=payload.slug.strip())
    db.add(category)
    db.commit()
    db.refresh(category)
    return serialize_category(category)


@router.get("/admin/tags", response_model=list[Tag])
def admin_list_tags(db: Session = Depends(get_db)) -> list[Tag]:
    tags = db.scalars(select(TagModel).order_by(TagModel.name.asc())).all()
    return [serialize_tag(tag) for tag in tags]


@router.get("/admin/settings/site", response_model=SiteConfig)
def admin_get_site_settings(db: Session = Depends(get_db)) -> SiteConfig:
    config = db.scalar(select(SiteConfigModel).where(SiteConfigModel.id == 1))
    if config is None:
        raise HTTPException(status_code=404, detail="Site config not found")
    return serialize_site_config(config)


@router.put("/admin/settings/site", response_model=SiteConfig)
def admin_update_site_settings(payload: SiteConfigUpdateRequest, db: Session = Depends(get_db)) -> SiteConfig:
    config = db.scalar(select(SiteConfigModel).where(SiteConfigModel.id == 1))
    if config is None:
        raise HTTPException(status_code=404, detail="Site config not found")

    config.title = payload.title.strip()
    config.subtitle = payload.subtitle.strip()
    config.description = payload.description.strip()
    config.keywords = payload.keywords.strip()
    config.about_title = payload.aboutTitle.strip()
    config.about_content = payload.aboutContent.strip()
    config.author_name = payload.authorName.strip()
    config.author_bio = payload.authorBio.strip()
    config.author_avatar = payload.authorAvatar.strip()
    config.hero_image = payload.heroImage.strip()
    config.hero_kicker = payload.heroKicker.strip()
    config.hero_title = payload.heroTitle.strip()
    config.hero_description = payload.heroDescription.strip()
    config.sidebar_about = payload.sidebarAbout.strip()
    config.font_preset = payload.fontPreset.strip()
    db.commit()
    db.refresh(config)
    return serialize_site_config(config)


@router.post("/admin/uploads/image")
async def admin_upload_image(
    request: Request,
    file: UploadFile = File(...),
    kind: str = "article",
) -> dict[str, str]:
    content_type = file.content_type or ""
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads are supported")

    extension = Path(file.filename or "upload").suffix.lower() or ".png"
    if extension not in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"}:
        extension = ".png"

    safe_kind = kind if kind in {"avatar", "article"} else "article"
    target_dir = UPLOAD_ROOT / safe_kind
    target_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid4().hex}{extension}"
    target_path = target_dir / filename
    target_path.write_bytes(await file.read())

    base_url = str(request.base_url).rstrip("/")
    return {"url": f"{base_url}/uploads/{safe_kind}/{filename}"}


def _apply_article_payload(article: ArticleModel, payload: ArticleUpsertRequest, db: Session) -> None:
    article.title = payload.title
    article.slug = payload.slug
    article.summary = payload.summary
    article.content = payload.content
    article.cover_image = payload.coverImage
    article.published_at = date.fromisoformat(payload.publishedAt)
    article.is_top = payload.isTop
    article.category_id = payload.categoryId
    article.tags = []

    if payload.tagIds:
        tags = db.scalars(select(TagModel).where(TagModel.id.in_(payload.tagIds))).all()
        article.tags = list(tags)
