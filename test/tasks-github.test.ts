import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  closeReason,
  formatReport,
  formatTable,
  formatTask,
  parseRef,
  replaceSection,
  selectTasks,
  statusOf,
  stripFrontMatter,
  validate
} from "../bin/lib/tasks-github.ts";
import type { Task } from "../bin/lib/tasks-github.ts";

function task(number: number, overrides: Partial<Task> = {}): Task {
	return {
		id: `ID_${number}`,
		number,
		title: `Задача ${number}`,
		state: "OPEN",
		stateReason: null,
		url: `https://github.com/o/r/issues/${number}`,
		body: "## Проблема\n\nТекст.",
		milestone: "next",
		labels: ["status:todo", "area:refactor", "kind:bug"],
		assignees: [],
		parent: null,
		blockedBy: [],
		blocking: [],
		subIssues: [],
		...overrides
	};
}

function epic(number: number, overrides: Partial<Task> = {}): Task {
	return task(number, {
		title: `Эпик ${number}`,
		labels: ["epic", "epic:refactor", "status:todo", "area:refactor", "kind:chore"],
		subIssues: [],
		...overrides
	});
}

test("статус берётся из метки, а без метки падает в состояние issue", () => {
	assert.equal(statusOf(task(1, { labels: ["status:doing"] })), "doing");
	assert.equal(statusOf(task(1, { labels: [], state: "OPEN" })), "todo");
	assert.equal(statusOf(task(1, { labels: [], state: "CLOSED" })), "done");
});

