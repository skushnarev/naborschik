import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

export default defineConfig([
  globalIgnores(["node_modules", "dist", "public", "main.js", "esbuild.config.mjs", "bin"]),
  ...obsidianmd.configs.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  },
  {
    files: ["web/**/*.ts"],
    rules: {
      // Веб-конвертер работает в обычном браузере без Obsidian,
      // поэтому activeDocument здесь недоступен.
      "obsidianmd/prefer-active-doc": "off",
      // prefer-create-el остаётся включённым: прямые вызовы DOM живут только
      // в web/dom.ts внутри помощников createEl, createDiv, createSpan и
      // createFragment, тела таких функций правило пропускает (REL-28).
    },
  },
  {
    files: ["test/**/*.ts"],
    rules: {
      // node:test сам дожидается промисов из test(), ждать их вручную не нужно.
      "@typescript-eslint/no-floating-promises": "off",
    },
  },
]);
