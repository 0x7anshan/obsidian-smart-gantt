import assert from "node:assert/strict";
import {describe, it} from "node:test";

import {
	applyDataviewDates,
	applyOrderedDates,
	applyTasksEmojiDates,
	extractTaskDates,
	formatIsoDate,
	spanFromTaskDates,
	stripMarkedDateTokens,
	stripTaskDateTokens,
	taskLabelText,
} from "./taskDates";

const d = (iso: string) => {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
	if (!m) throw new Error(`bad iso ${iso}`);
	return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

describe("extractTaskDates", () => {
	it("reads Tasks start and due emoji dates", () => {
		const fields = extractTaskDates("Ship feature 🛫 2024-01-01 📅 2024-01-15");
		assert.ok(fields);
		assert.equal(fields.source, "ordered");
		assert.equal(formatIsoDate(fields.startDate!), "2024-01-01");
		assert.equal(formatIsoDate(fields.dueDate!), "2024-01-15");
	});

	it("reads due-only Tasks date", () => {
		const fields = extractTaskDates("Finish report 📅 2024-02-20");
		assert.ok(fields);
		assert.equal(fields.startDate, null);
		assert.equal(formatIsoDate(fields.dueDate!), "2024-02-20");
	});

	it("reads start-only Tasks date", () => {
		const fields = extractTaskDates("Kickoff 🛫 2024-03-01");
		assert.ok(fields);
		assert.equal(formatIsoDate(fields.startDate!), "2024-03-01");
		assert.equal(fields.dueDate, null);
	});

	it("reads Dataview start and due fields", () => {
		const fields = extractTaskDates("Plan sprint [start:: 2024-04-01] [due:: 2024-04-10]");
		assert.ok(fields);
		assert.equal(fields.source, "dataview");
		assert.equal(formatIsoDate(fields.startDate!), "2024-04-01");
		assert.equal(formatIsoDate(fields.dueDate!), "2024-04-10");
	});

	it("returns null when no start or due is present", () => {
		assert.equal(extractTaskDates("No dates here"), null);
		assert.equal(extractTaskDates("Scheduled only ⏳ 2024-05-01"), null);
		assert.equal(extractTaskDates("Bare single date 2024-06-01"), null);
		assert.equal(extractTaskDates("Version v2026-12-15 is not a date"), null);
	});
});

describe("ordered date ranges", () => {
	it("uses the first date as start and the second as end", () => {
		const fields = extractTaskDates("选定技术栈 🛫 2026-12-15 ✅ 2026-12-17");
		assert.ok(fields);
		assert.equal(fields.source, "ordered");
		assert.equal(formatIsoDate(fields.startDate!), "2026-12-15");
		assert.equal(formatIsoDate(fields.dueDate!), "2026-12-17");
	});

	it("strictly takes the first two dates when more are present", () => {
		const fields = extractTaskDates(
			"选定技术栈 ➕ 2026-12-10 ⏳ 2026-12-11 🛫 2026-12-15 ✅ 2026-12-17",
		);
		assert.ok(fields);
		assert.equal(formatIsoDate(fields.startDate!), "2026-12-10");
		assert.equal(formatIsoDate(fields.dueDate!), "2026-12-11");
	});

	it("reads bare ISO date pairs", () => {
		const fields = extractTaskDates("选定技术栈 2026-12-15 2026-12-17");
		assert.ok(fields);
		assert.equal(formatIsoDate(fields.startDate!), "2026-12-15");
		assert.equal(formatIsoDate(fields.dueDate!), "2026-12-17");
	});

	it("normalizes reversed first two dates into a valid span", () => {
		const fields = extractTaskDates("选定技术栈 ✅ 2026-12-17 🛫 2026-12-15");
		assert.ok(fields);
		const span = spanFromTaskDates(fields);
		assert.ok(span);
		assert.equal(formatIsoDate(span.start), "2026-12-15");
		assert.equal(formatIsoDate(span.end), "2026-12-17");
		assert.equal(span.source, "ordered");
	});

	it("ignores dates inside other Dataview fields", () => {
		const fields = extractTaskDates(
			"选定技术栈 [scheduled:: 2026-12-10] 🛫 2026-12-15 ✅ 2026-12-17",
		);
		assert.ok(fields);
		assert.equal(formatIsoDate(fields.startDate!), "2026-12-15");
		assert.equal(formatIsoDate(fields.dueDate!), "2026-12-17");
	});

	it("treats a marked date followed by a bare date as an ordered pair", () => {
		const fields = extractTaskDates("选定技术栈 📅 2026-12-15 2026-12-17");
		assert.ok(fields);
		assert.equal(fields.source, "ordered");
		assert.equal(formatIsoDate(fields.startDate!), "2026-12-15");
		assert.equal(formatIsoDate(fields.dueDate!), "2026-12-17");
	});
});

describe("spanFromTaskDates", () => {
	it("maps start+due to a range bar", () => {
		const span = spanFromTaskDates({
			source: "tasks",
			startDate: d("2024-01-01"),
			dueDate: d("2024-01-15"),
		});
		assert.ok(span);
		assert.equal(formatIsoDate(span.start), "2024-01-01");
		assert.equal(formatIsoDate(span.end), "2024-01-15");
	});

	it("uses due as both ends for due-only tasks", () => {
		const span = spanFromTaskDates({
			source: "tasks",
			startDate: null,
			dueDate: d("2024-02-20"),
		});
		assert.ok(span);
		assert.equal(formatIsoDate(span.start), "2024-02-20");
		assert.equal(formatIsoDate(span.end), "2024-02-20");
	});

	it("uses start as both ends for start-only tasks", () => {
		const span = spanFromTaskDates({
			source: "tasks",
			startDate: d("2024-03-01"),
			dueDate: null,
		});
		assert.ok(span);
		assert.equal(formatIsoDate(span.start), "2024-03-01");
		assert.equal(formatIsoDate(span.end), "2024-03-01");
	});

	it("swaps reversed start and due", () => {
		const span = spanFromTaskDates({
			source: "tasks",
			startDate: d("2024-06-10"),
			dueDate: d("2024-06-01"),
		});
		assert.ok(span);
		assert.equal(formatIsoDate(span.start), "2024-06-01");
		assert.equal(formatIsoDate(span.end), "2024-06-10");
	});
});

describe("stripTaskDateTokens", () => {
	it("removes Tasks emoji dates but keeps plain language", () => {
		const cleaned = stripTaskDateTokens("Review docs 📅 2024-01-15 from Mon to Wed");
		assert.equal(cleaned, "Review docs from Mon to Wed");
	});

	it("removes the Abyss example dates and their emojis", () => {
		const cleaned = stripTaskDateTokens("🔺 选定技术栈 🛫 2026-12-15 ✅ 2026-12-17 #work");
		assert.equal(cleaned, "🔺 选定技术栈 #work");
	});

	it("removes bare ISO dates and ignores variation selectors", () => {
		assert.equal(stripTaskDateTokens("选定技术栈 2026-12-15 2026-12-17 #work"), "选定技术栈 #work");
		assert.equal(stripTaskDateTokens("选定技术栈 ✅\uFE0F 2026-12-17"), "选定技术栈");
	});

	it("keeps links, tags, and unrelated text", () => {
		assert.equal(
			stripTaskDateTokens("🔺 选定技术栈 [docs](https://example.com) #work 📅 2026-12-17"),
			"🔺 选定技术栈 [docs](https://example.com) #work",
		);
	});
});

describe("stripMarkedDateTokens", () => {
	it("keeps bare ISO dates for chrono", () => {
		assert.equal(stripMarkedDateTokens("Ship 2026-12-15 🛫 2026-12-10"), "Ship 2026-12-15");
	});
});

describe("taskLabelText", () => {
	it("cuts at the first metadata emoji and everything after it", () => {
		assert.equal(taskLabelText("完成采集模块 ⏫ ⛔ h52tt5ld, 5xgzveas"), "完成采集模块");
		assert.equal(taskLabelText("解决爬虫方案 ⏫ 🆔 5xgzveas"), "解决爬虫方案");
		assert.equal(taskLabelText("部署 SearXNG 🔽"), "部署 SearXNG");
	});

	it("keeps text without emojis unchanged", () => {
		assert.equal(
			taskLabelText("达成指标：以100家企业为主体采集入库"),
			"达成指标：以100家企业为主体采集入库",
		);
	});

	it("cuts at a date emoji and drops everything after it", () => {
		assert.equal(taskLabelText("选定技术栈 🛫 2026-12-15 ✅ 2026-12-17 #work"), "选定技术栈");
	});

	it("still strips bare dates when there is no emoji", () => {
		assert.equal(taskLabelText("选定技术栈 2026-12-15 2026-12-17 #work"), "选定技术栈 #work");
	});

	it("removes the custom slash task marker from labels", () => {
		assert.equal(taskLabelText("[/] 选定技术栈 2026-12-15 2026-12-17"), "选定技术栈");
		assert.equal(taskLabelText("[/] 解决爬虫方案 ⏫ 🆔 5xgzveas"), "解决爬虫方案");
	});
});

describe("applyOrderedDates", () => {
	it("updates the first two dates in place and keeps emojis and extra dates", () => {
		const line = "- [ ] 选定技术栈 🛫 2026-12-15 ✅ 2026-12-17 ➕ 2026-12-10";
		const updated = applyOrderedDates(line, d("2027-01-02"), d("2027-01-05"));
		assert.equal(updated, "- [ ] 选定技术栈 🛫 2027-01-02 ✅ 2027-01-05 ➕ 2026-12-10");
	});

	it("writes the same day to both dates when collapsed", () => {
		const line = "- [ ] 选定技术栈 🛫 2026-12-15 ✅ 2026-12-17";
		const updated = applyOrderedDates(line, d("2027-01-02"), d("2027-01-02"));
		assert.equal(updated, "- [ ] 选定技术栈 🛫 2027-01-02 ✅ 2027-01-02");
	});

	it("keeps optional time suffixes when replacing dates", () => {
		const line = "- [ ] 选定技术栈 🛫 2026-12-15 09:00 ✅ 2026-12-17 18:00";
		const updated = applyOrderedDates(line, d("2027-01-02"), d("2027-01-05"));
		assert.equal(updated, "- [ ] 选定技术栈 🛫 2027-01-02 09:00 ✅ 2027-01-05 18:00");
	});

	it("round-trips an Abyss range while leaving later date metadata unchanged", () => {
		const line = "- [ ] 选定技术栈 🛫 2026-12-15 ✅ 2026-12-17 ➕ 2026-12-10";
		const updated = applyOrderedDates(line, d("2027-01-02"), d("2027-01-05"));
		const fields = extractTaskDates(updated);
		assert.ok(fields);
		const span = spanFromTaskDates(fields);
		assert.ok(span);
		assert.equal(formatIsoDate(span.start), "2027-01-02");
		assert.equal(formatIsoDate(span.end), "2027-01-05");
		assert.match(updated, /➕ 2026-12-10$/);
	});

	it("handles a single-token line when expanding to a range", () => {
		const line = "- [ ] 选定技术栈 📅 2026-12-17";
		const updated = applyOrderedDates(line, d("2026-12-15"), d("2026-12-17"));
		assert.equal(updated, "- [ ] 选定技术栈 🛫 2026-12-15 📅 2026-12-17");
		const fields = extractTaskDates(updated);
		assert.ok(fields);
		assert.equal(formatIsoDate(fields.startDate!), "2026-12-15");
		assert.equal(formatIsoDate(fields.dueDate!), "2026-12-17");
	});

	it("handles a single-token line when keeping the same day", () => {
		const line = "- [ ] 选定技术栈 ✅ 2026-12-17";
		const updated = applyOrderedDates(line, d("2027-01-02"), d("2027-01-02"));
		assert.equal(updated, "- [ ] 选定技术栈 ✅ 2027-01-02");
	});

	it("falls back to canonical dates when the line has no date tokens", () => {
		const line = "- [ ] 选定技术栈";
		const updated = applyOrderedDates(line, d("2027-01-02"), d("2027-01-05"));
		assert.equal(updated, "- [ ] 选定技术栈 🛫 2027-01-02 📅 2027-01-05");
	});
});

describe("applyTasksEmojiDates", () => {
	it("writes a range with start and due emoji", () => {
		const line = applyTasksEmojiDates(
			"- [ ] Ship feature 🛫 2024-01-01 📅 2024-01-15",
			d("2024-02-01"),
			d("2024-02-10"),
		);
		assert.match(line, /🛫 2024-02-01/);
		assert.match(line, /📅 2024-02-10/);
	});

	it("writes only due for a single-day bar", () => {
		const line = applyTasksEmojiDates("- [ ] Finish report 📅 2024-01-15", d("2024-03-05"), d("2024-03-05"));
		assert.match(line, /📅 2024-03-05/);
		assert.doesNotMatch(line, /🛫/);
	});
});

describe("applyDataviewDates", () => {
	it("writes start and due inline fields for a range", () => {
		const line = applyDataviewDates(
			"- [ ] Plan [start:: 2024-01-01] [due:: 2024-01-15]",
			d("2024-02-01"),
			d("2024-02-10"),
		);
		assert.match(line, /\[start:: 2024-02-01\]/);
		assert.match(line, /\[due:: 2024-02-10\]/);
	});
});
