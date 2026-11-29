---
id: REL-30
title: "Согласовать README и AGENTS.md про релизы на chore и docs"
status: todo
area: release
kind: docs
severity: P3
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-29
---

## Проблема

`README.md` в разделе Release и `README.ru.md` в разделе «Релиз» говорят, что `chore`, `docs`, `test`, `build` и `ci` не создают релиз. `AGENTS.md` в разделе «Коммиты» говорит обратное: эти типы скрыты из `CHANGELOG.md`, но release-please всё равно поднимает патч на любом коммите после релиза. `release-please-config.json` убирает их только из changelog (`hidden: true`), а версию release-please считает по коммитам. Два документа противоречат друг другу, и читатель README не понимает, появится ли релиз после коммита с документацией. Расхождение было до REL-29: новая английская версия перенесла формулировку дословно.

## Что сделать

- Проверить по истории релизов и настройке release-please, создаёт ли коммит только с `docs` или `chore` новый релиз.
- Привести раздел Release в `README.md` и `README.ru.md` к фактическому поведению и согласовать с `AGENTS.md`.
- Не дублировать формулировку `AGENTS.md` дословно: README описывает поведение, `AGENTS.md` правило для автора коммита.

## Приёмка

- `README.md`, `README.ru.md` и `AGENTS.md` одинаково отвечают, какие типы коммитов создают релиз.
- В README нет утверждения, что `chore` и `docs` релиз не создают, если это не так.
- `make docs-check` и `make check` зелёные.

## Вне рамок

- Смена `changelog-sections` и поведения release-please.
- Перевыпуск прошлых релизов.
