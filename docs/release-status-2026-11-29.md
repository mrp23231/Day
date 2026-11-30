# Day — настройка production 29 ноября 2026

## Сохранённая конфигурация

Проверена принадлежность существующего Vercel-проекта `day` команде `mrp23231s-projects`, репозиторию `mrp23231/Day` и production-домену `https://day-liard-phi.vercel.app`. Project ID: `prj_4H00iHYvYlhOEAcMTcDe0ZCkGnb6`.

Старая интеграция `supabase-camel-coin` для проекта `umtsjbrrsovgexifeevv` теперь имеет область **Preview**. Она больше не задаёт production-подключение. База и записи не удалялись.

В Vercel добавлены **Config → Production**:

- `NEXT_PUBLIC_SUPABASE_URL=https://czoybiitgacfpwfuxfak.supabase.co`.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — публичный publishable key этого же проекта, без значения в журнале.

Панель подтвердила **Added Environment Variable successfully. A new deployment is needed for changes to take effect**. Обе записи показаны с областью Production. Supabase MCP подтвердил `ACTIVE_HEALTHY` и активность сохранённого публичного ключа. Supabase JS 2.109.0 / SSR 0.8.0 поддерживают этот тип ключа для браузерного и серверного клиента.

## Публикация

Redeploy в панели выбран для Production, текущего main и домена Day, без использования build cache. Результат не подтверждён: панель зависла на отправке, следующая навигация показала вход в Vercel. Публичный GitHub-статус в этот момент ещё указывал на прежний деплой `GKPsU9HbgroRN46gZ6cBqU1GEFnJ` от 22 ноября.

Обновление опубликовано обычной отправкой документации в существующую ветку main. Коммит: `91d219042df085126703472dfcf94833c4585eb9`; функциональные исходники остаются от проверенного `4eaa4ec`. 29 ноября в 10:37:03 UTC публичный GitHub-статус Vercel подтвердил **success — Deployment has completed**. [Новый деплой](https://vercel.com/mrp23231s-projects/day/7cXgQQT98FiZ3rnEBaeMeEuEV58i).

После публикации в браузере проверены главная и настройки на `https://day-liard-phi.vercel.app`. Первое нажатие Google дошло до правильного Supabase, но вернуло `400: redirect_uri_mismatch`. В **error details** был виден точный ожидаемый `redirect_uri=https://czoybiitgacfpwfuxfak.supabase.co/auth/v1/callback`. Неверное подключение/DNS было исправлено.

Позже владелец добавил callback в OAuth-клиент. Свежий вход с опубликованной кнопки Day открыл **Choose an account** Google с тем же клиентом и правильным callback; владелец подтвердил, что ошибка исчезла. Отказ redirect URI устранён. Полный вход до сессии Day остаётся отдельной проверкой реального аккаунта. Снимки прежних проверок: `artifacts/release-2026-11-29/`.

MCP Vercel продолжает отвечать 403 даже после сообщения владельца об одобрении доступа; работа с переменными выполнена через его открытую сессию панели. Токены и серверные секреты не извлекались.

## Оставшиеся проверки

- Завершить реальный Google-вход до Day, проверить onboarding, выход и повторный вход. Callback уже исправлен; выбор аккаунта Google проверен.
- Публичная email-регистрация и восстановление требуют custom SMTP; 28 ноября он был выключен. Не отключать подтверждение email для обхода этой настройки.
- Hosted AI/admin-ключи не настроены этой операцией. Локальные значения не являются подтверждением production-конфигурации.
- После публикации проверить Google, реальные письма, onboarding и повторный вход. Изменение environment само по себе не доказывает успешную авторизацию.
