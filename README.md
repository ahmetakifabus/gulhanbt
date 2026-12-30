# GülhanBT

Static site for the Turkish middle school course "Bilişim Teknolojileri ve Yazılım", grades 5 and 6: weekly lessons, tests, games, classroom tools and articles. The interface is Turkish.

## Build

    node build.mjs

Needs Node 20 or newer and no packages. The result is in `dist/`. Open `dist/index.html` directly, copy the folder to a USB stick, or upload it to any static host. It works without internet.

`node build.mjs --draft` checks the content without touching `dist/`. Add `--keep` to write `dist/` anyway.

## Where things are

- `content/plan.json`: school calendar, themes and the topic of every week. Move a week here when the yearly plan differs.
- `content/lessons/<grade>-<week>.json`: lesson text, activity, worksheet and questions. Theme tests draw from the same questions.
- `content/posts/*.json`: articles.
- `content/apps.json`, `src/games/`, `src/tools/`: games and classroom tools.
- `content/icons.json`: pixel icons, one character per pixel.
- `src/site.css`, `src/site.js`, `src/quiz.js`, `src/search.js`: shared look and behaviour.
- `tools/browser.mjs`: small Firefox driver for testing, no packages.

## Next school year

Change the dates in `terms` and `breaks` in `content/plan.json`. The build stops with a message if the calendar no longer gives 37 weeks, then the week lists need to be adjusted.

## Sources

Themes and outcomes: MEB, Bilişim Teknolojileri ve Yazılım Dersi (5-6) curriculum, 2025. Calendar: MEB, 2026-2027. Font: Lexend, SIL Open Font License 1.1.
