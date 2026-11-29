import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { asRecord, readJson, stringField } from "./support/json.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

test("dev-манифест отличается от корневого только id и name", () => {
	const temp = mkdtempSync(join(tmpdir(), "naborschik-dev-manifest-"));
	const out = join(temp, "dist", "dev", "manifest.json");

	try {
		const result = spawnSync(process.execPath, [join(root, "bin", "dev-manifest.mjs"), out], {
			cwd: root,
			encoding: "utf8"
		});
		assert.equal(result.status, 0, result.error?.message || result.stderr || result.stdout);

		const manifest = asRecord(readJson(new URL("../manifest.json", import.meta.url)), "manifest.json");
		const dev = asRecord(readJson(out), "dist/dev/manifest.json");
		const id = stringField(manifest, "id", "manifest.json");
		const name = stringField(manifest, "name", "manifest.json");

		assert.deepEqual(dev, {
			...manifest,
			id: `${id}-dev`,
			name: `${name} Dev`
		});
	} finally {
		rmSync(temp, { recursive: true, force: true });
	}
});
