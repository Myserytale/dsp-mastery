# DSP Mastery (`FME3206 / MLE5178`)

An interactive, Nord-themed Digital Signal Processing tutor built for `FME3206 / MLE5178`. It unifies the full 16-module curriculum—lecture derivations, interactive math & glossary tooltips, quizzes, solved homeworks, lab walkthroughs, and exam prep—with an integrated PDF viewer and an in-browser WebAssembly Python IDE.

**Live deployment:** [https://serverfe.go.ro/dsp/](https://serverfe.go.ro/dsp/)

---

## Features

- **16 Aligned Curriculum Modules**
  - **Weeks 1–13:** Complete lecture derivations, conceptual intuition ("Big Picture"), key formulas, solved homework guides, interactive self-check quizzes, and lab walkthroughs.
  - **Python Walkthrough & 2024 Exam Prep:** Dedicated DSP Python reference module (`dspexam24d.pdf` walkthrough) plus an extra exam walkthrough module.
- **Interactive Math & Glossary Tooltips:** KaTeX-rendered display and inline LaTeX equations paired with hoverable DSP glossary definitions across every module.
- **Integrated PDF Viewer:** In-app viewer for lecture slides (`slides/`), homework problem sets (`homework/`), and lab notebooks (`labs/`) served directly alongside the study guide.
- **In-Browser Python IDE (WebAssembly):** Embedded Monaco Editor backed by Pyodide (`numpy`, `scipy`, `matplotlib`) so students can run DSP scripts, inspect plots, and test lab solutions directly in the browser without a local Python setup.

---

## Repository Layout

```text
dsp-mastery/
├── dsp-app/
│   ├── frontend/          # React 19 + TypeScript + Vite + Tailwind CSS + Monaco + Pyodide SPA
│   └── backend/           # Optional FastAPI + ChromaDB RAG helper & ingestion scripts
├── slides/                # Course lecture slide PDFs (dsp01.pdf–dsp13.pdf, dspexam24d.pdf)
├── homework/              # Homework problem sets organized by week (01/–12/)
├── labs/                  # Lab notebooks and PDFs organized by week (01/–13/)
├── bibliography/          # Compiled course reference handouts (slides-4up.pdf)
├── deploy.sh              # Lint, production build, rsync deploy & HTTPS smoke test for homeserver
└── README.md              # Project documentation
```

---

## Local Development

Prerequisites: Node.js (LTS recommended) and `npm`.

```bash
cd dsp-app/frontend
npm install
npm run dev
```

Vite serves the app locally under the `/dsp/` base path (configured in `dsp-app/frontend/vite.config.ts`).

### Common Frontend Scripts

Run from `dsp-app/frontend/`:

```bash
npm run dev       # Start the Vite development server with HMR
npm run lint      # Run ESLint across the frontend codebase
npm run build     # Type-check (tsc -b) and build production assets to dist/
npm run preview   # Preview the production build locally
```

---

## Homeserver Deployment

Production builds are hosted on `homeserver` under `/home/lev/server/dsp/` and served by Caddy at [https://serverfe.go.ro/dsp/](https://serverfe.go.ro/dsp/) (with `file_server { index presentation.html }`).

Deploy from the repository root:

```bash
./deploy.sh
```

What `./deploy.sh` does:

1. Runs `npm run lint` and `npm run build` in `dsp-app/frontend/`.
2. Cleans **only** stale hashed bundles inside `homeserver:/home/lev/server/dsp/assets/` (preserving `/home/lev/server/dsp/static/` and `/home/lev/server/dsp/pdfs/` untouched).
3. Syncs `dsp-app/frontend/dist/` to `homeserver:/home/lev/server/dsp/` via `rsync -av` (never using `--delete`).
4. Copies `/home/lev/server/dsp/index.html` to `/home/lev/server/dsp/presentation.html` so Caddy serves the updated entry point.
5. Executes a live HTTPS smoke test against `https://serverfe.go.ro/dsp/` on `homeserver`, verifying HTTP `200` and `/dsp/assets/` bundle references.
