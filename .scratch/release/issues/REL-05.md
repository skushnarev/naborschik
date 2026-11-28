---
id: REL-05
title: "Убрать статические стили в web/main.ts"
status: done
resolution: fixed
area: release
kind: refactor
severity: P1
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
---

## Проблема

Ревью каталога дало ошибку `obsidianmd/no-static-styles-assignment` в `web/main.ts:619-620`. Сканер считает, что стили заданы напрямую, а не через CSS-классы, `setCssProps` или `setCssStyles`. Это блокирует публикацию.

## Что сделать

- Заменить прямые `style.position` и `style.top` в `fallbackCopy` на CSS-класс в `web/styles.css` или на `setCssProps`/`setCssStyles`, если они доступны в браузерной сборке.
- Проверить, что скрытое поле для fallback-копирования не влияет на вёрстку.
- Прогнать `make check` и `make public`.

## Приёмка

- В `web/main.ts` нет прямых `style.*` присваиваний в строках 619-620.
- Сканер не даёт `no-static-styles-assignment`.
- `make check` зелёный.

## Решения

- Скрытое поле для запасного копирования получает класс `.copy-fallback` в `web/styles.css`: `position: fixed` и `top: -1000px`. Прямых `style.*` присваиваний в `fallbackCopy` больше нет.
- `setCssProps` и `setCssStyles` не используем: это API Obsidian, а веб-сборка работает в браузере без него. Класс в `styles.css` работает и в `make public`.
- Поле остаётся вне потока вёрстки, поэтому на страницу не влияет.

## Итог

- `web/main.ts` ставит `area.className = "copy-fallback"` вместо двух присваиваний стилей.
- `web/styles.css` описывает `.copy-fallback`.
- `test/web-safety.test.ts` падает на статическом присваивании `.style.<свойство> = "..."` в `web/*.ts`.
- `make check` и `make public` зелёные.

## Вне рамок

- `innerHTML`: REL-04.
- `createElement` и `execCommand`: REL-06 и REL-08.
