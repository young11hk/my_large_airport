from datetime import date

from sqlalchemy import Boolean, Column, Date, ForeignKey, Integer, String, Table, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


article_tags = Table(
    "article_tags",
    Base.metadata,
    Column("article_id", ForeignKey("articles.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)


class CategoryModel(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)

    articles: Mapped[list["ArticleModel"]] = relationship(back_populates="category")


class TagModel(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)

    articles: Mapped[list["ArticleModel"]] = relationship(secondary=article_tags, back_populates="tags")


class ArticleModel(Base):
    __tablename__ = "articles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    slug: Mapped[str] = mapped_column(String(180), unique=True, nullable=False, index=True)
    summary: Mapped[str] = mapped_column(String(280), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    cover_image: Mapped[str] = mapped_column(Text, nullable=False, default="")
    published_at: Mapped[date] = mapped_column(Date, nullable=False)
    is_top: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id"), nullable=True)

    category: Mapped[CategoryModel | None] = relationship(back_populates="articles")
    tags: Mapped[list[TagModel]] = relationship(secondary=article_tags, back_populates="articles")


class SiteConfigModel(Base):
    __tablename__ = "site_config"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    subtitle: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(String(300), nullable=False)
    keywords: Mapped[str] = mapped_column(String(300), nullable=False)
    about_title: Mapped[str] = mapped_column(String(160), nullable=False)
    about_content: Mapped[str] = mapped_column(Text, nullable=False)
    author_name: Mapped[str] = mapped_column(String(120), nullable=False, default="Young")
    author_bio: Mapped[str] = mapped_column(Text, nullable=False, default="A curious writer and builder.")
    author_avatar: Mapped[str] = mapped_column(Text, nullable=False, default="")
    hero_image: Mapped[str] = mapped_column(Text, nullable=False, default="")
    hero_kicker: Mapped[str] = mapped_column(String(160), nullable=False, default="Write clearly, publish calmly")
    hero_title: Mapped[str] = mapped_column(String(160), nullable=False, default="YoungBlog")
    hero_description: Mapped[str] = mapped_column(String(300), nullable=False, default="A layered personal publishing space.")
    sidebar_about: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="参照 FlecBlog 的组织思路，首页保留内容总览，侧边栏承担导航和说明，分类页承接更聚焦的列表。",
    )
    font_preset: Mapped[str] = mapped_column(String(40), nullable=False, default="classicSerif")


class AdminUserModel(Base):
    __tablename__ = "admin_users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    email: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    password: Mapped[str] = mapped_column(String(120), nullable=False)
