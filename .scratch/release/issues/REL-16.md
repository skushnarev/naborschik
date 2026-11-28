---
id: REL-16
title: "Поставить локальный линтер правил каталога Obsidian"
status: done
resolution: fixed
area: release
kind: chore
severity: P2
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
---

## Проблема

Ревью `0.1.6` пришло из каталога Community, а локально проверяются только типы, тесты и сборка. `make check` не запускает правила Obsidian, поэтому замечания REL-04..REL-14 всплывают только на ревью: после релиза и ожидания.

Официальный набор правил живёт в `eslint-plugin-obsidianmd` (npm, организация obsidianmd, версия 0.6.0). Recommended-конфиг включает ESLint core, typescript-eslint с проверкой типов и правила Obsidian: `innerHTML`, `console.log`, `detach-leaves`, гарды `Platform` и другие. `obsidian-plugin-validator` (1.0.7) оборачивает проверку манифеста и тот же ESLint, но тянет старую версию плагина `^0.4.2` и ждёт `versions.json`, которого в проекте нет. Как основной инструмент он не подходит.

Утверждения из переписки про `oplint` и `obsidian-check` не подтвердились: в npm таких пакетов нет, оба запроса отдают 404.

## Предпосылка

- TypeScript 6 закреплён отдельной задачей REL-17, причина в `docs/adr/0001-typescript-6-for-eslint.md`.

## Что сделать

- Добавить devDependencies: `eslint`, `eslint-plugin-obsidianmd`, `typescript-eslint`. Версии согласовать с peer-требованиями: ESLint 9.19 или новее, typescript-eslint 8.35.1 или новее.
- Добавить `eslint.config.mjs` с `obsidianmd.configs.recommended` и `parserOptions.projectService`. Игнорировать `node_modules`, `dist`, `public`, `main.js`, `esbuild.config.mjs` и `bin/`: это сборка и Node-скрипты вне tsconfig.
- Линтить `src/`, `web/`, `test/` и корневые `package.json`, `manifest.json`, `LICENSE`. Ревью каталога нашло замечания и в `web/`, поэтому ограничение только `src/` не даёт паритета.
- Добавить цель `make lint` отдельно от `make check`, с необязательным `ARGS` для одного файла: `make lint ARGS="src/core/parse.ts"`. Включение в общие проверки это REL-18.
- Прогнать линтер на текущем дереве и сверить находки с REL-04..REL-14. Новые замечания завести отдельными задачами, уже известные не дублировать.
- Описать `make lint` в `AGENTS.md` и `README.md`, если там перечислены проверки.
- Прогнать `make check` и `make public`.

## Приёмка

- `make lint` запускает recommended-набор `eslint-plugin-obsidianmd` на `src/`, `web/`, `test/` и корневых файлах.
- `make lint ARGS="путь"` проверяет один файл, чтобы задача могла подтвердить своё замечание, не дожидаясь остальных.
- `make lint` работает отдельно и не меняет поведение `make check` до REL-18.
- Находки совпадают с замечаниями ревью `0.1.6` или расхождения объяснены.
- `make typecheck`, `make test`, `make build` и `make public` работают как раньше.
- Версия плагина не поднимается.
- `AGENTS.md` и `README.md` не расходятся с `Makefile`.

## Вне рамок

- Исправление самих замечаний: это REL-04..REL-14.
- `obsidian-plugin-validator` в `make check`: старый набор правил, проверка `versions.json` и лишняя сетевая установка.
- `oplint` и `obsidian-check`: пакетов нет в npm.
- Правила сверх recommended, ручная проверка дизайна, безопасности и приватности.
- Включение линта в `make check`: это REL-18.
- Релиз `0.1.7` и повторное ревью: это REL-15.

## Итог

- Добавлены `eslint@^9.39.5`, `eslint-plugin-obsidianmd@^0.6.0` и `typescript-eslint@^8.74.0`. ESLint 10 не берём: у трёх пакетов плагина нет объявленной поддержки, npm печатает `ERESOLVE` и `npm ls` показывает `invalid`.
- `eslint.config.mjs` включает `obsidianmd.configs.recommended` и `parserOptions.projectService`, игнорирует `node_modules`, `dist`, `public`, `main.js`, `esbuild.config.mjs` и `bin/`.
- `make lint` линтит `src/`, `web/`, `test/` и корневые `package.json`, `manifest.json`, `LICENSE`. `make lint ARGS="src/core/parse.ts"` проверяет один файл. В `make check` цель не входит.
- Для `test/**` отключён `@typescript-eslint/no-floating-promises`: `node:test` сам дожидается промисов из `test()`, первый прогон давал 129 таких ошибок без пользы.
- Для `web/**` отключён `obsidianmd/prefer-active-doc`: веб-конвертер работает в обычном браузере, `activeDocument` в нём нет. Это объясняет 13 предупреждений первого прогона. Исключения записаны в `AGENTS.md` и `README.md`.
- Первый прогон дал 199 проблем. После настройки осталось 57: 24 ошибки и 33 предупреждения. `make lint` запускается с `--max-warnings 0`, поэтому предупреждения тоже валят цель.
- Находки совпали с ревью: `no-useless-escape` и `no-unsafe-assignment` в `src/core/parse.ts` (REL-09, REL-10), `unbound-method` в `src/plugin/menu.ts` (REL-11), `prefer-create-el` в `src/plugin/warning-modal.ts` и `web/main.ts` (REL-07, REL-06), `no-deprecated` на `execCommand` (REL-08). REL-04 и REL-05 уже закрыты, поэтому их замечаний в текущем дереве нет.
- Новые замечания заведены отдельно: REL-19 (unsafe-типы JSON в тестах, 20 ошибок), REL-20 (`Modal.setTitle` требует 1.5.1 при `minAppVersion` 1.5.0), REL-21 (`prefer-create-el` в `web/preview.ts`).
- `make check` зелёный: 129 тестов, типы и сборка проходят. `make public` собирает страницу. Версия плагина не менялась.
