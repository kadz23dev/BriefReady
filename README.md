# BriefReady — Full MERN Stack Application

**Clear scope before the first line of work.**  
BriefReady turns a messy client message into verified requirements (Confirmed, Unclear, Missing), an editable 7-section project brief, an interactive deliverables checklist, and prioritized client questions — while preserving the original neo-brutalist UI across desktop and mobile.

## Architecture

- **Frontend (`client/`)**: React 19, TypeScript, Vite, React Router, Axios, Zustand, custom neo-brutalist CSS (`Space Grotesk`, `#FFF4E0`, `#2F3CFF`, `#FFD23F`, `#5CE08A`, `#FFC53D`, `#FF8B7B`).
- **Backend (`server/`)**: Node.js, Express, TypeScript, MongoDB, Mongoose, Zod validation, Vitest + Supertest.
- **Core Services (`server/src/services/`)**:
  - `RequirementAnalyzer`: Deterministic $O(N)$ single-pass scanner with precompiled regexes and single source normalization per analysis.
  - `QuoteVerifier`: Exact, whitespace-normalized, case-normalized, and punctuation-normalized quotation verification.
  - `BriefCompiler`: Compiles a 7-section Project Brief strictly from Confirmed requirements, marking unresolved items `"To be confirmed"` and preserving user edits.
  - `ChecklistService`: Generates Confirmed & Pending deliverables and computes completion percentage.
  - `QuestionGenerator`: Generates up to 7 prioritized (`CRITICAL`, `IMPORTANT`, `OPTIONAL`), deduplicated client questions.

## Prerequisites

- Node.js 20+
- MongoDB running locally (default: `mongodb://127.0.0.1:27017/briefready`)

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```
2. Configure environment:
   - Copy `.env.example` values into `server/.env` (already preconfigured for local MongoDB on port 27017).
3. Run development servers (Express API on `:5000` + Vite client on `:5173`):
   ```bash
   npm run dev
   ```
4. Run tests and typechecks:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

## API Endpoints

- `GET /api/health` — Health & MongoDB connection check
- `POST /api/analyses` — Create and analyze a new client request
- `GET /api/analyses/:id` — Fetch an analysis by ID
- `PATCH /api/analyses/:id` — Update brief, reset brief, or add requirement/checklist/question
- `DELETE /api/analyses/:id` — Delete an analysis
- `POST /api/analyses/:id/reanalyze` — Re-run requirement analysis
- `PATCH /api/analyses/:id/requirements/:requirementId` — Edit or reclassify a requirement
- `DELETE /api/analyses/:id/requirements/:requirementId` — Delete a requirement
- `PATCH /api/analyses/:id/checklist/:itemId` — Update or toggle a checklist item
- `DELETE /api/analyses/:id/checklist/:itemId` — Delete a checklist item
- `PATCH /api/analyses/:id/questions/:questionId` — Edit or reprioritize a question
- `DELETE /api/analyses/:id/questions/:questionId` — Delete a question
