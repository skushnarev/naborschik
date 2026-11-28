---
id: REL-15
title: "Выпустить 0.1.7 и повторить ревью каталога"
status: blocked
area: release
kind: chore
severity: P1
milestone: next
blocked_by: [human]
spec: .scratch/release/spec.md
updated: 2026-11-29
---

## Проблема

Ревью `0.1.6` / `ac07a41` завершилось `Failed`. Ошибки и предупреждения разобраны в REL-04..REL-14. Каталог проверяет только новый релиз или `Review branch`, поэтому после исправлений нужен релиз `0.1.7` и повторный прогон.

## Что сделать

- Дождаться закрытия REL-04..REL-14 и REL-18.
- Прогнать `make check`, `make public` и `make version-check`.
- Выпустить `0.1.7` через release-please: нужен `fix` или `feat`, `docs` и `chore` релиз не создают.
- Убедиться, что в релизе лежат `main.js`, `manifest.json` и, если появился, `styles.css`.
- В community.obsidian.md нажать `Check for new releases` или `Request review`.
- Прогнать `Review branch` по default branch перед публикацией.
- Записать результат ревью и остаток замечаний.
- Нажать `Publish`, когда ревью пройдено.

## Приёмка

- Релиз `0.1.7` опубликован с артефактами.
- Автоматическое ревью каталога пройдено или остаток замечаний записан отдельными задачами.
- Запись в каталоге опубликована.
- `make check` зелёный.

## Вне рамок

- Маркетинговые материалы.
- Следующие релизы после `0.1.7`.

## Итог

Релиз `0.1.7` выпущен: https://github.com/skushnarev/naborschik/releases/tag/0.1.7

- Тег `0.1.7` без префикса `v`, указывает на `c70ca62`. Релиз не черновик и не пререлиз.
- Ассеты: `main.js` (106826 байт, `c58688b6...`) и `manifest.json` (271 байт, `c2938b73...`, версия `0.1.7`). `styles.css` не появился, поэтому в релизе его нет.
- `gh attestation verify` для скачанных `main.js` и `manifest.json` с `-R skushnarev/naborschik` прошёл с кодом 0. Подпись собрана workflow `.github/workflows/release.yml@refs/heads/main` на коммите `c70ca62`, хеши скачанных файлов совпадают с аттестацией.
- Проверки до push: `make check` (134 теста), `make public` и `make version-check` зелёные на `0.1.6`.
- Прогоны для `90d060b`: «Проверки» 46191617255 и «Релиз» 46191617315, оба успешны.
- Release PR #3 `chore(main): release 0.1.7` смержен squash с удалением ветки, коммит `c70ca62`. Прогоны для него: «Проверки» 46191824090 и «Релиз» 46191824102, оба успешны.
- После мержа `make version-check ARGS="0.1.7"` на `main` зелёный: версия в `package.json`, `package-lock.json` и `manifest.json` совпадает с тегом.
- `dist/main.js` совпадает с ассетом релиза по SHA-256.

Человеку в community.obsidian.md: `Check for new releases`, затем `Request review`, `Review branch` по default branch и `Publish`, когда ревью пройдено. Ревью и публикацию агент выполнить не может.

Запись итога оставлена локальным коммитом и не отправлена в `origin`, чтобы не создавать release PR на `0.1.8`.
