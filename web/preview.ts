/**
 * Показ HTML от адаптеров в предпросмотре.
 *
 * HTML разбирается через `DOMParser` в инертном документе: скрипты не
 * выполняются, ресурсы не загружаются. Из разобранного дерева собирается
 * новый DOM только из разрешённых тегов и атрибутов, поэтому прямого письма
 * в `innerHTML` нет. Неизвестные теги разворачиваются, сохраняя текст.
 */

import { createEl, createFragment } from "./dom.ts";

const ALLOWED_TAGS = new Set(["a", "b", "br", "em", "i", "p", "strong"]);
const SKIPPED_TAGS = new Set(["embed", "iframe", "object", "script", "style", "template"]);
const SAFE_HREF = /^(https?:\/\/|mailto:|\/|#)/i;
const parser = new DOMParser();

export function appendRichHtml(container: HTMLElement, html: string): void {
	const parsed = parser.parseFromString(html, "text/html");
	container.appendChild(safeChildren(parsed.body));
}

function safeChildren(parent: Node): DocumentFragment {
	const fragment = createFragment();

	for (const child of Array.from(parent.childNodes)) {
		const safe = safeNode(child);
		if (safe) fragment.appendChild(safe);
	}

	return fragment;
}

function safeNode(node: Node): Node | null {
	if (node.nodeType === Node.TEXT_NODE) {
		return document.createTextNode(node.nodeValue ?? "");
	}

	if (node.nodeType !== Node.ELEMENT_NODE) return null;

	const element = node as Element;
	const tag = element.tagName.toLowerCase();
	if (SKIPPED_TAGS.has(tag)) return null;

	const children = safeChildren(element);
	if (!ALLOWED_TAGS.has(tag)) return children;

	const safe = createEl(tag);
	if (tag === "a") {
		const href = element.getAttribute("href") ?? "";
		if (SAFE_HREF.test(href)) safe.setAttribute("href", href);
	}

	safe.appendChild(children);
	return safe;
}
