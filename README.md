<div align="center">

# Critical Path Curriculum Analyzer

**Interactive web application modeling university curricula as a Directed Acyclic Graph (DAG) to detect critical graduation paths, compute CPM slack heatmaps, run what-if failure simulations, and optimize enrollment.**

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-F59E0B" alt="MIT License" /></a>
</p>

</div>

---

## Overview

Built for *Algorithm Analysis and Design* at the **Universidad Nacional del Altiplano (EPIS–UNAP)**, this application models the **2021 Systems Engineering curriculum** as a weighted prerequisite DAG (`src/data/episUnap2021.ts`). Students and academic advisors can visually inspect dependency chains, verify graph integrity, simulate failed courses, and generate optimal semester enrollment plans entirely in the browser.

---

## Algorithmic Pipeline

```mermaid
flowchart TD
    DAG["Curriculum DAG<br/>Courses & Prerequisite Edges<br/>(EPIS–UNAP 2021)"] --> VAL["Cycle & Integrity Check<br/>findDirectedCycleDfs<br/>verifyCurriculumIntegrity"]
    VAL --> LONG["Longest-Path Engines<br/>runBellmanFordNegativeOne (w = -1)<br/>runTopologicalSortDp"]
    LONG --> CPM["CPM Analysis<br/>computeCpmGraph<br/>Critical Path & Slack Heatmap"]
    CPM --> REC["Enrollment Recommender<br/>recommendEnrollment (Backtracking)<br/>simulateRealisticGraduation"]
    CPM --> WHATIF["Impact Analysis<br/>simulateWhatIfFailure"]
```

### Core Engine Modules (`src/engine/`)

| Module | Exported Functions | Role |
| --- | --- | --- |
| [`graphAlgorithms.ts`](src/engine/graphAlgorithms.ts) | `applyEdgeMutations`, `findDirectedCycleDfs`, `runBellmanFordNegativeOne`, `runTopologicalSortDp`, `verifyCurriculumIntegrity`, `computeCpmGraph` | Applies live edge mutations, detects prerequisite cycles via DFS, computes longest paths via Bellman-Ford (`w = -1`) and topological DP, and produces CPM earliest/latest times and slack values. |
| [`recommender.ts`](src/engine/recommender.ts) | `recommendEnrollment`, `simulateRealisticGraduation`, `analyzeCurriculum`, `simulateWhatIfFailure` | Computes optimal semester course selections under credit constraints using Backtracking, simulates realistic graduation timelines, and measures the ripple effect of failing a course. |
| [`curriculumValidator.ts`](src/engine/curriculumValidator.ts) | Curriculum structural validation helpers | Ensures prerequisite references and credit constraints remain consistent before running graph solvers. |
| [`algorithms.test.ts`](src/engine/algorithms.test.ts) | Automated test suite | Verifies cycle detection, Bellman-Ford vs. Topological DP equivalence, CPM slack, and recommender logic. |

---

## Project Structure

```text
ruta-critica-curricular/
├── public/
│   ├── assets/              # Reference curriculum documents
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── AlgorithmInspector.tsx   # Step-by-step algorithm execution view
│   │   ├── CourseSimulatorPanel.tsx # What-if failure simulator controls
│   │   ├── CurriculumMap.tsx        # Interactive DAG map with CPM slack heatmap
│   │   ├── ExportModal.tsx          # Export curriculum analysis results
│   │   ├── IntegrityView.tsx        # Cycle & prerequisite integrity diagnostics
│   │   ├── KpiStrip.tsx             # Summary KPIs (critical path, credits, semesters)
│   │   ├── ProgramSelectorBar.tsx   # Program & filter selector
│   │   ├── RecommenderView.tsx      # Optimal enrollment planner UI
│   │   └── TopBar.tsx               # Navigation header
│   ├── data/
│   │   └── episUnap2021.ts          # EPIS–UNAP 2021 curriculum graph dataset
│   ├── engine/                      # Pure TypeScript graph & optimization algorithms
│   ├── types/
│   │   └── curriculum.ts            # Shared TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Quick Start

### Prerequisites

- **Node.js 20+** and `npm`

### Installation & Commands

```bash
git clone https://github.com/JordanSoncco/ruta-critica-curricular.git
cd ruta-critica-curricular
npm install
npm run dev
```

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on `http://localhost:3000` |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Author & License

Developed by **Jordan Oliber Soncco Machaca** (Systems Engineering, Universidad Nacional del Altiplano — Puno).  
Distributed under the **MIT** License. See [LICENSE](LICENSE) for details.
