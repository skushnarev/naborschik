---
id: REL-14
title: "Добавить GitHub artifact attestations для релиза"
status: done
area: release
kind: chore
severity: P3
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
resolution: fixed
---

## Проблема

Ревью каталога дало рекомендацию: у артефактов релиза нет GitHub artifact attestations. Пользователь не может криптографически проверить, что `main.js` собран из этого репозитория, хотя build verification проходит.

## Что сделать

- Добавить в `.github/workflows/release.yml` шаг `actions/attest-build-provenance` для `dist/main.js` и `dist/manifest.json`.
- Выдать workflow права `id-token: write` и `attestations: write`.
- Проверить, что аттестация создаётся на релизном теге, а не на каждом push.
- Описать в README, как проверить артефакт через `gh attestation verify`.
- Проверить на тестовом релизе или в ветке, что шаг не ломает публикацию.

## Приёмка

- Релизный workflow создаёт attestations для `main.js` и `manifest.json`.
- В README есть команда проверки.
- Обычный релиз не ломается.
- `make check` зелёный.

## Вне рамок

- Подпись кода и нотаризация.
- Аттестации для `public/index.html`.

## Итог

В `.github/workflows/release.yml` у job `artifacts` появились права `id-token: write` и `attestations: write`, а перед загрузкой ассетов идёт шаг `actions/attest-build-provenance@v4` с `subject-path` из `dist/main.js` и `dist/manifest.json`. Шаг живёт в job с условием `release_created`, поэтому на обычном push в `main` не запускается: аттестация создаётся только в прогоне, где release-please выпустил релиз. Права минимальны: `contents: write` уже был нужен для `gh release upload`, `artifact-metadata: write` без `push-to-registry` не нужен. Версия `v4` актуальна: с неё `attest-build-provenance` это обёртка над `actions/attest`, который GitHub советует для новых внедрений; задача называет отдельное действие, поэтому оставлено оно.

В README добавлены английский абзац в верхнем блоке и русский в разделе «Релиз»: скачанные `main.js` и `manifest.json` проверяются командой `gh attestation verify <файл> -R skushnarev/naborschik`, нужен установленный `gh` и вход через `gh auth login`. Проверка идёт по SHA-256 файла, поэтому путь `dist/main.js` в аттестации не мешает проверке скачанного `main.js`.

Проверки: YAML разбирается через `python3` с `yaml.safe_load`, `make docs-check` и `make check` зелёные. Живой релиз не запускался: его проверяет REL-15, потому что тег и ассеты создаёт release-please.

Ревью нашло три настоящие неточности и они исправлены: английская фраза про «артефакты релиза» обещала аттестацию и `styles.css`, который workflow загружает, но не подписывает, поэтому названы два конкретных файла; формулировка про `release_created` уточнена до «прогона, где release-please выпустил релиз», потому что push тега workflow не запускает; в README добавлено, что `gh` должен быть авторизован. Отклонены: претензия к одному коммиту с workflow и README (постановка требует одну задачу и один коммит, а команда проверки входит в приёмку), расхождение `kind: chore` с типом `ci` (в `AGENTS.md` прямо сказано, что CI это `ci`, а `kind` задачи задавался при планировании эпика), перенос аттестации после загрузки (намеренно наоборот: в релиз не должны попасть неподписанные файлы), дублирование списка ассетов (у шагов разные наборы: загрузка добавляет необязательный `styles.css`) и имя шага «Аттестовать артефакты».
