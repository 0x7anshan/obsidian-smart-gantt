<h1 align="center">Smart Gantt</h1>

<div align="center">
<sub>Turn the tasks scattered across your vault into an interactive Gantt chart.</sub>
</div>

<br/>

<div align="center">

[![Downloads](https://img.shields.io/badge/dynamic/json?logo=obsidian&color=8b5cf6&label=downloads&query=%24%5B%22smart-gantt%22%5D.downloads&url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json)](https://community.obsidian.md/plugins/smart-gantt)
[![Release](https://img.shields.io/github/v/release/nhannht/obsidian-smart-gantt?label=release)](https://github.com/nhannht/obsidian-smart-gantt/releases/latest)
[![License](https://img.shields.io/github/license/nhannht/obsidian-smart-gantt)](./LICENSE)

**[Website](https://smartgantt.nhannht.io.vn)** | **[Community store](https://community.obsidian.md/plugins/smart-gantt)** | **[Changelog](./CHANGELOG.md)**

</div>

---

## Install

Smart Gantt is live on the Obsidian community plugin store.

- In Obsidian: **Settings -> Community plugins -> Browse**, search for **Smart Gantt**, install and enable.
- Or one click from your browser: [Add to Obsidian](https://obsidian.md/plugins?id=smart-gantt).

[![Smart Gantt on the Obsidian community store](./showcase/store-listing.png)](https://community.obsidian.md/plugins/smart-gantt)

## What it does

- Tracks every task across your vault - no plugin-specific syntax to learn.
- Understands dates written in plain language ("due next monday", "tomorrow"), Tasks/Abyss Tasks emoji dates, bare ISO dates, and Dataview `[start:: ]` / `[due:: ]` fields.
- Renders them as an interactive Gantt chart: drag a bar to reschedule and the date is rewritten in your note, resize edges to change start/end, zoom Day/Week/Month/Quarter.
- Click any bar to jump straight to the task in its note.
- Works on desktop and mobile.

## Changes on this branch

The `feat/ordered-task-date-ranges` branch adds:

- **Ordered date ranges** — when a task line contains two dates (with Abyss/Tasks emojis or bare `YYYY-MM-DD`), the first is the bar's **start** and the second is its **end**, for example `🛫 2026-12-15 ✅ 2026-12-17`. A single Tasks `🛫`/`📅` date stays a one-day bar, and Dataview `[start:: ]` / `[due:: ]` fields keep their named semantics.
- **Text-only Gantt labels** — labels stop before the first emoji; date emojis, dates, priorities, IDs, dependency metadata, and everything after that emoji are not shown. The leading `[/]` marker of in-progress tasks is also removed from labels.
- **In-progress tasks stay visible** — tasks marked `- [/]` are treated as open/in-progress and stay in the Gantt chart when todo tasks are shown. Checking one in the task list rewrites its checkbox to `[x]` or back to `[ ]`.
- **Source-preserving edits** — dragging or resizing a bar rewrites only the first two date values in place, preserving the original emojis (`🛫`, `✅`, etc.), optional `HH:mm` suffixes, later date metadata, and all other text.

## Use it two ways

### The sidebar view

Open the Smart Gantt view from the right sidebar and every dated task in your vault shows up on one timeline.

![Smart Gantt sidebar in dark theme](./showcase/sidebar-dark.png)

### A gantt code block

Drop a `gantt` code block anywhere in a note to embed a chart scoped to that document:

````markdown
```gantt

```
````

![Gantt code block in light theme](./showcase/block-light.png)

Right click (hold on mobile) the chart to open the settings view. Settings are stored as JSON inside the code block, so you can also edit them by hand.

## Limitations

Smart Gantt tracks lines with a checkbox that contain something interpretable as a time or time range. Its natural language parsing is good, not psychic:

- A bare year like "2024" is not enough context - write the date a bit more clearly.
- Time of day must come after the date: `Sat Aug 17 2024 9 AM` works; `9 AM Aug 17 2024` parses as two separate points in time.
- Relative phrases ("today", "tomorrow", "last friday") technically work but re-anchor to the current moment every refresh, which is rarely what you want.

## License

[MIT](./LICENSE)
