from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AdminUserModel, ArticleModel, CategoryModel, SiteConfigModel, TagModel


def seed_database(db: Session) -> None:
    existing_articles = db.scalars(select(ArticleModel)).all()
    if existing_articles:
        config = db.scalar(select(SiteConfigModel).where(SiteConfigModel.id == 1))
        if config is not None:
            if not config.author_name:
                config.author_name = "Jerry Young"
            if not config.author_bio:
                config.author_bio = "写代码，也写文字，记录技术、摄影与文学艺术里的长期兴趣。"
            if not config.author_avatar:
                config.author_avatar = ""
            if not config.hero_kicker:
                config.hero_kicker = "Write clearly, publish calmly"
            if not config.hero_title:
                config.hero_title = config.title or "YoungBlog"
            if not config.hero_description:
                config.hero_description = config.description or "参照 FlecBlog 的分层方式，用 TypeScript 和 Python 重建属于自己的个人博客。"
            if not config.sidebar_about:
                config.sidebar_about = "参照 FlecBlog 的组织思路，首页保留内容总览，侧边栏承担导航和说明，分类页承接更聚焦的列表。"
            if not config.font_preset:
                config.font_preset = "classicSerif"

        pinned = next((article for article in existing_articles if article.is_top), None)
        if pinned is None:
            default_top = next((article for article in existing_articles if article.slug == "building-youngblog-mvp"), None)
            if default_top is not None:
                default_top.is_top = True

        db.commit()
        return

    tech = CategoryModel(name="技术文章", slug="tech")
    photography = CategoryModel(name="摄影", slug="photography")
    arts = CategoryModel(name="文学艺术", slug="arts")

    python_tag = TagModel(name="Python", slug="python")
    typescript_tag = TagModel(name="TypeScript", slug="typescript")
    composition_tag = TagModel(name="Composition", slug="composition")
    citylight_tag = TagModel(name="City Light", slug="city-light")
    essay_tag = TagModel(name="Essay", slug="essay")
    reading_tag = TagModel(name="Reading", slug="reading")

    db.add_all([tech, photography, arts, python_tag, typescript_tag, composition_tag, citylight_tag, essay_tag, reading_tag])
    db.flush()

    db.add(
        SiteConfigModel(
            id=1,
            title="YoungBlog",
            subtitle="Write clearly, publish calmly",
            description="参照 FlecBlog 的分层方式，用 TypeScript 和 Python 重建属于自己的个人博客。",
            keywords="YoungBlog, 博客, 技术文章, 摄影, 文学艺术",
            about_title="关于 YoungBlog",
            about_content=(
                "YoungBlog 是一个围绕个人表达建立的博客系统。"
                "它把技术文章、摄影和文学艺术拆成长期栏目，让阅读入口更清楚，内容边界也更稳定。"
            ),
            author_name="Jerry Young",
            author_bio="写代码，也写文字，记录技术、摄影与文学艺术里的长期兴趣。",
            author_avatar="",
            hero_image="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80",
            hero_kicker="Write clearly, publish calmly",
            hero_title="YoungBlog",
            hero_description="参照 FlecBlog 的分层方式，用 TypeScript 和 Python 重建属于自己的个人博客。",
            sidebar_about="参照 FlecBlog 的组织思路，首页保留内容总览，侧边栏承担导航和说明，分类页承接更聚焦的列表。",
            font_preset="classicSerif",
        )
    )
    db.add(AdminUserModel(name="Young Admin", email="admin@youngblog.dev", password="youngblog"))

    db.add_all(
        [
            ArticleModel(
                title="用 TypeScript + Python 重建博客 MVP",
                slug="building-youngblog-mvp",
                summary="从三端拆分、接口约定到最小功能闭环，整理 YoungBlog 的第一版工程落点。",
                content=(
                    "# 用 TypeScript + Python 重建博客 MVP\n\n"
                    "这个版本先做三个明确边界：\n\n"
                    "- blog 面向读者\n"
                    "- admin 面向内容管理\n"
                    "- server 面向接口和数据\n\n"
                    "第一阶段只保留最小可用闭环，但结构从一开始就保持清晰。"
                ),
                published_at=date(2026, 4, 22),
                is_top=True,
                category=tech,
                tags=[python_tag, typescript_tag],
            ),
            ArticleModel(
                title="夜色落在快门前的一秒钟",
                slug="one-second-before-the-shutter",
                summary="记录一次城市夜拍时，光线、雨痕和等待如何共同构成画面的情绪。",
                content=(
                    "# 夜色落在快门前的一秒钟\n\n"
                    "摄影不只是按下快门。\n\n"
                    "更重要的是在杂乱的现场里，先判断什么应该进入画面，什么应该留在画面之外。"
                ),
                published_at=date(2026, 4, 20),
                category=photography,
                tags=[composition_tag, citylight_tag],
            ),
            ArticleModel(
                title="读书、写字与慢慢形成的审美",
                slug="reading-writing-and-taste",
                summary="文学和艺术不一定直接给出答案，但会让表达变得更准确，也更有呼吸感。",
                content=(
                    "# 读书、写字与慢慢形成的审美\n\n"
                    "文学艺术的意义，不总是立刻可见。\n\n"
                    "它更多是在长期阅读与观看之后，悄悄改变一个人的判断、语言和气质。"
                ),
                published_at=date(2026, 4, 18),
                category=arts,
                tags=[essay_tag, reading_tag],
            ),
        ]
    )

    db.commit()
