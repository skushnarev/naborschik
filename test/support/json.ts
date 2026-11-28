import { readFileSync } from "node:fs";

/** Читает JSON и возвращает значение без типа: сузить его должен вызывающий. */
export function readJson(path: URL | string): unknown {
	return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

/** Сужает значение до объекта с произвольными полями. */
export function asRecord(value: unknown, source: string): Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new Error(`${source}: ожидается объект`);
	}

	return value as Record<string, unknown>;
}

/** Читает строковое поле объекта. */
export function stringField(record: Record<string, unknown>, key: string, source: string): string {
	return asString(record[key], `${source}.${key}`);
}

/** Читает кейсы фикстуры: markdown на входе и ожидаемый результат в поле expectedKey. */
export function readCases(
	path: URL | string,
	expectedKey: string
): Array<{ markdown: string; expected: string }> {
	const source = sourceName(path);

	return asArray(readJson(path), source).map((item) => {
		const record = asRecord(item, source);

		return {
			markdown: stringField(record, "markdown", source),
			expected: stringField(record, expectedKey, source)
		};
	});
}

function asArray(value: unknown, source: string): unknown[] {
	if (!Array.isArray(value)) {
		throw new Error(`${source}: ожидается массив`);
	}

	return value;
}

function asString(value: unknown, source: string): string {
	if (typeof value !== "string") {
		throw new Error(`${source}: ожидается строка`);
	}

	return value;
}

function sourceName(path: URL | string): string {
	const name = typeof path === "string" ? path : path.pathname;

	return name.split("/").pop() ?? name;
}
