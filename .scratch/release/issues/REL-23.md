---
id: REL-23
title: "Не терять текст нестандартного токена с пустым tokens"
status: done
area: release
kind: bug
severity: P3
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
resolution: fixed
---

## Проблема

В ветке `default` у `renderInlineToken` (`src/core/parse.ts`) стоит `if (generic.tokens) return renderInline(generic.tokens, state)`. Пустой массив это truthy, поэтому нестандартный токен с `tokens: []` и заполненным `text` или `raw` отдаёт пустую строку, и текст теряется. Расширения marked часто возвращают токен именно с пустым `tokens`.

Сейчас дефект спящий: `parse` не принимает расширения marked и сам такие токены не порождает. Но REL-10 уже вынес разбор такого токена в отдельную функцию и покрыл его тестом, поэтому дыру видно.

## Что сделать

- Проверять не truthy, а длину: `if (generic.tokens?.length)`.
- Добавить в `test/parse.test.ts` случай с `{ type: "custom", text: "метка", tokens: [] }` и убедиться, что возвращается текст, а не пустая строка.
- Прогнать `make lint ARGS="src/core/parse.ts"`, `make test` и `make check`.

## Приёмка

- Нестандартный токен с пустым `tokens` отдаёт `text`, затем `raw`, затем пустую строку.
- Тест на пустой `tokens` есть и падает без исправления.
- `make check` зелёный.

## Вне рамок

- Типизация значения токена: REL-10.
- Поддержка расширений marked в `parse`: отдельная задача, если понадобится.

## Итог

Ветка `default` у `renderInlineToken` проверяет длину: `if (generic.tokens?.length)`. Пустой `tokens` больше не перекрывает `text` и `raw`, поведение для непустого `tokens` прежнее. Тесты разделены на три случая: цепочка `text` → `raw` → пустая строка, пустой `tokens` и непустой `tokens`. Golden не менялся.
