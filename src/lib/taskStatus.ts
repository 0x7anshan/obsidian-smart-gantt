import type {ListItem} from "mdast";

const SLASH_TASK_MARKER = /^\[\/\]\s*/;

/** remark-gfm leaves Obsidian custom checkboxes like [/] in the paragraph text. */
export function isSlashTaskItem(node: ListItem): boolean {
	if (node.checked !== null) return false;
	const first = node.children[0];
	if (!first || first.type !== "paragraph") return false;
	const firstChild = first.children[0];
	return firstChild?.type === "text" && SLASH_TASK_MARKER.test(firstChild.value);
}

export function stripSlashTaskMarker(text: string): string {
	return text.replace(SLASH_TASK_MARKER, "");
}

/** Rewrite the leading list checkbox to [x] or [ ], including custom [/] markers. */
export function setTaskCheckboxChecked(line: string, checked: boolean): string {
	return line.replace(
		/^(\s*(?:[-*+]|\d+[.)])\s+)\[[^\]]\]/,
		`$1[${checked ? "x" : " "}]`,
	);
}
