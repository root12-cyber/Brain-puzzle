Brain Puzzles — Simple Vanilla JS

Overview

A tiny collection of small brain puzzles implemented with plain HTML/CSS/JS. The app stores simple progress history in your browser's localStorage so you can track improvements over time.

Included puzzles

- Reaction Timer: measures your reaction time in milliseconds.
- Memory Grid: a 3x3 tile sequence memorization game (like a light-up sequence you repeat).
- Number Recall: digit-span style memory. A sequence of digits is shown; enter them back.

How data is stored

Each game stores an array of play records in localStorage under keys with prefix `bp_`:
- `bp_reaction` — array of objects { score: <ms>, t: <timestamp>, note? }
- `bp_memory` — array of objects { level: <n>, t: <timestamp>, note? }
- `bp_numbers` — array of objects { level: <n>, t: <timestamp>, note? }

Run / Try it

1. Open `index.html` in a modern browser (double-click or right-click -> Open with...). No build step is required.
2. Use the nav buttons to switch between Dashboard and games.
3. Play and your recent plays and best scores will show in the Dashboard.

Files

- `index.html` — main page and simple router buttons
- `styles.css` — minimal styles
- `app.js` — all application logic (vanilla JS)
- `README.md` — this file

Design notes and assumptions

- The app is intentionally small and self-contained so you can read and modify `app.js` easily.
- Scores are stored locally — no user accounts or server.
- The memory grid uses a 3x3 grid and keeps recent 200 records to avoid unbounded storage.

Possible next steps (optional)

- Add sound cues and accessibility labels for improved UX.
- Add charts to visualize improvements over time.
- Add difficulty settings and user profiles (would require a backend or export/import feature).

License

Public domain / use as you like.
