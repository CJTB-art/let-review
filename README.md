# LET 2026 Review Board

React + Vite local study app for the Philippine Licensure Examination for Teachers.

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Adding PDF Reviewers

1. Drop PDFs into `public/reviewers/` (subfolders ok):
   ```
   public/reviewers/
   ├── math/algebra.pdf
   ├── profed/curriculum.pdf
   └── gened/english.pdf
   ```

2. Run the scanner:
   ```bash
   node scripts/scan-reviewers.js
   # or watch mode:
   node scripts/scan-reviewers.js --watch
   ```

## Adding Questions

1. Go to Claude.ai, upload a PDF screenshot, use the Import Prompt.
2. Save the generated JSON **next to the PDF with the same name**:
   ```
   public/reviewers/math/algebra.pdf
   public/reviewers/math/algebra.json
   ```
3. Re-run the scanner. The app shows question counts automatically.

## JSON Schema

```json
[
  {
    "id": "q1",
    "category": "Math Major",
    "question": "Question text",
    "choices": ["A", "B", "C", "D"],
    "correctIndex": 1,
    "explanation": "Formula used: Midpoint formula."
  }
]
```

Categories: `Math Major` | `ProfEd` | `GenEd`

For computation items, keep `explanation` formula-only, such as `Formula used: Section formula.` For GenEd/ProfEd conceptual items, use one short plain-text reason with no worked solution.

## Features

- **Home** — Flip clock countdown, today's topic, stats
- **Schedule** — Monthly calendar, assign category + topic + multiple PDFs per day
- **PDF Reader** — Full-screen viewer with Practice button
- **Practice** — One question at a time, instant feedback, result screen, Send to Mock Board
- **Mock Board** — Daily shuffled pool of all questions, resets at midnight
