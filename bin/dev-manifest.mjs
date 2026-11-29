#!/usr/bin/env node
// Собирает манифест dev-плагина из корневого manifest.json.
//
// Запуск: node bin/dev-manifest.mjs [файл]
// По умолчанию пишет в dist/dev/manifest.json. Меняются только id и name,
// остальные поля берутся из manifest.json, чтобы dev-плагин не расходился
// с релизным.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const out = resolve(process.argv[2] ?? join(root, "dist", "dev", "manifest.json"));
const manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8"));

const dev = {
	...manifest,
	id: `${manifest.id}-dev`,
	name: `${manifest.name} Dev`
};

await mkdir(dirname(out), { recursive: true });
await writeFile(out, `${JSON.stringify(dev, null, "\t")}\n`);
