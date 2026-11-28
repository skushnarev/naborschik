---
id: REL-19
title: "Типизировать JSON в тестах без unsafe-правил"
status: done
area: release
kind: refactor
severity: P3
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
resolution: fixed
updated: 2026-11-28
---

## Проблема

Первый прогон `make lint` после REL-16 нашёл 20 ошибок `@typescript-eslint/no-unsafe-*` в тестах, которых не было в ревью `0.1.6`: `JSON.parse` и `require` возвращают `any`, значение сразу читается и передаётся дальше без сужения типа. Больше всего в `test/version.test.ts` (15), ещё по одной-две в `test/dzen.test.ts`, `test/smartlab.test.ts`, `test/vcru.test.ts` и `test/manifest.test.ts`.

## Что сделать

- Завести общий помощник чтения JSON в тестах: вернуть `unknown` и сузить до нужной формы перед использованием.
- Перевести на него чтение фикстур в `test/dzen.test.ts`, `test/smartlab.test.ts` и `test/vcru.test.ts`.
- Типизировать чтение `package.json` и `manifest.json` в `test/manifest.test.ts` и `test/version.test.ts`.
- Не менять проверяемое поведение и не глушить правила через `eslint-disable`.
- После правок прогнать `make lint ARGS="test/version.test.ts"` и остальные затронутые файлы.

## Приёмка

- `make lint` по перечисленным тестам не показывает `no-unsafe-assignment`, `no-unsafe-member-access`, `no-unsafe-call`, `no-unsafe-return` и `no-unsafe-argument`.
- Тесты и `make check` зелёные.
- Версия плагина не поднимается.

## Вне рамок

- `no-floating-promises` в тестах: правило отключено в `eslint.config.mjs`, потому что `node:test` сам дожидается промисов.
- Unsafe-правила в `src/`: это REL-10.

## Итог

Заведён `test/support/json.ts`: `readJson` возвращает `unknown`, `asRecord` и `stringField` сужают значение, `readCases` читает массив кейсов фикстуры в пару `markdown` и `expected`. Файл лежит вне маски `test/*.test.ts`, поэтому отдельным тестом не запускается. На помощник переведены `test/dzen.test.ts`, `test/smartlab.test.ts`, `test/vcru.test.ts`, `test/manifest.test.ts` и `test/version.test.ts`; `eslint-disable` и `as any` не понадобились.

`make lint` по шести файлам чистый, `make test` даёт 130 из 130, `make check` зелёный. Полный `make lint` остаётся красным только на `Modal.setTitle` в `src/plugin/warning-modal.ts`, это REL-20. Версия осталась `0.1.6`.

Ревью нашло дублирование чтения фикстур в трёх тестах: оно убрано в `readCases`, внутренние `asArray` и `asString` перестали экспортироваться. Находку про тип коммита отклонили: правка целиком в тестах, по `AGENTS.md` это `test`, а не `refactor`.
