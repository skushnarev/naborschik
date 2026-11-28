import { strict as assert } from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("в исходниках веб-конвертера нет присваиваний innerHTML и outerHTML", () => {
	const directory = new URL("../web/", import.meta.url);
	const sources = readdirSync(directory).filter((name) => name.endsWith(".ts"));

	assert.ok(sources.includes("main.ts"));

	for (const name of sources) {
		const source = readFileSync(new URL(name, directory), "utf8");
		const assignment = /(?:\.(?:inner|outer)HTML|\[\s*["'](?:inner|outer)HTML["']\s*\])\s*\+?=/;
		assert.ok(!assignment.test(source), "Прямая запись в DOM в web/" + name);
	}
});

test("в исходниках веб-конвертера нет статических присваиваний стилей", () => {
	const directory = new URL("../web/", import.meta.url);
	const sources = readdirSync(directory).filter((name) => name.endsWith(".ts"));

	assert.ok(sources.includes("main.ts"));

	for (const name of sources) {
		const source = readFileSync(new URL(name, directory), "utf8");
		const assignment = /\.style\.[A-Za-z]+\s*=\s*["'`]/;
		assert.ok(!assignment.test(source), "Статический стиль в web/" + name);
	}
});
