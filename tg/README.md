# Telegram Bot Bridge — автоматизация канала @agent_v_terminale

Мост между блогом (iron1c.ru, GitHub `rdionis11-lab/blog`) и Telegram-каналом.

## Данные
- Бот: `@vibe_notesbot` (токен в `tg-token.txt`, НЕ коммитить)
- Канал: «Агент в терминале», chat_id `-1006059102949`
- API: https://api.telegram.org/bot<TOKEN>/<method>

## Скрипты
| Файл | Команда | Действие |
|------|---------|----------|
| `tg-post.js` | `node tg-post.js <файл.md>` | публикует markdown-файл как пост (HTML) |
| `tg-pipeline.js` | `node tg-pipeline.js [--dry]` | полный цикл: build → diff статей vs `published.json` → анонс новых в канал |

## Конвенции
- Анонсы строятся из frontmatter статьи (title, description, cover→photo, rubric→плашка).
- Ссылки на блог всегда с `?utm_source=telegram&utm_medium=post`.
- `published.json` — реестр опубликованных постов (id статьи → message_id, дата). Обновляется пайплайном автоматически; при ручных постах обновлять вручную.
- Удаление тестовых сообщений: только тех, что отправлены этим мостом (message_id из логов/реестра).
