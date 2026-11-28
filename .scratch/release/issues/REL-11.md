---
id: REL-11
title: "Убрать предупреждение this: void вокруг setSubmenu"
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

Ревью каталога дало предупреждение на `src/plugin/menu.ts:26`: метод `setSubmenu`, оторванный от объекта, может потерять `this`. Сейчас код сохраняет ссылку в `const setSubmenu` и вызывает через `setSubmenu.call(item)`, поэтому поведение верное, но сканер просит `this: void` или стрелочную функцию.

## Что сделать

- Переписать вызов без отрыва метода: `item.setSubmenu()` внутри проверки `typeof item.setSubmenu === "function"`.
- Если нужна именно сохранённая ссылка, добавить локальный тип с `this: void` и объяснить вызов через `call`.
- Сохранить откат на плоские пункты, когда `setSubmenu` недоступен.
- Проверить меню в Obsidian, где подменю поддерживается и где нет.
- После REL-16 прогнать `make lint ARGS="src/plugin/menu.ts"` и убедиться, что предупреждение `this: void` ушло.
- Прогнать `make check`.

## Приёмка

- Предупреждение `this: void` ушло.
- `make lint` по `src/plugin/menu.ts` не показывает это предупреждение.
- Подменю и откат на плоские пункты работают как раньше.
- `make check` зелёный.

## Вне рамок

- Незадокументированное API `setSubmenu`: правило в `docs/obsidian-api.md` не меняется.
