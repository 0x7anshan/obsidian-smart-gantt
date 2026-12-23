# Changes on this branch

- **Ordered date ranges** — when a task line contains two dates (with Abyss/Tasks emojis or bare `YYYY-MM-DD`), the first is the bar's **start** and the second is its **end**, for example `🛫 2026-12-15 ✅ 2026-12-17`. A single Tasks `🛫`/`📅` date stays a one-day bar, and Dataview `[start:: ]` / `[due:: ]` fields keep their named semantics.
- **Text-only Gantt labels** — labels stop before the first emoji; date emojis, dates, priorities, IDs, dependency metadata, and everything after that emoji are not shown. The leading `[/]` marker of in-progress tasks is also removed from labels.
- **In-progress tasks stay visible** — tasks marked `- [/]` are treated as open/in-progress and stay in the Gantt chart when todo tasks are shown. Checking one in the task list rewrites its checkbox to `[x]` or back to `[ ]`.
- **Source-preserving edits** — dragging or resizing a bar rewrites only the first two date values in place, preserving the original emojis (`🛫`, `✅`, etc.), optional `HH:mm` suffixes, later date metadata, and all other text.
