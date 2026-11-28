---
id: REL-08
title: "Убрать устаревший execCommand в web/main.ts"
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

Ревью каталога дало рекомендацию: `document.execCommand("copy")` в `web/main.ts:626` устарел. Сейчас это запасной путь `fallbackCopy`, когда нет `navigator.clipboard`. Работает, но сканер просит современный способ.

## Что сделать

- Решить, нужен ли запасной путь: `navigator.clipboard` есть во всех целевых браузерах.
- Если запасной путь нужен, оставить `execCommand` и записать причину и условие отказа.
- Если не нужен, убрать `fallbackCopy` и оставить понятное сообщение, когда буфер недоступен.
- Проверить копирование в веб-конвертере: rich-вставка, обычный текст и отказ буфера.
- После REL-16 прогнать `make lint ARGS="web/main.ts"` и проверить, есть ли отдельное правило на `execCommand`; если правила нет, проверка остаётся ручной.
- Прогнать `make check` и `make public`.

## Приёмка

- Рекомендация закрыта: `execCommand` убран или решение оставлено с обоснованием.
- Копирование в веб-конвертере работает как раньше.
- `make lint` по `web/main.ts` не даёт новых замечаний, а `execCommand` убран или обоснован.
- `make check` зелёный.

## Вне рамок

- Запись в буфер в плагине: `src/plugin/clipboard.ts`.
- `innerHTML`, стили и `createElement` в `web/main.ts`: REL-04, REL-05 и REL-06.
