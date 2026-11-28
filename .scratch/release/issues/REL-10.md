---
id: REL-10
title: "Типизировать значение в renderInlineToken без unsafe assignment"
status: done
area: release
kind: refactor
severity: P3
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
resolution: fixed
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

## Итог

Значение нестандартного токена разбирает `genericInlineText` с параметром `unknown`: `text` берётся только если это строка, иначе `raw`, иначе пустая строка. `any` больше не присваивается, `as any` и `eslint-disable` не понадобились.

Для нестроковых `text` (число, объект) поведение осознанно изменилось: раньше `String(value)` давал `"42"` или `"[object Object]"`, теперь берётся `raw` или пустая строка. У токенов marked и его расширений `text` это строка, поэтому разбор статей не меняется; случай зафиксирован тестом.

`renderInlineToken` экспортирован, чтобы тест вызвал ветку `default` напрямую: `parse` не принимает расширения marked и не может породить нестандартный токен. Тест проверяет и `escapeHtml` на запасном `raw`.

`make lint ARGS="src/core/parse.ts"`, `make test` и `make check` зелёные.
