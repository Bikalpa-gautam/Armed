# Armed: DTAC exam trainer

A multiple-choice trainer for the ETH Zürich and ICRC course **Digital Technologies and Armed Conflict** (HS 2026).

- 305 questions across Chapters 1 to 11: every question from the Week 1–11 Moodle quizzes and the IHL Kahoot, the HS 2025 quiz questions that were not repeated this year, and practice questions written from the lecture notes and slides.
- Learn mode gives feedback after each answer: the explanation and a table of related facts, with the correct row and your wrong pick highlighted (for example GC I to IV side by side).
- Exam mode is timed (1.5 minutes per question) and shows results and a full review at the end.
- Filter by chapter, by real course questions or practice questions, by your past mistakes or by questions you have not seen yet.
- Progress is stored in your browser only.

## Run it

Open `index.html` in a browser. No build step and no server needed.

To publish it with GitHub Pages: repository **Settings → Pages → Build and deployment → Deploy from a branch**, choose `main` and `/ (root)`.

## Files

- `index.html`, `style.css`, `app.js`: the app
- `data/cards.js`: the related-facts tables
- `data/q1-3.js`, `data/q4-5.js`, `data/q6-10.js`, `data/q6-8real.js`: the questions, as `[question, options, correct index, explanation, card]`

Built for personal exam revision. Course content belongs to its authors at ETH Zürich and the ICRC.
