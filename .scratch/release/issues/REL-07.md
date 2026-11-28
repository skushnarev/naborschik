---
id: REL-07
title: "Разобрать предупреждение createElement в warning-modal.ts"
status: done
resolution: fixed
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

## Итог

- Предупреждение воспроизведено на текущем `HEAD` и на коммите ревью `ac07a41`: там в строке 23 тоже стоит `item.createEl("div", ...)`.
- Сканер берёт строку из исходника: `make lint ARGS="src/plugin/warning-modal.ts"` передаёт eslint сам файл, `dist/main.js` и карту исходников он не читает. Бандл и sourcemap ни при чём.
- Причина не в `document.createElement`: правило `prefer-create-el` считает устаревшей формой `createEl` с тегами, у которых есть отдельный помощник, и просит `createDiv`.
- `src/plugin/warning-modal.ts` переведён на `item.createDiv({ text: group.detail })`. В `src/` остались только `createEl("a")`, `createEl("ul")`, `createEl("li")` и `createEl("strong")`, для них помощников нет.
- `make lint ARGS="src/plugin/warning-modal.ts"` больше не показывает `prefer-create-el`; остался только `no-unsupported-api` на `Modal.setTitle`, это REL-20.
- `make check` зелёный: типы, 129 тестов и сборка `dist/` проходят. Версия плагина не менялась.
