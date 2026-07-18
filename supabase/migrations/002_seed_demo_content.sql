insert into public.categories (id, name, slug) values
  (1, '技术文章', 'tech'),
  (2, '摄影', 'photography'),
  (3, '文学艺术', 'arts')
on conflict (id) do nothing;

insert into public.tags (id, name, slug) values
  (1, 'Python', 'python'),
  (2, 'TypeScript', 'typescript'),
  (3, 'Composition', 'composition'),
  (4, 'City Light', 'city-light'),
  (5, 'Essay', 'essay'),
  (6, 'Reading', 'reading')
on conflict (id) do nothing;

insert into public.site_config (
  id,
  title,
  subtitle,
  description,
  keywords,
  about_title,
  about_content,
  author_name,
  author_bio,
  hero_image,
  hero_kicker,
  hero_title,
  hero_description,
  sidebar_about,
  font_preset
) values (
  1,
  'YoungBlog',
  'Write clearly, publish calmly',
  '参照 FlecBlog 的分层方式，用 TypeScript 和 Python 重建属于自己的个人博客。',
  'YoungBlog, 博客, 技术文章, 摄影, 文学艺术',
  '关于 YoungBlog',
  'YoungBlog 是一个围绕个人表达建立的博客系统。它把技术文章、摄影和文学艺术拆成长期栏目，让阅读入口更清楚，内容边界也更稳定。',
  'Jerry Young',
  '写代码，也写文字，记录技术、摄影与文学艺术里的长期兴趣。',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80',
  'Write clearly, publish calmly',
  'YoungBlog',
  '参照 FlecBlog 的分层方式，用 TypeScript 和 Python 重建属于自己的个人博客。',
  '参照 FlecBlog 的组织思路，首页保留内容总览，侧边栏承担导航和说明，分类页承接更聚焦的列表。',
  'classicSerif'
) on conflict (id) do nothing;

insert into public.articles (
  id,
  title,
  slug,
  summary,
  content,
  published_at,
  is_top,
  category_id
) values
  (
    1,
    '用 TypeScript + Python 重建博客 MVP',
    'building-youngblog-mvp',
    '从三端拆分、接口约定到最小功能闭环，整理 YoungBlog 的第一版工程落点。',
    '# 用 TypeScript + Python 重建博客 MVP

这个版本先做三个明确边界：

- blog 面向读者
- admin 面向内容管理
- server 面向接口和数据

第一阶段只保留最小可用闭环，但结构从一开始就保持清晰。',
    '2026-04-22',
    true,
    1
  ),
  (
    2,
    '夜色落在快门前的一秒钟',
    'one-second-before-the-shutter',
    '记录一次城市夜拍时，光线、雨痕和等待如何共同构成画面的情绪。',
    '# 夜色落在快门前的一秒钟

摄影不只是按下快门。

更重要的是在杂乱的现场里，先判断什么应该进入画面，什么应该留在画面之外。',
    '2026-04-20',
    false,
    2
  ),
  (
    3,
    '读书、写字与慢慢形成的审美',
    'reading-writing-and-taste',
    '文学和艺术不一定直接给出答案，但会让表达变得更准确，也更有呼吸感。',
    '# 读书、写字与慢慢形成的审美

文学艺术的意义，不总是立刻可见。

它更多是在长期阅读与观看之后，悄悄改变一个人的判断、语言和气质。',
    '2026-04-18',
    false,
    3
  )
on conflict (id) do nothing;

insert into public.article_tags (article_id, tag_id) values
  (1, 1),
  (1, 2),
  (2, 3),
  (2, 4),
  (3, 5),
  (3, 6)
on conflict do nothing;

select setval(pg_get_serial_sequence('public.categories', 'id'), coalesce((select max(id) from public.categories), 1), true);
select setval(pg_get_serial_sequence('public.tags', 'id'), coalesce((select max(id) from public.tags), 1), true);
select setval(pg_get_serial_sequence('public.articles', 'id'), coalesce((select max(id) from public.articles), 1), true);
