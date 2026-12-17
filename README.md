# Справка по работе с сайтом Wiren Board

Репозиторий содержит контент сайта https://wirenboard.com

Контент хранится в текстовых файлах в разметке Markdown, дополнительно используются изображения.

Условия использования смотрите в [LICENSE](LICENSE).

## Полезные ссылки

Общее:
- [Инструменты для работы](doc/git_instruments.md)
- [Описание синтаксиса](/doc/syntax.md)
- [Запуск сайта локально](#запуск-сайта-локально)

По типам контента:
- [Произвольные страницы](/doc/pages.md)
- [Партнёры](/doc/partners.md)
- [Интеграторы](/doc/integrators.md)
- [Вакансии](/doc/jobs.md)
- [Статьи](/doc/articles.md)
- [Видео](/doc/video.md)
- [Образовательные видео](/doc/video-education.md)
- [Готовые решения](/doc/solutions.md)
- [Каталог товаров](/doc/catalog.md)

## Запуск сайта локально

Локальная копия показывает страницы почти такими, какими они будут на сайте. Для правки текста
и обычного предпросмотра проще VSCode, а локальный запуск нужен, чтобы посмотреть дизайн,
списки карточек (статьи, вакансии, решения), каталог и страницы товаров.

### Что нужно

- Node.js 24, или 22.21 и новее: сайту нужен встроенный модуль `node:sqlite`.
- pnpm 9. Проще всего включить его через Corepack, который идёт вместе с Node.js:
  `corepack enable`.
- Путь к папке проекта без русских букв и пробелов.

### Установка и запуск

```bash
pnpm install
pnpm dev
```

Сайт откроется на http://localhost:3000. Адреса такие же, как на wirenboard.com, с языком в
начале: http://localhost:3000/ru/contents/articles, http://localhost:3000/en/catalog/.

Первый запуск может занять несколько минут: Nuxt Content собирает базу контента. Правки в
`content/`, `app/` и `server/` подхватываются на лету. После правки `.env` сервер нужно
перезапустить.

### Настройки (`.env`)

Без файла `.env` открываются страницы из `content/`: статьи, решения, вакансии, страницы
товаров без цен. Каталогу, ценам, корзине, входу и заказам нужны бэкенды, их адреса и ключи
задаются в файле `.env` в корне проекта. Значения ключей спросите у коллег, в репозиторий
файл не попадает.

```bash
# Магазин на PHP: корзина, заказы, новости
NUXT_API_URL=http://localhost:8321
# API gateway (api_v2): каталог, категории, товары, цены, поиск, прайс-лист, вход и профиль
NUXT_API_GATEWAY=http://localhost:8543
# reCAPTCHA v2 формы входа: ключ сайта в паре с RECAPTCHA_V2_SECRET_KEY у api_v2;
# пустой — форма без капчи (api_v2 тогда тоже не должен её требовать)
NUXT_PUBLIC_RECAPTCHA_SITE_KEY=

# Basic-авторизация, если магазин стоит на закрытом тестовом стенде
NUXT_SITE_LOGIN=
NUXT_SITE_PASSWORD=
# Ключ, которым подписаны внутренние запросы к магазину (только на сервере)
NUXT_INTERNAL_API_KEY=

# Ключи сервисов для оформления заказа: подсказки адресов DaData и карты
NUXT_PUBLIC_DADATA_KEY=
NUXT_PUBLIC_YA_MAP_KEY=
NUXT_PUBLIC_CARTO_API_KEY=
```

Адреса в примере — бэкенды, запущенные на своей машине. Можно указать и тестовый стенд.

Ещё две переменные обычно не нужны:

- `NUXT_PUBLIC_SITE_URL` — адрес сайта для canonical, hreflang, sitemap и JSON-LD; по умолчанию
  `https://wirenboard.com`.
- `NUXT_PUBLIC_YANDEX_METRIKA_ID`, `NUXT_PUBLIC_GOOGLE_ANALYTICS_ID` — счётчики. Локально они
  и так выключены: работают только в production-сборке.

Браузер не обращается к бэкендам напрямую, все запросы идут через сам сайт:

| Адрес на сайте | Куда уходит |
| --- | --- |
| `/api/catalog/…?locale=ru` | `NUXT_API_GATEWAY/api_v2/catalog/…` |
| `/api/auth/…`, `/api/profile/…` | `NUXT_API_GATEWAY/api_v2/auth/…`, `…/profile/…` (вход по коду, профиль; кука `PHPSESSID` не передаётся) |
| `/ru/ng/api/…`, `/en/ng/api/…` | `NUXT_API_URL` |

### Полезные команды

```bash
pnpm lint            # ESLint по app, server, shared и scripts
pnpm lint:content    # проверка контента
pnpm typecheck       # проверка типов
pnpm check:seo       # проверка SEO-разметки
pnpm build           # production-сборка в .output
pnpm preview         # запуск собранного сайта (порт 80)
```

`robots.txt` в dev закрывает весь сайт от индексации. Посмотреть production-правила можно
по адресу http://localhost:3000/robots.txt?mockProductionEnv.

### Какая версия выложена

https://wirenboard.com/version.txt показывает ветку и коммит, из которых собран сайт, например
`main@d9faf525`. Файл пишет CI при сборке (`.github/workflows/ci-*.yml`), при локальном
запуске его нет.
