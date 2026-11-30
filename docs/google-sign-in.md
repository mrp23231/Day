# Google-вход в Day

Инструкция для владельца проекта. Ниже приведены проверки 29 и 28 ноября 2026 года; исторический снимок 19 ноября сохранён отдельно. Документация Supabase по Google-входу и redirect URL повторно открыта 28 ноября.

## Изменения 29 ноября 2026 года

В существующем проекте Vercel `day` (`prj_4H00iHYvYlhOEAcMTcDe0ZCkGnb6`) сохранены две переменные **Config → Production**:

- `NEXT_PUBLIC_SUPABASE_URL`: `https://czoybiitgacfpwfuxfak.supabase.co`.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: активный публичный publishable key этого же проекта. Значение ключа не сохраняется в документации.

Старая интеграция `supabase-camel-coin` (`umtsjbrrsovgexifeevv`) оставлена только для Preview. База и её данные не удалялись. Установленные Supabase JS/SSR поддерживают publishable key при существующем имени переменной `ANON_KEY`.

Панель Vercel подтвердила сохранение обеих production-переменных. Через существующую Git-интеграцию опубликован коммит `91d2190`; Vercel подтвердил успешную сборку [7cXgQQT98FiZ3rnEBaeMeEuEV58i](https://vercel.com/mrp23231s-projects/day/7cXgQQT98FiZ3rnEBaeMeEuEV58i). В опубликованном Day проверены главная, настройки и нажатие Google. Оно теперь доходит до Google через правильный Supabase. Прежняя DNS-ошибка старого проекта устранена.

Первоначально Google возвращал `400: redirect_uri_mismatch`. В окне **error details** был подтверждён `redirect_uri=https://czoybiitgacfpwfuxfak.supabase.co/auth/v1/callback`. Затем владелец добавил этот адрес в существующий Google-клиент. Свежая проверка кнопки Google в опубликованном Day открыла **Choose an account**, используя тот же Client ID и правильный callback; владелец также подтвердил исчезновение ошибки. Отказ redirect URI устранён. Полную сессию Day, знакомство нового аккаунта и доставку писем нужно проверить отдельно. [Журнал 29 ноября](release-status-2026-11-29.md).

## Проверенное состояние на 28 ноября 2026 года

В Supabase-проекте `czoybiitgacfpwfuxfak` включены Google, Email, регистрация новых пользователей и подтверждение email. Существующие Google Client ID и Client Secret не заменялись. Client ID:

```text
925688758521-drb92cikihr3lihvvegseldll47ajj0f.apps.googleusercontent.com
```

В **Authentication → URL Configuration** сохранён Site URL `https://day-liard-phi.vercel.app`. Пять ранее разрешённых адресов сохранены; добавлены два точных production-возврата:

```text
https://day-liard-phi.vercel.app/auth/callback
https://day-liard-phi.vercel.app/auth/callback?recovery=1
```

При проверке публичного Day кнопка Google отправила браузер к `umtsjbrrsovgexifeevv.supabase.co`, где возникла ошибка DNS. Это другой Supabase-проект. Поэтому настройка разрешённых возвратов в `czoybiitgacfpwfuxfak` сама по себе ещё не исправляет вход опубликованного приложения.

На 28 ноября оставалось выполнить:

1. После предоставления доступа к команде Vercel проверить production-переменные `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_ANON_KEY`: URL должен быть `https://czoybiitgacfpwfuxfak.supabase.co`, публичный ключ — из этого же проекта. Затем запустить новую сборку: эти значения встраиваются в браузерный код во время build.
2. Под аккаунтом владельца существующего OAuth-клиента с указанным выше Client ID открыть **Google Auth Platform → Clients** и проверить его **Authorized redirect URIs**. Нужен точный адрес `https://czoybiitgacfpwfuxfak.supabase.co/auth/v1/callback`. Доступ к этому клиенту пока не получен; ранее сообщённая ошибка `redirect_uri_mismatch` не считается исправленной.
3. На `https://day-liard-phi.vercel.app` проверить Google-вход, email-регистрацию с реальным письмом, подтверждение адреса, восстановление пароля и знакомство нового пользователя. Успешный вход и доставка писем пока не подтверждены.
4. Подключить SMTP для публичной email-регистрации. После восстановления проекта до `ACTIVE_HEALTHY` проверено: **Emails → SMTP Settings → Enable custom SMTP** выключен. Встроенная тестовая отправка Supabase ограничена адресами команды; [официальные ограничения](https://supabase.com/docs/guides/auth/auth-smtp).

## Проверенное состояние на 19 ноября 2026 года

В Supabase-проекте `czoybiitgacfpwfuxfak` с явного разрешения применена миграция `day_initial_schema`: созданы 11 таблиц с включённым RLS. Email-вход был включён, подтверждение email включено. На момент этой проверки Google-провайдер был выключен.

На тот момент в Supabase → Authentication → URL Configuration были заданы:

| Поле | Значение |
| --- | --- |
| Site URL | `http://localhost:3000` |
| Redirect URL для входа | `http://localhost:3000/auth/callback` |
| Redirect URL для восстановления пароля | `http://localhost:3000/auth/callback?recovery=1` |

Это локальная конфигурация. Реальную доставку писем и успешный вход нужно проверить отдельно.

## 1. Подготовьте экран согласия Google

1. Откройте [Google Cloud Console](https://console.cloud.google.com/), выберите принадлежащий вам проект или создайте проект для Day.
2. Перейдите в **Google Auth Platform → Branding**. Если настройка ещё не начата, нажмите **Get Started**.
3. Укажите название приложения **Day**, действующий email поддержки и контактный email владельца. Используйте реальные контакты. Завершите первоначальную настройку.
4. В **Audience** выберите **External** для пользователей вне вашей организации. Для закрытой проверки оставьте режим **Testing**. В **Test users → Add users** добавьте Google-аккаунты, с которыми будете проверять вход, и сохраните.
5. В **Data Access** оставьте только необходимые для входа разрешения: `openid`, `https://www.googleapis.com/auth/userinfo.email` и `https://www.googleapis.com/auth/userinfo.profile`. Доступ к Gmail, Drive или Calendar для входа в Day не требуется.

Разделы Branding, Audience, Data Access и добавление тестовых пользователей описаны в [инструкции Google](https://developers.google.com/workspace/guides/configure-oauth-consent). Необходимые для Supabase разрешения перечислены в [документации Google-входа Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## 2. Проверьте существующий OAuth-клиент или создайте новый

Для уже настроенного Day отредактируйте существующий веб-клиент, чей Client ID совпадает с настройкой Supabase и снимком выше. Исправление redirect URI не требует нового клиента или замены Client Secret. Следующие действия по созданию нужны только при первоначальной настройке проекта без OAuth-клиента.

В **Google Auth Platform → Clients** нажмите создание клиента и выберите тип **Web application**. Назовите клиент, например, **Day Web — local**.

В поле разрешённых JavaScript origins добавьте origin приложения:

```text
http://localhost:3000
```

В поле разрешённых redirect URIs вставьте **точно этот адрес**:

```text
https://czoybiitgacfpwfuxfak.supabase.co/auth/v1/callback
```

Создайте клиент. Сохраните выданные **Client ID** и **Client Secret** для следующего шага. Google перенаправляет пользователя сначала в Supabase, поэтому здесь используется callback Supabase. Адрес `http://localhost:3000/auth/callback` относится к следующему переходу — из Supabase обратно в Day. Создание веб-клиента описано в [официальной инструкции Google](https://developers.google.com/identity/protocols/oauth2/web-server#creatingcred).

## 3. Включите Google в Supabase

Откройте [проект Day в Supabase](https://supabase.com/dashboard/project/czoybiitgacfpwfuxfak), затем **Authentication → Sign In / Providers → Google**.

Если Google уже включён и Client ID совпадает с нужным существующим клиентом, сохраните его реквизиты и проверьте callback. Следующие действия по вводу реквизитов относятся к первоначальному подключению.

1. Вставьте **Client ID** созданного веб-клиента.
2. Вставьте его **Client Secret** в поле секрета провайдера.
3. Включите Google-провайдер и нажмите **Save**.
4. Проверьте, что включение сохранилось, а callback в панели совпадает с адресом из шага 2.

Google Client Secret вводится **только в настройках Google-провайдера Supabase**. Не добавляйте его в `.env`, исходники Day, документы, скриншоты или сообщения. Для этого OAuth-процесса браузеру приложения секрет не нужен. [Настройка провайдера Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## 4. Проверьте вход

После исправления production-переменных и новой сборки откройте Day на `https://day-liard-phi.vercel.app`, перейдите в профиль, выберите создание аккаунта или вход через Google. Для локальной проверки используйте `http://localhost:3000` с отдельно разрешёнными возвратами. Используйте тестовый Google-аккаунт из Audience. После согласия должен открыться Day с авторизованным профилем; для нового аккаунта — знакомство.

Проверьте выход и повторный вход, отмену на стороне Google, email-регистрацию с подтверждением и восстановление пароля. Для проверки изоляции данных используйте два собственных тестовых аккаунта. Успех конфигурации не заменяет эти проверки.

Если Google сообщает `redirect_uri_mismatch`, сравните redirect URI веб-клиента с callback Supabase из шага 2, включая протокол, домен и путь. Если Supabase сообщает, что провайдер выключен, проверьте включение и сохранение Google в нужном проекте. Разрешённые возвраты в приложение настраиваются отдельно в [URL Configuration Supabase](https://supabase.com/docs/guides/auth/redirect-urls).

## Перед публичным релизом

Проверьте HTTPS и соответствие Site URL реальному адресу Day. На 28 ноября адрес и два точных production redirect URL уже сохранены, как указано выше; при смене домена обновите Site URL, `/auth/callback` и `/auth/callback?recovery=1`. В Google добавьте production origin без пути; callback Supabase останется прежним, пока используется тот же Supabase-проект.

Заполните Branding действительными ссылками на приложение и его политику конфиденциальности. Подготовьте публикацию приложения Google из режима Testing через Audience; выполните требования проверки бренда/разрешений, которые покажет Google для выбранной конфигурации. Не считайте добавление тестовых пользователей публичным запуском. Удалите ненужные тестовые origins/redirects из production-конфигурации и повторите проверку входа уже на размещённом Day.

Полный порядок проверок: [подготовка релиза Day](release.md).
