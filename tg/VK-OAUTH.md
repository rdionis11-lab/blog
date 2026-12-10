# VK автопостинг: настройка пользовательского OAuth

Способ: Authorization Code с redirect_uri (без client_secret, scope `wall,photos,offline` больше не нужен).

## Чек-лист настройки
1. [ ] dev.vk.com → приложение 54944658 → статус Active (подать на модерацию или включить тестовый режим)
2. [ ] В настройках приложения указать **Redirect URI**: `https://iron1c.ru/vk-callback`
3. [ ] Денис открывает ссылку авторизации (ниже), разрешает, копирует код из адресной строки
4. [ ] Обмен кода на токен, сохранение в `vk-token.txt` (в git не попадает)
5. [ ] Скрипт публикации `vk-post.cjs` + проверка поста
6. [ ] Проверка срока жизни токена; при истечении — повтор шага 3

## Ссылка авторизации (шаг 3)
```
https://oauth.vk.com/authorize?client_id=54944658&display=page&redirect_uri=https://iron1c.ru/vk-callback&scope=wall,photos&response_type=code&v=5.199
```

## Ответ после подтверждения
В браузере откроется iron1c.ru/vk-callback?code=XXXXX — страница 404, но **код в адресной строке** и есть нужное. Прислать мне его целиком (живёт ~несколько минут).

## Обмен на токен (я делаю сам)
GET https://oauth.vk.com/access_token?client_id=54944658&client_secret=<секрет из dev.vk.com>&redirect_uri=https://iron1c.ru/vk-callback&code=<код>&v=5.199
→ access_token, user_id, expires_in. Секрет приложения присылает Денис (одна строка из dev.vk.com → Настройки → Ключи).

## Публикация постов (готовый скрипт vk-post.cjs)
- photos.getWallUploadServer(group_id=-243987499) → загрузка обложки → photos.saveWallPhoto
- wall.post(from_group=1, owner_id=-243987499, attachments=photo..., message=текст)
- лимит текста 4096, фото до 10

## Статус
- Приложение создано, статус disabled (по данным HANDOVER от 8 дек)
- Групповой токен проверен: не может публиковать (ошибки 15/27) — подтверждено
- Сообщество id -243987499, 4 подписчика
