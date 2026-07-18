from app.models import ArticleModel, CategoryModel, SiteConfigModel, TagModel
from app.schemas import ArticleDetail, ArticleSummary, Category, SiteConfig, Tag


def serialize_category(category: CategoryModel) -> Category:
    return Category(id=category.id, name=category.name, slug=category.slug)


def serialize_tag(tag: TagModel) -> Tag:
    return Tag(id=tag.id, name=tag.name, slug=tag.slug)


def serialize_article_summary(article: ArticleModel) -> ArticleSummary:
    return ArticleSummary(
        id=article.id,
        title=article.title,
        slug=article.slug,
        summary=article.summary,
        publishedAt=article.published_at.isoformat(),
        isTop=article.is_top,
        coverImage=article.cover_image,
        category=serialize_category(article.category) if article.category else None,
        tags=[serialize_tag(tag) for tag in article.tags],
    )


def serialize_article_detail(article: ArticleModel) -> ArticleDetail:
    summary = serialize_article_summary(article)
    return ArticleDetail(**summary.model_dump(), content=article.content)


def serialize_site_config(config: SiteConfigModel) -> SiteConfig:
    return SiteConfig(
        title=config.title,
        subtitle=config.subtitle,
        description=config.description,
        keywords=config.keywords,
        aboutTitle=config.about_title,
        aboutContent=config.about_content,
        authorName=config.author_name,
        authorBio=config.author_bio,
        authorAvatar=config.author_avatar,
        heroImage=config.hero_image,
        heroKicker=config.hero_kicker,
        heroTitle=config.hero_title,
        heroDescription=config.hero_description,
        sidebarAbout=config.sidebar_about,
        fontPreset=config.font_preset,
    )
