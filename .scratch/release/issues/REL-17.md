---
id: REL-17
title: "Закрепить TypeScript 6 ради линтера"
status: done
resolution: fixed
area: release
kind: chore
severity: P2
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
---

## Проблема

`typescript-eslint` 8 и `eslint-plugin-obsidianmd` работают через JavaScript API компилятора. `typescript@7` это нативная переписка на Go: в пакете нет `createProgram` и других API, только `tsc`. Поэтому линтер на TS 7 не запускается, а без проверки типов часть правил каталога пропадает.

## Что сделать

- Закрепить `typescript@~6.0.2` в `devDependencies`.
- Проверить, что `tsc --noEmit` и сборка esbuild работают на TS 6.
- Записать решение и причину в ADR.

## Приёмка

- В `package.json` и `package-lock.json` закреплён TS 6.
- `require("typescript").createProgram` доступен.
- `make check` зелёный.
- Решение записано в `docs/adr/0001-typescript-6-for-eslint.md` и связано с README.

## Итог

- `typescript` закреплён на `~6.0.2`, установился `6.0.3`.
- `make check` зелёный: 129 тестов, типы и сборка проходят.
- Причина, альтернативы и последствия записаны в ADR-0001, ссылка добавлена в README.
- Версия плагина не менялась.

## Вне рамок

- Установка ESLint и `make lint`: это REL-16.
