---
id: REL-28
title: "Убрать прямые document.createElement в веб-конвертере"
status: done
area: release
kind: refactor
severity: P2
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-29
resolution: fixed
---

## Проблема

Ревью каталога `0.1.7` дало предупреждение `obsidianmd/prefer-create-el` на `web/main.ts` (28 вызовов `document.createElement`) и `web/preview.ts:21,45` (`createDocumentFragment` и `createElement`). Правило написано для кода плагина Obsidian, а `web/` это обычный браузерный конвертер, где `createEl` не существует. REL-06 и REL-21 отключили правило для `web/**` в `eslint.config.mjs`, но сканер каталога запускает свою конфигурацию и эту настройку не читает.

У правила есть официальный обход: код внутри реализации помощника с именем `createEl`, `createDiv`, `createSpan`, `createSvg` или `createFragment` не репортится. Значит, прямые вызовы можно спрятать в локальный помощник, не имитируя Obsidian API.

## Что сделать

- Завести в `web/` модуль с помощниками `createEl(tag)` и `createFragment()`, внутри которых остаются `document.createElement` и `document.createDocumentFragment`. Имена важны: правило исключает тела функций с такими именами.
- Перевести на помощники 28 вызовов в `web/main.ts` и оба вызова в `web/preview.ts`. Поведение не менять.
- Проверить, можно ли снова включить `obsidianmd/prefer-create-el` для `web/**/*.ts` в `eslint.config.mjs`. Если после перевода правило всё ещё ругается на `createEl("div")`, добавить помощники `createDiv` и `createSpan` или оставить отключение с записанной причиной.
- Прогнать `make lint`, `make test`, `make check` и `make public`.
- После релиза `0.1.8` попросить человека пересканировать каталог и убедиться, что предупреждение ушло.

## Приёмка

- В `web/` нет прямых `document.createElement` и `document.createDocumentFragment` вне тела помощников.
- `make lint` зелёный; если правило для `web/` включено, оно не показывает `prefer-create-el`.
- Выход веб-конвертера не изменился, тесты и `make public` зелёные.
- После `0.1.8` в кабинете каталога нет предупреждения `prefer-create-el`.

## Вне рамок

- DOM в плагине `src/`: REL-06 и REL-07.
- Английский README: REL-29.

## Итог

В `web/dom.ts` появились помощники `createEl`, `createDiv`, `createSpan` и `createFragment`. Прямые `document.createElement` и `document.createDocumentFragment` остались только в их телах: по официальному обходу правила `obsidianmd/prefer-create-el` функции с такими именами не репортятся. Все 28 вызовов в `web/main.ts` и оба в `web/preview.ts` переведены на помощники, поведение не изменилось: golden статьи прежний, шаблон и стили собранной страницы совпадают.

Правило `obsidianmd/prefer-create-el` снова включено для `web/**/*.ts`: отключение из REL-06 убрано из `eslint.config.mjs`, причина записана комментарием. Правило действительно работает: `eslint --print-config web/main.ts` даёт `[1]`, пробный прямой вызов в `web/` даёт предупреждение, а `make lint` на текущем коде чистый. `createDiv` и `createSpan` понадобились из-за вызовов вне помощников: там правило просит их вместо `createEl("div")` и `createEl("span")`. `prefer-active-doc` для `web/` остаётся отключённым, это по-прежнему браузерный код без Obsidian.

Тест `test/web-safety.test.ts` проверяет, что прямое создание DOM есть только в `web/dom.ts`, и использует общий помощник `webSources()` вместо трёх копий обвязки. Проверки: `make lint`, `make test` (135 тестов), `make check` и `make public` зелёные.

Осталось внешнее: после релиза `0.1.8` человек пересканирует каталог и убедится, что предупреждение `prefer-create-el` ушло.