test("таблица выравнивает колонки по содержимому", () => {
	const output = formatTable([
		task(2, { title: "Вторая" }),
		task(12, { title: "Двенадцатая", labels: ["status:doing", "area:web", "kind:feature"] })
	]);
	const [header = "", first = "", second = ""] = output.split("\n");

	assert.match(header, /^#\s+STATUS\s+SEV\s+AREA\s+MILESTONE\s+TITLE$/);
	assert.equal(first.indexOf("refactor"), header.indexOf("AREA"));
	assert.equal(second.indexOf("web"), header.indexOf("AREA"));
	assert.equal(second.indexOf("Двенадцатая"), header.indexOf("TITLE"));
});

test("итог считает done, даже когда строки скрыты", () => {
	const output = formatReport([
		task(1, { state: "CLOSED", labels: ["status:done", "area:refactor", "kind:bug"] }),
		task(2)
	]);

	assert.doesNotMatch(output, /Задача 1/);
	assert.match(output, /Всего: 2 - todo 1, doing 0, blocked 0, done 1; mvp 0, next 2, later 0/);
	assert.match(output, /Скрыто done: 1, добавьте --all/);
});

test("--all показывает done и убирает подсказку", () => {
	const output = formatReport(
		[task(1, { state: "CLOSED", labels: ["status:done"] }), task(2)],
		{ all: true }
	);

	assert.match(output, /Задача 1/);
	assert.doesNotMatch(output, /Скрыто done/);
});

test("выборка по номеру, диапазону и старому ID", () => {
	const tasks = [
		task(4, { labels: ["status:todo", "area:refactor", "kind:bug", "legacy:REL-24"] }),
		task(5),
		task(6)
	];

	assert.deepEqual(selectTasks(tasks, { selectors: ["#4"] }).shown.map((item) => item.number), [4]);
	assert.deepEqual(
		selectTasks(tasks, { selectors: ["4..5"] }).shown.map((item) => item.number),
		[4, 5]
	);
	assert.deepEqual(
		selectTasks(tasks, { selectors: ["REL-24"] }).shown.map((item) => item.number),
		[4]
	);
});

test("фильтры по area, kind, milestone и эпику считают выборку", () => {
	const tasks = [
		task(1, { labels: ["status:todo", "area:refactor", "kind:bug"], parent: 9 }),
		task(2, { labels: ["status:todo", "area:web", "kind:feature"], milestone: "later" })
	];

	assert.deepEqual(selectTasks(tasks, { area: "refactor" }).shown.map((item) => item.number), [1]);
	assert.deepEqual(selectTasks(tasks, { kind: "feature" }).shown.map((item) => item.number), [2]);
	assert.deepEqual(selectTasks(tasks, { milestone: "later" }).shown.map((item) => item.number), [2]);
	assert.deepEqual(selectTasks(tasks, { epic: 9 }).shown.map((item) => item.number), [1]);
});

test("карточка задачи показывает метаданные, блокеры и тело", () => {
	const output = formatTask(
		task(12, {
			title: "Починить разбор",
			labels: ["status:doing", "area:refactor", "kind:bug", "sev:P1"],
			blockedBy: [4, 5],
			assignees: ["skushnarev"]
		})
	);

	assert.match(output, /^#12 \[doing\] Починить разбор/);
	assert.match(output, /area: refactor\s+kind: bug\s+sev: P1/);
	assert.match(output, /blocked by: #4, #5/);
	assert.match(output, /assignee: skushnarev/);
	assert.match(output, /## Проблема/);
});

test("ссылки разбираются в номер, старый ID и диапазон", () => {
	assert.deepEqual(parseRef("#12"), { kind: "number", number: 12 });
	assert.deepEqual(parseRef("12"), { kind: "number", number: 12 });
	assert.deepEqual(parseRef("REL-24"), { kind: "legacy", id: "REL-24" });
	assert.deepEqual(parseRef("4..8"), { kind: "range", from: 4, to: 8 });
	assert.deepEqual(parseRef("#4..#8"), { kind: "range", from: 4, to: 8 });
	assert.equal(parseRef("не задача"), null);
});

test("front matter отрезается, тело остаётся", () => {
	const text = "---\nid: REL-24\nstatus: done\n---\n\n## Проблема\n\nТекст.\n";
	assert.equal(stripFrontMatter(text), "## Проблема\n\nТекст.");
});

test("секция заменяется, соседние секции не трогаются", () => {
	const body = "## Проблема\n\nСтарое.\n\n## Приёмка\n\nСтарая приёмка.\n";
	const output = replaceSection(body, "Приёмка", "Новая приёмка.");

	assert.match(output, /## Проблема\n\nСтарое\./);
	assert.match(output, /## Приёмка\n\nНовая приёмка\./);
	assert.doesNotMatch(output, /Старая приёмка/);
});

test("отсутствующая секция добавляется в конец", () => {
	const output = replaceSection("## Проблема\n\nТекст.", "Приёмка", "Готово.");

	assert.match(output, /## Проблема/);
	assert.match(output, /## Приёмка\n\nГотово\.$/);
});

test("чистый набор задач проходит проверку без ошибок", () => {
	const parent = epic(1, { subIssues: [2] });
	const child = task(2, { parent: 1 });
	const result = validate([parent, child]);

	assert.deepEqual(result.errors, []);
});

test("проверка ловит расхождение статуса и состояния issue", () => {
	const result = validate([task(1, { state: "OPEN", labels: ["status:done", "area:refactor", "kind:bug"] })]);

	assert.match(result.errors.join("\n"), /status done, но issue открыт/);
});

test("закрытая задача без resolution не проходит", () => {
	const result = validate([
		task(1, { state: "CLOSED", labels: ["status:done", "area:refactor", "kind:bug"] })
	]);

	assert.match(result.errors.join("\n"), /нет метки resolution/);
});

test("blocked без блокеров и без blocked:human не проходит", () => {
	const result = validate([
		task(1, { labels: ["status:blocked", "area:refactor", "kind:bug"] })
	]);

	assert.match(result.errors.join("\n"), /blocked без blockedBy/);
});

test("цикл блокировок находится", () => {
	const result = validate([
		task(1, { labels: ["status:blocked", "area:refactor", "kind:bug"], blockedBy: [2] }),
		task(2, { labels: ["status:blocked", "area:refactor", "kind:bug"], blockedBy: [1] })
	]);

	assert.match(result.errors.join("\n"), /Цикл блокировок: #1 -> #2 -> #1/);
});

test("повтор старого ID не проходит", () => {
	const result = validate([
		task(1, { labels: ["status:todo", "area:refactor", "kind:bug", "legacy:REL-24"] }),
		task(2, { labels: ["status:todo", "area:refactor", "kind:bug", "legacy:REL-24"] })
	]);

	assert.match(result.errors.join("\n"), /legacy REL-24 уже занят/);
});

test("причина закрытия зависит от resolution", () => {
	assert.equal(closeReason("fixed"), "completed");
	assert.equal(closeReason("duplicate"), "duplicate");
	assert.equal(closeReason("wontfix"), "not planned");
	assert.equal(closeReason("accepted"), "not planned");
	assert.equal(closeReason("obsolete"), "not planned");
	assert.equal(closeReason(null), "completed");
});
