from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import ArticleModel, CategoryModel, TagModel
from app.serializers import serialize_article_detail, serialize_article_summary, serialize_category, serialize_tag
from app.schemas import ArticleDetail, ArticleSummary, Category, Tag


router = APIRouter(tags=["articles"])


@router.get("/articles", response_model=list[ArticleSummary])
def list_articles(
    category: str | None = None,
    tag: str | None = None,
    db: Session = Depends(get_db),
) -> list[ArticleSummary]:
    query = select(ArticleModel).options(selectinload(ArticleModel.category), selectinload(ArticleModel.tags))
    if category:
        query = query.join(ArticleModel.category).where(CategoryModel.slug == category)
    if tag:
        query = query.join(ArticleModel.tags).where(TagModel.slug == tag)

    articles = db.scalars(query.order_by(ArticleModel.is_top.desc(), ArticleModel.published_at.desc())).all()
    return [serialize_article_summary(article) for article in articles]


@router.get("/categories", response_model=list[Category])
def list_categories(db: Session = Depends(get_db)) -> list[Category]:
    categories = db.scalars(select(CategoryModel).order_by(CategoryModel.id.asc())).all()
    return [serialize_category(category) for category in categories]


@router.get("/tags", response_model=list[Tag])
def list_tags(db: Session = Depends(get_db)) -> list[Tag]:
    tags = db.scalars(select(TagModel).order_by(TagModel.name.asc())).all()
    return [serialize_tag(tag) for tag in tags]


@router.get("/tags/{slug}", response_model=Tag)
def get_tag(slug: str, db: Session = Depends(get_db)) -> Tag:
    tag = db.scalar(select(TagModel).where(TagModel.slug == slug))
    if tag is None:
        raise HTTPException(status_code=404, detail="Tag not found")
    return serialize_tag(tag)


@router.get("/articles/{slug}", response_model=ArticleDetail)
def get_article(slug: str, db: Session = Depends(get_db)) -> ArticleDetail:
    article = db.scalar(
        select(ArticleModel)
        .options(selectinload(ArticleModel.category), selectinload(ArticleModel.tags))
        .where(ArticleModel.slug == slug)
    )
    if article:
        return serialize_article_detail(article)
    raise HTTPException(status_code=404, detail="Article not found")
