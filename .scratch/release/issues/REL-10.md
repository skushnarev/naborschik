---
id: REL-10
title: "Типизировать значение в renderInlineToken без unsafe assignment"
status: todo
area: release
kind: refactor
severity: P3
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
---

## Проблема

Ревью каталога дало предупреждение `@typescript-eslint/no-unsafe-assignment` на `src/core/parse.ts:332`: `generic.text` и `generic.raw` имеют тип `any`, значение попадает в `value` без проверки. Сейчас дальше идёт `String(value)`, поэтому падения нет, но тип небезопасен.

## Что сделать

- Сузить тип `generic.text` и `generic.raw` до `unknown` или `string | undefined` перед использованием.
- Заменить присваивание на явную проверку и приведение, например через `typeof value === "string"`.
- Проверить, что фолбэк на `raw` и пустую строку сохранён.
- Добавить тест на нестандартный токен, если такого нет.
- После REL-16 прогнать `make lint ARGS="src/core/parse.ts"` и убедиться, что `no-unsafe-assignment` ушло.
- Прогнать `make check`.

## Приёмка

- В `src/core/parse.ts` нет `no-unsafe-assignment` в этом месте.
- `make lint` по `src/core/parse.ts` не показывает `no-unsafe-assignment` в этом месте.
- Разбор нестандартных токенов не меняется.
- `make check` зелёный.

## Вне рамок

- Лишнее экранирование в `src/core/parse.ts:160`: REL-09.
