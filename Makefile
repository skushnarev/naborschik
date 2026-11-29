.PHONY: status tasks tasks-check docs-check core-check version-check typecheck lint test check build dev dev-link golden public hooks agents help

help: ## Показать цели
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-16s %s\n", $$1, $$2}'

status: ## Задачи: открытые (ARGS="--area refactor")
	node bin/tasks.mjs list $(ARGS)

tasks: ## Задачи GitHub: любая команда (ARGS="ready --area refactor")
	node bin/tasks.mjs $(ARGS)

tasks-check: ## Проверить схему задач, ссылки и циклы в GitHub
	node bin/tasks.mjs check

docs-check: ## Запретить чеклисты и статусы в доках
	node bin/docs-check.mjs

core-check: ## Проверить, что ядро, адаптеры и веб-конвертер не импортируют obsidian
	node bin/core-check.mjs

version-check: ## Сверить версию в package.json, package-lock.json и manifest.json (ARGS="0.1.6")
	node bin/check-version.mjs $(ARGS)

typecheck: ## Проверить типы TypeScript
	./node_modules/.bin/tsc --noEmit

lint: ## Линтер правил каталога Obsidian (ARGS="src/core/parse.ts")
	./node_modules/.bin/eslint --max-warnings 0 $(if $(ARGS),$(ARGS),src web test package.json manifest.json LICENSE)

test: ## Node-тесты плагина и веб-сборки
	node --test test/*.test.ts

build: ## Собрать плагин в dist
	node esbuild.config.mjs production

dev: ## Сборка плагина с watch
	node esbuild.config.mjs

check: docs-check core-check version-check typecheck lint test build ## Все проверки проекта

golden: ## Пересобрать golden-фикстуры из `src/`
	node bin/make-golden.mjs

public: ## Собрать веб-конвертер в public/index.html (ARGS="папка")
	node bin/build-public.mjs $(ARGS)

hooks: ## Поставить pre-commit с make check
	@if [ -f .git/hooks/pre-commit ] && ! grep -q "make check" .git/hooks/pre-commit; then \
		echo "В .git/hooks/pre-commit уже есть другой хук, уберите его вручную."; \
		exit 1; \
	fi
	@printf '#!/bin/sh\nexec make check\n' > .git/hooks/pre-commit
	@chmod +x .git/hooks/pre-commit
	@echo "Pre-commit: .git/hooks/pre-commit -> make check"

agents: ## Обновить симлинк команд OpenCode
	@mkdir -p .opencode
	@ln -sfn ../.agents/commands .opencode/commands
	@echo "Команды OpenCode: .opencode/commands -> .agents/commands"

dev-link: ## Поставить naborschik-dev в хранилище (VAULT=/путь/к/хранилищу)
	@test -d "$(VAULT)/.obsidian" || { echo "Похоже, это не хранилище Obsidian: $(VAULT)"; exit 1; }
	@$(MAKE) --no-print-directory build
	@node bin/dev-manifest.mjs
	@ln -sfn ../main.js dist/dev/main.js
	@mkdir -p "$(VAULT)/.obsidian/plugins"
	@test ! -d "$(VAULT)/.obsidian/plugins/naborschik-dev" || test -L "$(VAULT)/.obsidian/plugins/naborschik-dev" || { echo "Уберите настоящую папку naborschik-dev вручную."; exit 1; }
	@rm -f "$(VAULT)/.obsidian/plugins/naborschik-dev"
	@ln -s "$(CURDIR)/dist/dev" "$(VAULT)/.obsidian/plugins/naborschik-dev"
	@echo "Dev-плагин: $(VAULT)/.obsidian/plugins/naborschik-dev -> dist/dev"
