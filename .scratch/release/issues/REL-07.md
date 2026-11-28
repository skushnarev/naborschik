---
id: REL-07
title: "Разобрать предупреждение createElement в warning-modal.ts"
status: todo
area: release
kind: bug
severity: P2
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
---

## Проблема

Ревью каталога дало предупреждение `obsidianmd/prefer-create-el` на `src/plugin/warning-modal.ts:23`. В исходнике в этой строке стоит `item.createEl("div", ...)`, а не `document.createElement`, поэтому предупреждение похоже на ложное: сканер мог смотреть на собранный `main.js` или на карту исходников.

## Заметка REL-16

`make lint ARGS="src/plugin/warning-modal.ts"` воспроизводит предупреждение на текущем `HEAD`: правило `prefer-create-el` считает `createEl("div")` устаревшей формой и предлагает `createDiv()`. Предпосылка о бандле и sourcemap не подтвердилась, предупреждение настоящее. Проверку на коммите ревью `ac07a41` всё равно стоит сделать при взятии задачи.

## Что сделать

- Воспроизвести предупреждение на текущем `HEAD` и на коммите ревью `ac07a41`.
- Проверить, откуда сканер берёт строку 23: исходник, бандл или sourcemap.
- Если это ложное срабатывание, записать причину и оставить код как есть.
- Если предупреждение настоящее, заменить `document.createElement` на `createEl` в плагине и проверить остальные места в `src/`.
- После REL-16 прогнать `make lint ARGS="src/plugin/warning-modal.ts"` и проверить, воспроизводится ли предупреждение локально.
- Прогнать `make check`.

## Приёмка

- Причина предупреждения названа.
- В `src/` нет `document.createElement`, либо ложное срабатывание задокументировано.
- `make lint` по `src/plugin/warning-modal.ts` подтверждает ложное срабатывание или показывает реальное место.
- `make check` зелёный.

## Вне рамок

- `document.createElement` в `web/main.ts`: это REL-06, у веб-конвертера нет API Obsidian.
- `innerHTML` и статические стили: REL-04 и REL-05.
