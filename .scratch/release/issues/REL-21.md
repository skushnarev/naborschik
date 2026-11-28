---
id: REL-21
title: "Убрать prefer-create-el в web/preview.ts"
status: done
resolution: duplicate
area: release
kind: refactor
severity: P3
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
---

## Проблема

Первый прогон `make lint` после REL-16 нашёл два предупреждения `obsidianmd/prefer-create-el` в `web/preview.ts`, которых не было в ревью `0.1.6`: `document.createDocumentFragment()` в строке 21 и `document.createElement(tag)` в строке 45. Это тот же класс замечаний, что REL-06, но другой файл.

## Что сделать

- Принять то же решение, что в REL-06: локальный помощник в `web/` или исключение правила в `eslint.config.mjs` с записанной причиной. Inline `eslint-disable` для `obsidianmd/*` запрещён конфигом, поэтому принятое предупреждение оформляется только настройкой конфига.
- Если делаем помощник, перевести оба места и проверить, что очистка HTML в предпросмотре не изменилась.
- После REL-16 прогнать `make lint ARGS="web/preview.ts"`.

## Приёмка

- Решение совпадает с REL-06 и записано.
- `make lint` по `web/preview.ts` не показывает `prefer-create-el` либо правило отключено для файла в `eslint.config.mjs` с объяснением.
- Предпросмотр блоков, ссылок и текста работает как раньше.
- `make check` и `make public` зелёные.

## Итог

- Закрыто как duplicate: REL-06 отключил `prefer-create-el` для `web/**/*.ts`, поэтому оба места в `web/preview.ts` больше не дают предупреждения.

## Вне рамок

- `document.createElement` в `web/main.ts`: это REL-06.
- `execCommand` и `prefer-active-doc`: REL-08 и правило, отключённое для `web/` в `eslint.config.mjs`.
