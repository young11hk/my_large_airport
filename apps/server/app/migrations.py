from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine


def run_lightweight_migrations(engine: Engine) -> None:
    inspector = inspect(engine)
    table_names = set(inspector.get_table_names())

    if "articles" in table_names:
        article_columns = {column["name"] for column in inspector.get_columns("articles")}
        if "is_top" not in article_columns:
            _execute(engine, "ALTER TABLE articles ADD COLUMN is_top BOOLEAN NOT NULL DEFAULT 0")
        if "cover_image" not in article_columns:
            _execute(engine, "ALTER TABLE articles ADD COLUMN cover_image TEXT NOT NULL DEFAULT ''")

    if "site_config" in table_names:
        config_columns = {column["name"] for column in inspector.get_columns("site_config")}
        if "author_name" not in config_columns:
            _execute(engine, "ALTER TABLE site_config ADD COLUMN author_name VARCHAR(120) NOT NULL DEFAULT 'Jerry Young'")
        if "author_bio" not in config_columns:
            _execute(
                engine,
                "ALTER TABLE site_config ADD COLUMN author_bio TEXT NOT NULL DEFAULT '写代码，也写文字，记录技术、摄影与文学艺术里的长期兴趣。'",
            )
        if "author_avatar" not in config_columns:
            _execute(engine, "ALTER TABLE site_config ADD COLUMN author_avatar TEXT NOT NULL DEFAULT ''")
        if "hero_image" not in config_columns:
            _execute(engine, "ALTER TABLE site_config ADD COLUMN hero_image TEXT NOT NULL DEFAULT ''")
        if "hero_kicker" not in config_columns:
            _execute(engine, "ALTER TABLE site_config ADD COLUMN hero_kicker VARCHAR(160) NOT NULL DEFAULT 'Write clearly, publish calmly'")
        if "hero_title" not in config_columns:
            _execute(engine, "ALTER TABLE site_config ADD COLUMN hero_title VARCHAR(160) NOT NULL DEFAULT 'YoungBlog'")
        if "hero_description" not in config_columns:
            _execute(
                engine,
                "ALTER TABLE site_config ADD COLUMN hero_description VARCHAR(300) NOT NULL DEFAULT '参照 FlecBlog 的分层方式，用 TypeScript 和 Python 重建属于自己的个人博客。'",
            )
        if "sidebar_about" not in config_columns:
            _execute(
                engine,
                "ALTER TABLE site_config ADD COLUMN sidebar_about TEXT NOT NULL DEFAULT '参照 FlecBlog 的组织思路，首页保留内容总览，侧边栏承担导航和说明，分类页承接更聚焦的列表。'",
            )
        if "font_preset" not in config_columns:
            _execute(engine, "ALTER TABLE site_config ADD COLUMN font_preset VARCHAR(40) NOT NULL DEFAULT 'classicSerif'")


def _execute(engine: Engine, statement: str) -> None:
    with engine.begin() as connection:
        connection.execute(text(statement))
