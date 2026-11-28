---
id: REL-06
title: "Принять prefer-create-el в веб-конвертере"
status: done
resolution: accepted
area: release
kind: refactor
severity: P2
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
---

## Проблема

Ревью каталога дало предупреждение `obsidianmd/prefer-create-el` в `web/main.ts`: строки 109, 248, 252, 256, 260, 297, 374, 382, 385, 388, 393, 400, 412, 421, 423, 431, 437, 439, 446, 447, 448, 451, 462, 464, 466, 481, 490, 530, 616. `createEl` это API Obsidian, в отдельном веб-конвертере его нет, поэтому предупреждение может быть ложным.

## Что сделать

- Решить, как убрать предупреждение: локальный помощник `createEl` в `web/`, общий хелпер поверх `document.createElement` или осознанно принять предупреждение и записать причину.
- Если делаем помощник, перевести все перечисленные места и проверить, что поведение не изменилось.
- После REL-16 прогнать `make lint ARGS="web/main.ts"` и убедиться, что `obsidianmd/prefer-create-el` в этом файле ушло.
- Прогнать `make check` и `make public`.

## Приёмка

- Решение записано, предупреждение убрано или явно принято.
- `make lint` по `web/main.ts` не показывает `prefer-create-el` для этих мест, если решили убрать предупреждение.
- `make check` зелёный.

## Решения

- `document.createElement` в веб-конвертере оставлен: это обычный браузерный код, а `createEl`, `createDiv` и `createSpan` это DOM-помощники Obsidian, которых в браузере нет. `make core-check` отдельно требует, чтобы `web/` не импортировал `obsidian`.
- Правило `obsidianmd/prefer-create-el` отключено для `web/**/*.ts` в `eslint.config.mjs` рядом с уже отключённым `prefer-active-doc`, причина записана комментарием.
- Inline `eslint-disable` не подходит: `eslint-comments/no-restricted-disable` в конфиге плагина запрещает отключать правила `obsidianmd/*` построчно.
- Отключение действует на весь `web/`, а не на один файл: правило неприменимо ко всему веб-конвертеру. Замечания `prefer-create-el` в `web/preview.ts` из REL-21 закрываются этим же решением.

## Итог

- `eslint web/main.ts web/preview.ts` больше не показывает `prefer-create-el`, остаётся только `execCommand` из REL-08.
- `make lint` по `web/main.ts` остаётся красным до REL-08 из-за `execCommand`, это вне рамок задачи.
- `make check` и `make public` зелёные.

## Вне рамок

- `innerHTML` и статические стили: REL-04 и REL-05.
- `execCommand`: REL-08.
