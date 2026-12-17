import assert from "node:assert/strict";
import {describe, it} from "node:test";
import {Chrono} from "chrono-node";
import type {TFile} from "obsidian";
import type {Node} from "unist";

import TimelineExtractor from "./TimelineExtractor";
import {formatIsoDate} from "./lib/taskDates";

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

async function extractOne(extractor: TimelineExtractor, text: string) {
	const results = await extractor.GetTimelineDataFromNodes([
		{node: taskNode(text), file: {path: "tasks.md"} as TFile},
	]);
	return results[0];
}

describe("TimelineExtractor date ranges", () => {
	it("extracts the Abyss example as a two-day ordered span", async () => {
		const extractor = new TimelineExtractor(new Chrono());
		const result = await extractOne(extractor, "选定技术栈 🛫 2026-12-15 ✅ 2026-12-17");

		assert.ok(result.span);
		assert.equal(result.span.source, "ordered");
		assert.equal(formatIsoDate(result.span.start), "2026-12-15");
		assert.equal(formatIsoDate(result.span.end), "2026-12-17");
		assert.equal(result.parsedResult, null);
		assert.equal(extractor.countResultWithChrono, 0);
	});

	it("does not leave emoji-marked dates for chrono to reinterpret", async () => {
		const extractor = new TimelineExtractor(new Chrono());
		const result = await extractOne(extractor, "选定技术栈 ⏳ 2026-12-15");

		assert.equal(result.span, null);
	});

	it("keeps a single bare ISO date for chrono range parsing", async () => {
		const extractor = new TimelineExtractor(new Chrono());
		const result = await extractOne(extractor, "选定技术栈 2026-12-15 to Dec 17 2026");

		assert.ok(result.span);
		assert.equal(result.span.source, "chrono");
		assert.equal(formatIsoDate(result.span.start), "2026-12-15");
		assert.equal(formatIsoDate(result.span.end), "2026-12-17");
		assert.equal(extractor.countResultWithChrono, 1);
	});
});
