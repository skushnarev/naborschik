---
id: REL-06
title: "Заменить document.createElement в web/main.ts"
status: todo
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

## Вне рамок

- `innerHTML` и статические стили: REL-04 и REL-05.
- `execCommand`: REL-08.
