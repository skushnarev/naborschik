import { strict as assert } from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

function webSources(): Array<{ name: string; source: string }> {
	const directory = new URL("../web/", import.meta.url);

	return readdirSync(directory)
		.filter((name) => name.endsWith(".ts"))
		.map((name) => ({ name, source: readFileSync(new URL(name, directory), "utf8") }));
}

test("в исходниках веб-конвертера нет присваиваний innerHTML и outerHTML", () => {
	const sources = webSources();

	assert.ok(sources.some((file) => file.name === "main.ts"));

	for (const file of sources) {
		const assignment = /(?:\.(?:inner|outer)HTML|\[\s*["'](?:inner|outer)HTML["']\s*\])\s*\+?=/;
		assert.ok(!assignment.test(file.source), "Прямая запись в DOM в web/" + file.name);
	}
});

test("в исходниках веб-конвертера нет статических присваиваний стилей", () => {
	const sources = webSources();

	assert.ok(sources.some((file) => file.name === "main.ts"));

	for (const file of sources) {
		const assignment = /\.style\.[A-Za-z]+\s*=\s*["'`]/;
		assert.ok(!assignment.test(file.source), "Статический стиль в web/" + file.name);
	}
});

test("в исходниках веб-конвертера нет прямого создания DOM вне помощников", () => {
	const sources = webSources();
	const direct = /document\s*\.\s*create(?:Element|ElementNS|DocumentFragment)\s*\(/;

	for (const file of sources) {
		if (file.name === "dom.ts") continue;
		assert.ok(!direct.test(file.source), "Прямое создание DOM в web/" + file.name + ": используй помощники из web/dom.ts");
	}
});
