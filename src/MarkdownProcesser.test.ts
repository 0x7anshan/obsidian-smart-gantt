import assert from "node:assert/strict";
import {describe, it} from "node:test";
import type {TFile} from "obsidian";

import MarkdownProcesser from "./MarkdownProcesser";
import type SmartGanttPlugin from "../main";
import type {SmartGanttSettings} from "./SettingManager";
import {listItemText} from "./lib/taskDates";

function settings(overrides: Partial<SmartGanttSettings> = {}): SmartGanttSettings {
	return {
		pathListFilter: ["AllFiles"],
		todoShowQ: true,
		doneShowQ: true,
		viewMode: "day",
		leftBarChartDisplayQ: true,
		...overrides,
	};
}

async function parseTasks(content: string, overrides: Partial<SmartGanttSettings> = {}) {
	const plugin = {
		app: {
			vault: {cachedRead: async () => content},
			workspace: {getActiveFile: () => null},
		},
	} as unknown as SmartGanttPlugin;
	const file = {
		name: "tasks.md",
		parent: {path: "Notes"},
	} as unknown as TFile;
	const processor = new MarkdownProcesser([file], plugin);
	await processor.parseAllFilesNg(settings(overrides));
	return processor.nodes;
}

describe("MarkdownProcesser checkbox filtering", () => {
	it("keeps slash tasks as in-progress todo tasks", async () => {
		const nodes = await parseTasks([
			"- [ ] todo 2026-12-01",
			"- [/] doing 2026-12-02",
			"- [x] done 2026-12-03",
			"- plain list item",
		].join("\n"));

		const texts = nodes.map(n => listItemText(n.node));
		assert.equal(nodes.length, 3);
		assert.ok(texts.some(t => t.startsWith("[/] doing")));
		assert.ok(!texts.some(t => t.includes("plain list item")));
	});

	it("hides slash tasks when todo tasks are disabled", async () => {
		const nodes = await parseTasks("- [/] doing 2026-12-02\n- [x] done 2026-12-03", {
			todoShowQ: false,
		});

		const texts = nodes.map(n => listItemText(n.node));
		assert.equal(nodes.length, 1);
		assert.match(texts[0], /done/);
	});
});
