---
id: REL-20
title: "Согласовать Modal.setTitle с minAppVersion"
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

Первый прогон `make lint` после REL-16 нашёл `obsidianmd/no-unsupported-api` в `src/plugin/warning-modal.ts:16`: `Modal.setTitle` появился в Obsidian 1.5.1, а в `manifest.json` стоит `minAppVersion: 1.5.0`. На минимальной версии модалка предупреждений может упасть при открытии. В ревью `0.1.6` этого замечания не было.

## Что сделать

- Выбрать один путь: поднять `minAppVersion` до `1.5.1` или оставить `1.5.0` и проверять `requireApiVersion("1.5.1")` с запасным заголовком без `setTitle`.
- Если поднимаем `minAppVersion`, обновить `manifest.json`, README и тест манифеста.
- Если оставляем `1.5.0`, добавить гард и проверить, что модалка открывается без `setTitle`.
- Прогнать `make lint ARGS="src/plugin/warning-modal.ts"`.

## Приёмка

- В выводе `make lint` по `src/plugin/warning-modal.ts` нет ошибки `no-unsupported-api`; предупреждение `prefer-create-el` из REL-07 может остаться и валить цель отдельно.
- Модалка предупреждений открывается на заявленной минимальной версии Obsidian.
- `make check` зелёный.
- Версия плагина не поднимается.

## Вне рамок

- Предупреждение `prefer-create-el` в той же строке 23: это REL-07.
- Другие правила каталога: REL-06..REL-11.
