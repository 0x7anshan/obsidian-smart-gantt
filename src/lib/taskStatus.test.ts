import assert from "node:assert/strict";
import {describe, it} from "node:test";

import {setTaskCheckboxChecked} from "./taskStatus";

describe("setTaskCheckboxChecked", () => {
	it("marks a slash task done", () => {
		assert.equal(setTaskCheckboxChecked("- [/] doing 2026-12-02", true), "- [x] doing 2026-12-02");
	});

	it("resets a slash task to open", () => {
		assert.equal(setTaskCheckboxChecked("- [/] doing 2026-12-02", false), "- [ ] doing 2026-12-02");
	});

	it("keeps existing checkbox behavior", () => {
		assert.equal(setTaskCheckboxChecked("- [ ] todo", true), "- [x] todo");
		assert.equal(setTaskCheckboxChecked("- [x] done", false), "- [ ] done");
		assert.equal(setTaskCheckboxChecked("1. [/] numbered", true), "1. [x] numbered");
	});
});
