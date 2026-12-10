# Блог: 1С × ИИ × Bitrix24

Статический сайт на [Astro](https://astro.build). Как смотреть, как писать статьи, как обновлять в интернете — коротко.

## Запуск локально

```powershell
npm install     # один раз (уже сделано)
npm run dev     # открыть http://localhost:4321 , Ctrl+C — остановить
```

## Как написать статью

1. Создай файл `src/content/blog/название-статьи.md` по образцу существующих (шапка frontmatter обязательна):

```markdown
---
title: "Заголовок"
description: "Краткое описание для карточки и SEO"
pubDate: 2026-12-09T10:00:00+07:00
rubric: exchange        # ai | exchange | solutions | news | tips
tags: ["битрикс24"]
cover: "/images/covers/default.svg"   # обложка 1200x630
draft: true             # false — опубликовать
featured: false         # true — показать первым на главной
---

Текст статьи в Markdown. Код 1С — блоком с ```bsl .
```

2. Картинки складывай в `public/images/`, обращение — `/images/имя.png`.
3. Правь общие настройки (имя, ссылки, рубрики) в `src/consts.ts`.

## Публикация изменений

```powershell
git add .
git commit -m "Новая статья: ..."
git push
```

Деплой автоматический (Cloudflare Pages / GitHub Actions) — через 2–3 минуты сайт обновится.

## Структура

| Путь | Что |
|------|-----|
| `src/content/blog/` | статьи (Markdown + frontmatter) |
| `src/pages/` | страницы: главная, блог, решения, обо мне, контакты, RSS |
| `src/layouts/` | общий каркас страниц (шапка, подвал, тема) |
| `src/components/PostCard.astro` | карточка статьи в списках |
| `src/styles/global.css` | оформление (тёмная тема по умолчанию) |
| `public/` | favicon, картинки статей |
