# naborschik

Английская версия: [README.md](README.md).

Плагин для Obsidian: превращает Markdown статьи в блоки vc.ru и HTML-фрагменты для Дзена и Смартлаба. Выделение или заметка целиком разбираются один раз, выбранный адаптер площадки кладёт готовый выход в буфер.

## Установка

Плагин работает в десктопном Obsidian 1.5.1 и новее, живой прогон был на 1.15.0. Мобильной версии нет: в манифесте стоит `isDesktopOnly: true`. Картинки плагин не загружает на площадки, об этом ниже.

### Из каталога Community

1. Откройте Settings, затем Community plugins, выключите Restricted mode.
2. Найдите `Naborschik` в Browse, нажмите Install, затем Enable.

### Из релиза

1. Откройте [последний релиз](https://github.com/skushnarev/naborschik/releases/latest).
2. Скачайте `main.js` и `manifest.json`.
3. Положите оба файла в `<хранилище>/.obsidian/plugins/naborschik`. Папку создайте, если её нет.
4. В Obsidian откройте Settings, затем Community plugins, выключите Restricted mode и включите `Naborschik`.

### Через BRAT

1. Установите [BRAT](https://github.com/TfTHacker/obsidian42-brat) из каталога Community plugins и включите его.
2. В command palette выполните `BRAT: Add a beta plugin for testing`.
3. Вставьте `https://github.com/skushnarev/naborschik` и выберите версию.
4. Включите `Naborschik` в списке плагинов.

BRAT скачивает те же `main.js` и `manifest.json` из GitHub Release и умеет обновлять плагин. Плагин уже есть в каталоге Community, BRAT остаётся для установки напрямую из GitHub, мимо каталога.

### Из исходников

```bash
npm install
make dev-link VAULT=/путь/к/хранилищу
```

Цель собирает плагин в `dist/`, генерирует `dist/dev/manifest.json` из корневого манифеста и ставит в `<хранилище>/.obsidian/plugins/naborschik-dev` симлинк на `dist/dev/`. В сгенерированном манифесте отличаются только `id` (`naborschik-dev`) и `name` (`Naborschik Dev`), а `main.js` это симлинк на `../main.js`. Сборка одна, отдельный dev-билд не нужен: Obsidian различает плагины по id из манифеста. Установка `Naborschik` из каталога остаётся на месте. Включайте один из двух: если включены оба, в меню и палитре будут дубли команд.

Если в хранилище остался старый симлинк `.obsidian/plugins/naborschik` на `dist/`, удалите его вручную: он перекрывает установку из каталога. Дальше в Obsidian включите сторонние плагины и `Naborschik Dev`. После правок выполните `make build` или держите `make dev`, потом перезагрузите плагин или нажмите `Cmd+R`. Версию и описание dev-манифеста обновляет `make dev-link`, после смены версии запустите его ещё раз.

Команды `Копировать для vc.ru`, `Копировать для Дзена` и `Копировать для Смартлаба` есть в палитре, а в меню редактора они собраны в подменю. Если Obsidian не умеет подменю, вместо него появляются плоские пункты. Выделение важнее заметки целиком: пустое выделение берёт весь файл. Frontmatter и H1 отбрасываются, заголовок статьи вставляется в поле заголовка вручную.

## Релиз

Версию, `CHANGELOG.md`, тег и GitHub Release ведёт release-please. Он собирает изменения из Conventional Commits, открывает release PR с новой версией в `package.json`, `package-lock.json` и `manifest.json`, а после merge ставит тег без префикса `v` и создаёт релиз. `make version-check` сверяет версию в трёх файлах, а с `ARGS="0.1.6"` ещё и с тегом. Проверка входит в `make check`.

Ручной бамп больше не нужен: версия меняется только в release PR. Настройка лежит в `release-please-config.json` и `.release-please-manifest.json`. После релиза workflow `.github/workflows/release.yml` собирает `dist/`, прогоняет `make check` и прикладывает к релизу `main.js` и `manifest.json`, а `styles.css`, если он есть в сборке. `dist/` не коммитится.

Релизные файлы получают GitHub artifact attestations: workflow подписывает `main.js` и `manifest.json` через Sigstore и привязывает их к репозиторию, коммиту и workflow. Проверить скачанный файл можно через GitHub CLI: нужен установленный `gh` и вход через `gh auth login`.

```bash
gh attestation verify main.js -R skushnarev/naborschik
gh attestation verify manifest.json -R skushnarev/naborschik
```

Команда сверяет SHA-256 файла с аттестацией и падает, если файл собран не этим репозиторием. Аттестация создаётся только в прогоне, где release-please выпустил релиз (`release_created`), а не на каждом push в `main`. Для неё у job есть права `id-token: write` и `attestations: write`. Репозиторий публичный, поэтому подпись идёт через публичный Sigstore.

Релиз появляется, когда в changelog есть хотя бы один видимый пункт: `feat`, `fix`, `perf`, `revert` или breaking change. `feat` поднимает минор, `fix` патч, breaking change мажор. `chore`, `docs`, `test`, `build`, `ci` и `refactor` в changelog не попадают, поэтому сами по себе релиз не создают.

Чтобы release PR запускал проверки, добавьте личный токен GitHub с точечными правами `contents: write`, `pull-requests: write` и `issues: write` в секрет `RELEASE_PLEASE_TOKEN`. Без него workflow работает на `GITHUB_TOKEN`, но PR, созданный этим токеном, не запускает другие workflow. Если PAT нет, включите в Settings → Actions → General пункт Allow GitHub Actions to create and approve pull requests: release PR будет создаваться, но без проверок.

Проверочный workflow `.github/workflows/ci.yml` гоняет `npm ci` и `make check` на push в `main` и на pull request. Если Actions в репозитории выключены, включите их в Settings → Actions → General. Права по умолчанию можно оставить read-only: релизные job сами просят нужные права. Репозиторий должен быть публичным, иначе релиз не скачать без авторизации. Тег создаёт release-please, вручную его пушить не нужно.

Установка из каталога Community, из релиза и через BRAT описана в разделе «Установка». Требования каталога и ревью описаны на community.obsidian.md.

## Три выхода

| Площадка | Формат буфера | Что получается |
|---|---|---|
| vc.ru | `text/plain` | Блоки `[text:{...}]`, `[header:{...}]`, `[list:{...}]`, `[quote:{...}]`, `[code:{...}]`, `[delimiter:{...}]` через пустую строку. Одиночный блок уходит читаемым текстом. |
| Дзен | `text/html` и `plain` | H2 и H3 как есть, код цитатой, таблица списком пар, разделитель абзацем. |
| Смартлаб | `text/html` и `plain` | H2 как h3, H3 как h4, код в `pre` без `code`, таблица таблицей. |

У HTML-выходов `plain` остаётся читаемым текстом без тегов: он нужен, если rich-вставка недоступна. Картинки не загружаются на площадки, но читаются из хранилища: Дзен и Смартлаб получают `img` с data URI и шириной, vc.ru получает строку `![[...]]` текстом, замена ручная. Ненайденный файл оставляет текст и даёт предупреждение. Пустая заметка не затирает буфер и даёт уведомление `Нечего копировать`. Успешное копирование показывает число символов и предупреждений, первая причина и ссылка `Подробнее` объясняют, что править. Подробности предупреждений по-прежнему идут в консоль.

## Приватность

Плагин только пишет готовый payload в буфер и никогда его не читает: то, что вы скопировали в другом приложении, остаётся нетронутым. Данные не уходят в сеть: нет внешних запросов, телеметрии и загрузки картинок на площадки. Файлы картинок читаются из хранилища локально, Дзен и Смартлаб получают `img` с data URI, vc.ru получает вставку `![[...]]` текстом. Текст статьи остаётся в хранилище и в буфере, дальше его переносите вы сами.

Веб-версия устроена так же: локальный `public/index.html` без сервера и запросов в сеть, выбранные картинки живут только в памяти вкладки.

## Веб-версия конвертера

```bash
make public
```

Собирает `public/index.html`: один самодостаточный файл со встроенными стилями и скриптами. Он открывается двойным кликом, без Obsidian, сервера и запросов в сеть. Внутри те же `parse` и `PLATFORMS`, что в плагине: поле Markdown, три площадки, предпросмотр блоков, payload и копирование. Заголовок статьи в буфер не входит. Картинки выбираются кнопками «Добавить картинки» и «Папка» или перетаскиванием на страницу: файлы читаются в память и сопоставляются с `![[...]]` по пути и уникальному имени. Дзен и Смартлаб получают `img` с data URI, vc.ru оставляет строку текстом. Одинаковые имена дают предупреждение и не подставляются, ненайденные вставки остаются текстом. После перезагрузки файлы выбираются заново: Markdown тоже не сохраняется. Собранный `public/` не коммитится, в репозитории только исходники `web/`. Хостинг и деплой это `WEB-03`.

## Контракт адаптера

Разбор и адаптеры не импортируют Obsidian, поэтому проверяются в Node. Граница проходит по двум швам: `parse` превращает Markdown в `Document`, `convert` адаптера превращает документ в `ClipboardPayload`.

```ts
interface PlatformAdapter {
  id: string;
  title: string;
  forWhom: string;
  icon: string;
  convert(doc: Document, ctx: ConvertContext): Promise<ClipboardPayload>;
}
```

Источник истины по типам: `src/core/types.ts`. Здесь показана только граница адаптера, `Document`, `ClipboardPayload`, `ConvertContext`, `Warning` и `ImageResolver` описаны там же.

- `plain` обязателен и это то, что реально попадает в `text/plain`: tool-блоки у vc.ru или читаемый текст без тегов у Дзена и Смартлаба. `html` заполняется только у площадок, которые принимают разметку.
- `forWhom` это форма для фразы `Копировать для ...` и уведомления, `title` и `icon` идут в меню.
- `convert` асинхронный: загрузка картинок на площадку останется асинхронной. Чтение файлов из хранилища делает обвязка до разбора, поэтому `parse` синхронный.
- Деградации и неразрешённые картинки пишутся в `ctx.warnings`. Пустой результат это не предупреждение: обвязка проверяет документ до конвертации.
- `Block` описан в `src/core/types.ts`. Новый тип блока обязателен во всех адаптерах, иначе тест инвариантов упадёт.

## Как добавить площадку

1. Создать `src/platforms/<id>.ts` и экспортировать объект `PlatformAdapter`.
2. Добавить адаптер в упорядоченный реестр `PLATFORMS` в `src/platforms/index.ts`. Меню и палитра строятся из него, отдельная регистрация не нужна.
3. Создать `test/<id>.test.ts` с golden-выходом и прогнать документ со всеми типами блоков через новый адаптер. Фикстуры площадки соберёт `make golden`: генератор берёт площадки из `PLATFORMS`.
4. Добавить id площадки в список ожидаемых в `test/platforms.test.ts`: этот тест фиксирует порядок меню и падает на новой площадке.
5. Добавить подсказку для площадки в `hintFor` в `web/main.ts`, если она нужна. Список площадок веб-конвертер берёт из `PLATFORMS` сам.
6. Выполнить `make check`. Разбор и реестр не меняются, регистрация живёт в реестре и тесте реестра.

## Раскладка

```text
src/
  main.ts                 плагин: загрузка, команды, событие меню
  plugin/menu.ts          подменю и плоский откат
  plugin/clipboard.ts     запись payload в буфер
  plugin/images.ts        чтение картинок из хранилища
  plugin/warning-summary.ts  короткая причина и группы предупреждений
  plugin/warning-modal.ts    модалка с подробностями предупреждений
  plugin/obsidian.d.ts    типы недокументированного API
  core/types.ts           Document, Block, ClipboardPayload, Warning
  core/parse.ts           Markdown в Document
  core/images.ts          цели вставок, data URI и ширина картинки
  core/image-size.ts      ширина по байтам png, gif, jpeg, webp и bmp
  core/html.ts            экранирование и снятие тегов
  core/lang.ts            определение языка блока кода
  platforms/index.ts      упорядоченный реестр площадок
  platforms/vcru.ts       Document в tool-блоки
  platforms/dzen.ts       Document в HTML для Дзена
  platforms/smartlab.ts   Document в HTML для Смартлаба
  platforms/shared/       общие рендеры списка, картинки и читаемого plain
web/
  index.html              шаблон страницы, стили и скрипт встраиваются при сборке
  styles.css              стили веб-конвертера
  main.ts                 интерфейс: ввод, картинки, площадки, блоки, payload, копирование
  convert.ts              связка parse и PLATFORMS для браузера
  images.ts               матчер выбранных картинок: путь, имя, неоднозначность
  sample.ts               встроенная star.png для режима примера
test/
  fixtures/               входные статьи и golden-выходы
dist/                     production-сборка main.js, manifest.json и styles.css, если он есть; в .gitignore
dist/dev/                 сгенерированный манифест naborschik-dev и симлинк main.js на ../main.js; в .gitignore
manifest.json             источник; копируется в dist, из него генерируется dist/dev/manifest.json
LICENSE                   текст лицензии MIT
release-please-config.json      настройка версии, changelog и тега
.release-please-manifest.json   последняя версия для release-please
CHANGELOG.md                    история релизов, ведёт release-please
```

Остальное в репозитории:

- `docs/` - процессы, решения и правило недокументированного API.
- `.scratch/` - спеки и заметки эпиков.
- `bin/` - CLI задач, проверки документации, чистоты ядра и версии, сборка golden, веб-конвертера и манифеста dev-плагина.
- `.github/workflows/` - CI и релиз в GitHub Actions.
- `.agents/` - скиллы и слэш-команды.

## Задачи

Задачи и эпики живут в GitHub Issues. Спеки остаются в `.scratch/<эпик>/spec.md`: эпик ссылается на файл, спека перечисляет задачи по номерам. Эпик это issue с метками `epic` и `epic:<feature>` и нативными подзадачами, задача это issue с метками `status:*`, `area:*` и `kind:*`.

```bash
make status
make status ARGS="--all"
make status ARGS="--area vc-converter"
make tasks ARGS="ready --area refactor"
make tasks ARGS="show 78"
make tasks-check
```

Правила и полный список команд: `docs/agents/issue-tracker.md`.

## Проверки

```bash
npm install
make docs-check
make core-check
make version-check
make lint
make test
make check
make hooks
```

`make test` гоняет тесты плагина и веб-сборки. `make core-check` проверяет, что ядро, адаптеры и веб-конвертер не импортируют Obsidian. `make version-check` сверяет версию в `package.json`, `package-lock.json` и `manifest.json`. `make lint` запускает recommended-набор `eslint-plugin-obsidianmd` на `src/`, `web/`, `test/` и корневых `package.json`, `manifest.json`, `LICENSE`; с `ARGS="src/core/parse.ts"` проверяется один файл. Запуск идёт с `--max-warnings 0`, поэтому предупреждения тоже валят цель. В `web/` отключено `prefer-active-doc` (там нет Obsidian), в тестах `no-floating-promises` (`node:test` сам ждёт промисы). `make check` собирает всё вместе: документацию, чистоту ядра, версию, типы, линтер, тесты и сборку; сеть и токен ему не нужны. `make hooks` ставит pre-commit с `make check`.

`docs-check` запрещает чеклисты и статусные таблицы в нарративных документах. Схему задач, ссылки и циклы блокировок проверяет `make tasks-check` через GitHub API. `make golden` пересобирает golden-фикстуры из `src/`: запускать после правки `article.md` или осознанного изменения выходов.

Почему для проверки типов и линтера закреплён TypeScript 6, а не 7: `docs/adr/0001-typescript-6-for-eslint.md`.

## Скиллы

Скиллы лежат в `.agents/skills/`, команды в `.agents/commands/`. Адаптер OpenCode это симлинк `.opencode/commands -> ../.agents/commands`, его создаёт одна команда после клонирования:

```bash
make agents
```

Источник и порядок обновления: `docs/skills/ADOPTION.md`.

## Лицензия

MIT. Полный текст в `LICENSE`.
