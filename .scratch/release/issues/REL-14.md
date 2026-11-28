---
id: REL-14
title: "Добавить GitHub artifact attestations для релиза"
status: doing
area: release
kind: chore
severity: P3
milestone: next
blocked_by: []
spec: .scratch/release/spec.md
updated: 2026-11-28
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
