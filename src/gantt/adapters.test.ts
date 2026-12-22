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

	it("cuts off metadata emojis and the text that follows them", () => {
		assert.equal(nodeText(taskNode("完成采集模块 ⏫ ⛔ h52tt5ld, 5xgzveas")), "完成采集模块");
		assert.equal(nodeText(taskNode("解决爬虫方案 ⏫ 🆔 5xgzveas")), "解决爬虫方案");
		assert.equal(nodeText(taskNode("部署 SearXNG 🔽")), "部署 SearXNG");
		assert.equal(nodeText(taskNode("[/] 解决爬虫方案 ⏫ 🆔 5xgzveas")), "解决爬虫方案");
	});
});
