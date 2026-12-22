import {Node, Parent} from "unist";
import {stripSlashTaskMarker} from "./taskStatus";

const ISO_DATE = /(\d{4}-\d{2}-\d{2})/;
const DATAVIEW_START = /\[start::\s*([^\]]+?)\s*]/i;
const DATAVIEW_DUE = /\[due::\s*([^\]]+?)\s*]/i;
const DATAVIEW_FIELD_SOURCE = "\\[(start|due|scheduled|created|completion|cancelled)::[^\\]]*\\]";

const DATE_EMOJIS = ["🛫", "📅", "⏳", "➕", "✅", "❌"] as const;
const DATE_TOKEN_SOURCE =
	`(?:(${DATE_EMOJIS.join("|")})\\uFE0F?\\s*)?(\\d{4}-\\d{2}-\\d{2})(?![0-9A-Za-z_])(?:\\s+\\d{1,2}:\\d{2})?`;

export type TaskDateSource = "tasks" | "dataview" | "chrono" | "ordered";

export type TaskDateFields = {
	startDate: Date | null;
	dueDate: Date | null;
	source: Exclude<TaskDateSource, "chrono">;
};

export type GanttDateSpan = {
	start: Date;
	end: Date;
	source: TaskDateSource;
};

export type TaskDateToken = {
	date: Date;
	iso: string;
	marker: string | null;
	fullStart: number;
	fullEnd: number;
	dateStart: number;
	dateEnd: number;
};

