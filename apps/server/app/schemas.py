from pydantic import BaseModel, Field


class Category(BaseModel):
    id: int
    name: str
    slug: str


class Tag(BaseModel):
    id: int
    name: str
    slug: str


class ArticleSummary(BaseModel):
    id: int
    title: str
    slug: str
    summary: str
    publishedAt: str
    isTop: bool
    coverImage: str
    category: Category | None
    tags: list[Tag]


class ArticleDetail(ArticleSummary):
    content: str


class SiteConfig(BaseModel):
    title: str
    subtitle: str
    description: str
    keywords: str
    aboutTitle: str
    aboutContent: str
    authorName: str
    authorBio: str
    authorAvatar: str
    heroImage: str
    heroKicker: str
    heroTitle: str
    heroDescription: str
    sidebarAbout: str
    fontPreset: str


class SiteConfigUpdateRequest(BaseModel):
    title: str = Field(default="", max_length=120)
    subtitle: str = Field(default="", max_length=160)
    description: str = Field(default="", max_length=300)
    keywords: str = Field(default="", max_length=300)
    aboutTitle: str = Field(default="", max_length=160)
    aboutContent: str = ""
    authorName: str = Field(default="", max_length=120)
    authorBio: str = ""
    authorAvatar: str = ""
    heroImage: str = ""
    heroKicker: str = Field(default="", max_length=160)
    heroTitle: str = Field(default="", max_length=160)
    heroDescription: str = Field(default="", max_length=300)
    sidebarAbout: str = ""
    fontPreset: str = Field(default="classicSerif", max_length=40)


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    user_name: str


class ArticleUpsertRequest(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    slug: str = Field(min_length=1, max_length=180)
    summary: str = Field(min_length=1, max_length=280)
    content: str = Field(min_length=1)
    publishedAt: str
    isTop: bool = False
    coverImage: str = ""
    categoryId: int | None = None
    tagIds: list[int] = Field(default_factory=list)


class CategoryCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    slug: str = Field(min_length=1, max_length=80)
