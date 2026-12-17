import assert from "node:assert/strict";
import {describe, it} from "node:test";
import type {Node} from "unist";

import type {TimelineExtractorResultNg} from "@/TimelineExtractor";
import {nodeText, resultToGanttTask} from "./adapters";

function taskNode(text: string): Node {
	return {
		type: "listItem",
		children: [
			{
				type: "paragraph",
				children: [{type: "text", value: text}],
			},
		],
	} as unknown as Node;
}

describe("Gantt task labels", () => {
	it("keeps only task text without date emojis and dates", () => {
		const node = taskNode("选定技术栈 🛫 2026-12-15 ✅ 2026-12-17");
		assert.equal(nodeText(node), "选定技术栈");

		const result = {
			id: "1",
			node,
			file: {path: "tasks.md"},
			span: {
				start: new Date(2026, 11, 15),
				end: new Date(2026, 11, 17),
				source: "ordered",
			},
			parsedResult: null,
			rawText: "选定技术栈 🛫 2026-12-15 ✅ 2026-12-17",
		} as unknown as TimelineExtractorResultNg;

		assert.equal(resultToGanttTask(result)?.name, "选定技术栈");
	});
});