function dayAnchor(d: Date): number {
	return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseIsoDate(value: string): Date | null {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
	if (!m) return null;
	return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function parseDateToken(raw: string | undefined): Date | null {
	if (!raw) return null;
	const iso = ISO_DATE.exec(raw.trim());
	return iso ? parseIsoDate(iso[1]) : null;
}

/** Find date tokens in text order, with or without a leading date emoji. */
export function scanTaskDateTokens(text: string): TaskDateToken[] {
	const fieldPattern = new RegExp(DATAVIEW_FIELD_SOURCE, "gi");
	const fieldRanges: { start: number; end: number }[] = [];
	let fieldMatch: RegExpExecArray | null;
	while ((fieldMatch = fieldPattern.exec(text)) !== null) {
		fieldRanges.push({start: fieldMatch.index, end: fieldMatch.index + fieldMatch[0].length});
	}

	const pattern = new RegExp(DATE_TOKEN_SOURCE, "gu");
	const tokens: TaskDateToken[] = [];
	let match: RegExpExecArray | null;
	while ((match = pattern.exec(text)) !== null) {
		const [full, marker, iso] = match;
		const fullStart = match.index;
		const fullEnd = fullStart + full.length;
		if (fieldRanges.some(r => fullStart >= r.start && fullEnd <= r.end)) continue;
		if (!marker && fullStart > 0 && /[0-9A-Za-z_]/.test(text[fullStart - 1])) continue;
		const date = parseIsoDate(iso);
		if (!date) continue;
		const dateOffset = full.indexOf(iso);
		tokens.push({
			date,
			iso,
			marker: marker ?? null,
			fullStart,
			fullEnd,
			dateStart: fullStart + dateOffset,
			dateEnd: fullStart + dateOffset + iso.length,
		});
	}
	return tokens;
}

function matchDataviewDates(text: string): TaskDateFields | null {
	const startDate = parseDateToken(DATAVIEW_START.exec(text)?.[1]);
	const dueDate = parseDateToken(DATAVIEW_DUE.exec(text)?.[1]);
	if (!startDate && !dueDate) return null;
	return {startDate, dueDate, source: "dataview"};
}

function matchSingleTasksDate(token: TaskDateToken): TaskDateFields | null {
	if (token.marker === "🛫") return {startDate: token.date, dueDate: null, source: "tasks"};
	if (token.marker === "📅") return {startDate: null, dueDate: token.date, source: "tasks"};
	return null;
}

/** Pull Dataview fields or the first two date tokens from a task line. */
export function extractTaskDates(text: string): TaskDateFields | null {
	const dataview = matchDataviewDates(text);
	if (dataview) return dataview;

	const tokens = scanTaskDateTokens(text);
	if (tokens.length >= 2) {
		return {
			startDate: tokens[0].date,
			dueDate: tokens[1].date,
			source: "ordered",
		};
	}
	return tokens.length === 1 ? matchSingleTasksDate(tokens[0]) : null;
}

/** Map Tasks start/due fields to an inclusive Gantt bar span. */
export function spanFromTaskDates(fields: TaskDateFields): GanttDateSpan | null {
	const anchor = fields.startDate ?? fields.dueDate;
	if (!anchor) return null;
	const endAnchor = fields.dueDate ?? fields.startDate ?? anchor;
	let start = anchor;
	let end = endAnchor;
	if (dayAnchor(end) < dayAnchor(start)) [start, end] = [end, start];
	return {start, end, source: fields.source};
}

function removeRanges(
	text: string,
	ranges: { start: number; end: number }[],
): string {
	let result = text;
	for (let i = ranges.length - 1; i >= 0; i--) {
		const {start, end} = ranges[i];
		result = result.slice(0, start) + result.slice(end);
	}
	return result.replace(/\s{2,}/g, " ").trim();
}

function stripDataviewFields(text: string): string {
	return text.replace(new RegExp(DATAVIEW_FIELD_SOURCE, "gi"), "");
}

/** Remove all date tokens (with their emoji) and Dataview fields from a label. */
export function stripTaskDateTokens(text: string): string {
	const withoutFields = stripDataviewFields(text);
	const tokens = scanTaskDateTokens(withoutFields);
	return removeRanges(
		withoutFields,
		tokens.map(t => ({start: t.fullStart, end: t.fullEnd})),
	);
}

const EMOJI_BOUNDARY = /[\p{Extended_Pictographic}\p{Emoji_Presentation}]/u;

/** Task text shown in Gantt labels: drop the first emoji and everything after it. */
export function taskLabelText(text: string): string {
	const withoutMarker = stripSlashTaskMarker(text);
	const emoji = EMOJI_BOUNDARY.exec(withoutMarker);
	const beforeEmoji = emoji ? withoutMarker.slice(0, emoji.index) : withoutMarker;
	return stripTaskDateTokens(beforeEmoji).trim();
}

/** Strip only emoji-marked dates before chrono, leaving bare ISO dates for it. */
export function stripMarkedDateTokens(text: string): string {
	const withoutFields = stripDataviewFields(text);
	const tokens = scanTaskDateTokens(withoutFields).filter(t => t.marker !== null);
	return removeRanges(
		withoutFields,
		tokens.map(t => ({start: t.fullStart, end: t.fullEnd})),
	);
}

export function formatIsoDate(d: Date): string {
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function sameDay(a: Date, b: Date): boolean {
	return formatIsoDate(a) === formatIsoDate(b);
}

function replaceRanges(
	text: string,
	replacements: { start: number; end: number; value: string }[],
): string {
	return [...replacements]
		.sort((a, b) => b.start - a.start)
		.reduce((result, r) => result.slice(0, r.start) + r.value + result.slice(r.end), text);
}

/** Persist a dragged/resized bar using the two ordered date tokens in place. */
export function applyOrderedDates(line: string, start: Date, end: Date): string {
	const tokens = scanTaskDateTokens(line);
	const startIso = formatIsoDate(start);
	const endIso = formatIsoDate(end);

	if (tokens.length >= 2) {
		return replaceRanges(line, [
			{start: tokens[0].dateStart, end: tokens[0].dateEnd, value: startIso},
			{start: tokens[1].dateStart, end: tokens[1].dateEnd, value: endIso},
		]);
	}
	if (tokens.length === 1) {
		const token = tokens[0];
		if (sameDay(start, end)) {
			return replaceRanges(line, [
				{start: token.dateStart, end: token.dateEnd, value: startIso},
			]);
		}
		const withEnd = replaceRanges(line, [
			{start: token.dateStart, end: token.dateEnd, value: endIso},
		]);
		return `${withEnd.slice(0, token.fullStart)}🛫 ${startIso} ${withEnd.slice(token.fullStart)}`;
	}
	return applyTasksEmojiDates(line, start, end);
}

const TASKS_EMOJI_DATE =
	/[\u{1F6EB}\u{1F4C5}]️?\s*\d{4}-\d{2}-\d{2}(?:\s+\d{1,2}:\d{2})?/gu;

/** Persist a dragged/resized bar using Tasks emoji dates. */
export function applyTasksEmojiDates(line: string, start: Date, end: Date): string {
	let next = line.replace(TASKS_EMOJI_DATE, "").replace(/\s{2,}/g, " ").trimEnd();
	const startIso = formatIsoDate(start);
	const dueIso = formatIsoDate(end);

	if (sameDay(start, end)) {
		return `${next} 📅 ${dueIso}`.trim();
	}
	return `${next} 🛫 ${startIso} 📅 ${dueIso}`.trim();
}

/** Persist a dragged/resized bar using Dataview inline fields. */
export function applyDataviewDates(line: string, start: Date, end: Date): string {
	let next = line
		.replace(/\[(start|due)::[^\]]*]/gi, "")
		.replace(/\s{2,}/g, " ")
		.trimEnd();
	const startIso = formatIsoDate(start);
	const dueIso = formatIsoDate(end);

	if (sameDay(start, end)) {
		return `${next} [due:: ${dueIso}]`.trim();
	}
	return `${next} [start:: ${startIso}] [due:: ${dueIso}]`.trim();
}

/** Concatenate all inline text from the first paragraph of a list item. */
export function listItemText(node: Node): string {
	try {
		const listItem = node as Parent;
		const paragraph = listItem.children?.[0] as Parent | undefined;
		if (!paragraph?.children) return "";
		return paragraph.children
			.map((child) => {
				const textChild = child as { value?: unknown };
				return typeof textChild.value === "string" ? textChild.value : "";
			})
			.join("");
	} catch {
		return "";
	}
}
