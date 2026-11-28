# Спека: релизы, версии и установка из интернета

> **Дата:** 2026-11-27
> **Основа:** `AGENTS.md`, `PLAN.md`, `manifest.json`, `esbuild.config.mjs`.
> **Связанное:** `.scratch/plugin-mvp/`, `README.md`.

## Проблема

Релизный путь уже работает: GitHub Actions собирает `dist/`, release-please ведёт версию и тег, релиз `0.1.6` отдаёт `main.js` и `manifest.json`. Но README описывает только `make plugin-link` для автора. Другой человек не понимает, откуда скачать файлы, куда их положить и как включить плагин. В каталоге Community плагина нет, `LICENSE` отсутствует.

Версия живёт в трёх файлах: `package.json`, `package-lock.json` и `manifest.json`. Раньше `make bump` поднимал патч вручную после каждой задачи. Для релиза этого мало: Obsidian читает версию из `manifest.json`, тег релиза должен с ней совпадать, а история изменений нигде не собирается. Коммиты уже идут по Conventional Commits, значит changelog можно строить автоматически.

## Решение

Сделать GitHub единственным местом, откуда плагин ставят другие люди. На каждый релиз GitHub Actions собирает `dist/`, проверяет, что версия в манифесте совпадает с тегом, и прикрепляет к релизу `main.js` и `manifest.json`. Установка описывается двумя путями: скачать файлы из релиза вручную или поставить через BRAT. Подача в каталог Community идёт через community.obsidian.md: заявка, автоматическое ревью и исправление замечаний. Для каталога нужны `README.md`, `LICENSE` и корректный `manifest.json`; `versions.json` текущими требованиями не требуется.

Текущий репозиторий `skushnarev/naborschik` публичный, отдельный релизный не заводим. В `REL-01` релиз запускается по push тега без префикса `v`: workflow сам создаёт GitHub Release и прикладывает `main.js` и `manifest.json`. `REL-02` заменяет этот запуск на release-please: тег и релиз создаёт он, а workflow только собирает и прикладывает артефакты. `LICENSE` добавляется в REL-03: до этого репозиторий публичный, но не open source.

Версию и changelog ведёт release-please: он делает release PR, обновляет версию и `CHANGELOG.md` и ставит тег. commit-and-tag-version не выбран: release-please даёт release PR и changelog на GitHub. `REL-02` переводит на него весь релизный путь и убирает `make bump`.

release-please сам создаёт GitHub Release и тег, поэтому отдельный workflow на `release: published` не сработает: события, созданные `GITHUB_TOKEN`, не запускают другие workflow. Сборка и загрузка `main.js` и `manifest.json` идут в том же workflow, по условию `release_created`. Тег без префикса `v`.

## Что входит

- Workflow проверок на push и pull request.
- Workflow релиза через release-please: release PR, тег, GitHub Release, сборка и артефакты.
- Версия обновляется release-please в `package.json`, `package-lock.json` и `manifest.json`; `make version-check` проверяет согласованность и тег.
- `CHANGELOG.md` из Conventional Commits.
- Инструкция установки из релиза и через BRAT.
- `LICENSE` и подача в каталог Community через community.obsidian.md.
- Локальный прогон механических правил каталога Obsidian до коммита.

## Что не входит

- Публикация через API площадок.
- Автоматическая публикация в каталог Obsidian без ручной подачи.
- Подпись сборки, нотаризация и магазины приложений.
- Изменение кода плагина, разбора и адаптеров.
- Секреты и токены в репозитории.

## Задачи

- `REL-01` - релизный workflow GitHub Actions и артефакты.
- `REL-02` - release-please, версия и changelog.
- `REL-03` - установка из релиза, BRAT, `LICENSE` и подача в каталог Community.
- `REL-04` - unsafe `innerHTML` в `web/main.ts`.
- `REL-05` - статические стили в `web/main.ts`.
- `REL-06` - `document.createElement` в `web/main.ts`.
- `REL-07` - предупреждение `createElement` в `src/plugin/warning-modal.ts`.
- `REL-08` - устаревший `execCommand` в `web/main.ts`.
- `REL-09` - лишнее экранирование в `src/core/parse.ts`.
- `REL-10` - unsafe assignment в `src/core/parse.ts`.
- `REL-11` - предупреждение `this: void` вокруг `setSubmenu`.
- `REL-12` - английское описание в README.
- `REL-13` - доступ к буферу и приватность в README.
- `REL-14` - GitHub artifact attestations.
- `REL-15` - релиз `0.1.7` и повторное ревью каталога.
- `REL-16` - локальный линтер правил каталога Obsidian.
- `REL-17` - закрепить TypeScript 6 ради линтера.
- `REL-18` - включить `make lint` в `make check` после правок.
- `REL-19` - типизировать JSON в тестах без unsafe-правил.
- `REL-20` - согласовать `Modal.setTitle` с `minAppVersion`.
- `REL-21` - убрать `prefer-create-el` в `web/preview.ts`.

`REL-01` даёт CI и релиз по тегу. `REL-02` заменяет ручной бамп и тег на release-please. `REL-03` идёт после обоих, потому что описывает уже работающий релиз.

Ревью `0.1.6` завершилось `Failed`, поэтому замечания разобраны по одной задаче на пункт: ошибки `innerHTML` и стилей в `web/main.ts` это REL-04 и REL-05, предупреждения в `src/` это REL-07, REL-09, REL-10 и REL-11, рекомендации по README, буферу и attestations это REL-12, REL-13 и REL-14. `REL-06` и `REL-08` закрывают остальные предупреждения веб-конвертера. `REL-15` выпускает `0.1.7` и повторяет ревью, когда закрыты REL-04..REL-14. `REL-16` ставит `eslint-plugin-obsidianmd` и цель `make lint`, чтобы те же механические замечания ловились локально до релиза. `REL-17` закрепляет TypeScript 6: на нативном TS 7 линтер не запускается, потому что ему нужен JavaScript API компилятора. `REL-18` добавляет линт в `make check`, когда известные замечания закрыты, чтобы CI не был красным во время правок. Первый прогон REL-16 нашёл три новых замечания, которых не было в ревью: unsafe-типы JSON в тестах (REL-19), `Modal.setTitle` новее минимальной версии Obsidian (REL-20) и `prefer-create-el` в `web/preview.ts` (REL-21).

## Критерий готовности

- Push в main прогоняет `make check`.
- `make check` повторяет механические правила каталога Obsidian.
- Релиз собирается на GitHub и отдаёт `main.js` и `manifest.json`.
- Версия в `manifest.json` совпадает с тегом и `package.json`.
- `CHANGELOG.md` собирается из коммитов без ручного переписывания.
- README объясняет установку из релиза и через BRAT.
- `LICENSE` лежит в корне, лицензия указана в README.
- Плагин подан в каталог Community и прошёл автоматическое ревью.
