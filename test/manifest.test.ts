import { strict as assert } from "node:assert";
import { test } from "node:test";
import { asRecord, readJson } from "./support/json.ts";

const manifest = asRecord(readJson(new URL("../manifest.json", import.meta.url)), "manifest.json");

test("манифест сохраняет идентичность и semver", () => {
	assert.equal(manifest.id, "naborschik");
	assert.equal(manifest.name, "Naborschik");
	assert.match(String(manifest.version), /^\d+\.\d+\.\d+$/);
	assert.equal(manifest.minAppVersion, "1.5.1");
	assert.equal(manifest.isDesktopOnly, true);
});

test("версия манифеста совпадает с версией пакета", () => {
	const pkg = asRecord(readJson(new URL("../package.json", import.meta.url)), "package.json");

	assert.equal(manifest.version, pkg.version);
});
