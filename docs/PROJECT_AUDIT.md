# BriefReady — Complete Repository Audit (`docs/PROJECT_AUDIT.md`)

## 1. Existing Architecture

BriefReady is currently structured as a monorepo with a React/Vite frontend (`client/`) and a Node.js/Express/MongoDB backend (`server/`), managed via root `package.json` scripts (`dev`, `build`, `test`, `typecheck`).

- **Frontend (`client/`):** React 19, TypeScript, Vite 6, React Router v7, Zustand v5 (`useAnalysisStore`), Axios (`services/api.ts`), and client-side exporters (`docx`, `jspdf`, `jspdf-autotable`, Markdown).
- **Backend (`server/`):** Node.js, Express 4, TypeScript, Mongoose 8 (MongoDB), Zod 3, CORS, `dotenv`, and Vitest + Supertest for testing.
- **Visual Identity:** Neo-Brutalist design system (`client/src/styles/briefready.css`) with sharp `2px solid #111` borders, zero border-radius, high-contrast surfaces, `#FFF4E0` accents, custom `briefready-logo.png`/`webp` assets, and responsive desktop/mobile layouts.

---

## 2. Frontend Component Inventory

### Pages (`client/src/pages/`)
| Component | Route | Purpose & Current State |
|---|---|---|
| `LandingPage.tsx` | `/` | Hero, value proposition, Neo-Brutalist layout, CTA to `/analyze`. |
| `AnalyzePage.tsx` | `/analyze` | Textarea for pasted client request (`MAX_REQUEST_CHARS = 6000`), bakery sample button, project type selector (`website`, `general`), Clear & Analyze buttons, `Ctrl+Enter` shortcut. |
| `ResultsPage.tsx` | `/results` | Displays Original Request with highlighted evidence quotes, Confirmed / Unclear / Missing requirement sections, inline editing, status correction, add/delete requirements, re-analyze trigger. |
| `BriefPage.tsx` | `/brief` | Editable Project Brief with section navigation, metadata (`title`, `clientName`), section add/edit/remove, Save, Reset to compiled brief, Copy Markdown, and `DownloadDropdown`. |
| `ChecklistPage.tsx` | `/checklist` | Deliverables checklist with completion toggle, progress percentage bar, add/edit/delete items, status badges (`CONFIRMED` / `PENDING`). |
| `QuestionsPage.tsx` | `/questions` | Prioritized client questions (`CRITICAL`, `IMPORTANT`, `OPTIONAL`), add/edit/delete, copy individual & copy all questions. |

### Shared & Brief Components (`client/src/components/`)
| Component | Purpose |
|---|---|
| `WorkspaceLayout.tsx` | Top bar, navigation tabs, mobile responsive drawer/nav, toast notifications. |
| `brief/BriefDocument.tsx` | Renders `BriefMetadata` and `BriefSection` list. |
| `brief/BriefMetadata.tsx` | Editable brief title, client name, status label, date label. |
| `brief/BriefSection.tsx` | Section card with inline edit/save/cancel/delete via `BriefEditor`. |
| `brief/BriefEditor.tsx` | Textarea/input editor for brief sections. |
| `brief/DownloadDropdown.tsx` | Neo-Brutalist dropdown menu triggering `DocxExporter`, `PdfExporter`, and `MarkdownExporter`. |

### State, API & Exporters
- `store/useAnalysisStore.ts`: Zustand store managing `analysis`, `draftRequest`, `projectType`, `isAnalyzing`, `isSaving`, `error`, toast state, and `localStorage` persistence of active analysis ID.
- `services/api.ts`: Axios client (`timeout: 15000`, `VITE_API_BASE_URL || '/api'`).
- `exporters/`: `DocxExporter.ts`, `PdfExporter.ts`, `MarkdownExporter.ts`, plus `utils/briefDocumentBuilder.ts`, `utils/clipboard.ts`, `utils/logoLoader.ts`.

---

## 3. Existing Working Functionality

1. **Full MERN CRUD & Persistence:** Creating, retrieving, updating, deleting, and reanalyzing `Analysis` documents in MongoDB (`AnalysisModel`).
2. **Deterministic Quote Verification (`QuoteVerifier.ts`):** Exact, case-insensitive, and normalized substring matching with `startIndex` / `endIndex` return values.
3. **Rule-Based Extraction (`RequirementAnalyzer.ts`):** Regex/pattern matching for website and general requests, plus missing-template checks.
4. **Brief Compilation (`BriefCompiler.ts`):** Compiles structured brief sections from Confirmed requirements while marking Unclear/Missing as `To be confirmed`, respecting `userEdited` flag.
5. **Checklist & Questions (`ChecklistService.ts`, `QuestionGenerator.ts`):** Generates checklist items and up to 7 prioritized questions.
6. **Frontend Exporters:** Working DOCX, PDF, and Markdown exports from the edited brief.

---

## 4. Missing Functionality & Gaps vs. Requirements

1. **No Gemini Flash AI Integration:** `@google/genai` is not installed or integrated. `RequirementAnalyzer.ts` currently relies solely on hardcoded regexes, which fails on arbitrary/unseen client phrasing, nuanced features, and complex requests.
2. **Missing Environment & Rate Limiting Infrastructure:**
   - No `server/src/config/env.ts` for validated env config (`GEMINI_API_KEY`, `GEMINI_MODEL`, `PORT`, `MONGODB_URI`, etc.).
   - No `server/src/middleware/rateLimiter.ts` or `validateRequest.ts`.
   - `.env.example` lacks `GEMINI_API_KEY` and `GEMINI_MODEL`.
3. **Contradiction Detection (`CONFLICT`):** No dedicated `contradictions` array in `Analysis` schema or UI handling to preserve both conflicting statements and flag them for human review.
4. **Quote Offset Persistence & Verification Status:** `QuoteVerifier` computes `startIndex`/`endIndex`, but `ConfirmedRequirement` / `UnclearRequirement` schemas do not persist `startOffset`, `endOffset`, or `verificationStatus` (`VERIFIED` | `INVALID` | `UNVERIFIED`).
5. **Configurable Multi-Category Missing Templates:** Currently limited to `website` and `general` templates; lacks dedicated templates for `mobile`, `ecommerce`, `uiux`, `software` (and automatic/template-driven detection without breaking the existing UI dropdown).
6. **Brief Sections Coverage:** `BriefCompiler` currently compiles 7 sections; needs to ensure all 9 required sections (Overview, Objectives, Confirmed Deliverables, Functional Requirements, Technical Constraints, Timeline & Deadlines, Responsibilities, Unresolved Decisions, Definition of Done) are cleanly covered.
7. **Checklist & Question Model Fields:**
   - Checklist items lack `createdAt` and `updatedAt` timestamps.
   - Questions lack `answered` (boolean) and optional `answer` (string) fields.
8. **Missing Dedicated REST Endpoints:**
   - `POST /api/analyses/:id/checklist`
   - `POST /api/analyses/:id/questions`
   (Currently only available via `PATCH /api/analyses/:id` with `addChecklistItem`/`addQuestion`).
9. **Client API Timeout:** `client/src/services/api.ts` uses `15000ms`, which can time out during Gemini Flash API calls.
10. **Missing Documentation Deliverables:** `docs/PROJECT_AUDIT.md` (created now), `docs/API_CONTRACT.md`, `docs/ARCHITECTURE.md`, `docs/TESTING_REPORT.md`.

---

## 5. Proposed Backend Architecture

```text
server/src/
  config/
    db.ts                # MongoDB connection
    env.ts               # Zod-validated environment configuration (GEMINI_API_KEY, GEMINI_MODEL, etc.)
  models/
    Analysis.ts          # Mongoose schema with contradictions, quote offsets, timestamps, question answers
  controllers/
    analysisController.ts
  routes/
    analysisRoutes.ts    # Includes dedicated POST /checklist and POST /questions
  services/
    geminiService.ts     # Official @google/genai SDK integration, structured JSON, prompt-injection guard, error mapping
    RequirementAnalyzer.ts # Orchestrates Gemini Flash + deterministic QuoteVerifier + MissingDetector
    QuoteVerifier.ts     # O(n + m) verification with startOffset, endOffset, verificationStatus
    MissingDetector.ts   # Configurable templates (website, mobile, ecommerce, uiux, software, general)
    BriefCompiler.ts     # 9-section brief compiler preserving userEdited
    ChecklistService.ts  # Checklist generation, timestamps, completion %
    QuestionGenerator.ts # Up to 7 prioritized questions + answer tracking
    AnalysisService.ts   # Persistence & coordination
  validators/
    analysisValidator.ts # Request & Gemini output Zod schemas
  middleware/
    errorHandler.ts      # Safe error formatting (no stack leaks)
    rateLimiter.ts       # Express rate limiter for AI/API endpoints
    validateRequest.ts   # Reusable Zod request validation middleware
```

---

## 6. Required API Contracts

- `POST /api/analyses` — Create & analyze request (Gemini Flash + QuoteVerifier + MissingDetector)
- `GET /api/analyses/:id` — Retrieve complete analysis
- `PATCH /api/analyses/:id` — Update brief, projectType, or add items
- `DELETE /api/analyses/:id` — Delete analysis
- `POST /api/analyses/:id/reanalyze` — Reanalyze with explicit confirmation (respecting `userEdited` brief)
- `PATCH /api/analyses/:id/requirements/:requirementId` — Update requirement / status
- `DELETE /api/analyses/:id/requirements/:requirementId` — Delete requirement
- `POST /api/analyses/:id/checklist` — Create checklist item
- `PATCH /api/analyses/:id/checklist/:itemId` — Update checklist item
- `DELETE /api/analyses/:id/checklist/:itemId` — Delete checklist item
- `POST /api/analyses/:id/questions` — Create question
- `PATCH /api/analyses/:id/questions/:questionId` — Update question (including `answered`/`answer`)
- `DELETE /api/analyses/:id/questions/:questionId` — Delete question

---

## 7. Integration Risks & Mitigations

1. **Missing or Invalid `GEMINI_API_KEY`:** If unavailable in local/CI environments, `geminiService` must throw a clear, user-friendly `503`/`502` error without crashing the server or exposing secrets, while deterministic unit tests can test `QuoteVerifier`, `MissingDetector`, `BriefCompiler`, `ChecklistService`, and `QuestionGenerator` independently.
2. **UI Preservation:** All backend enhancements must remain backward-compatible with existing frontend components and Neo-Brutalist CSS; any new fields (`contradictions`, `startOffset`, `answered`) must integrate seamlessly into existing pages without redesigning layouts.
3. **Gemini Latency & Rate Limits:** Increase client Axios timeout to `45000ms`, add backend timeout/retry/error mapping for `429` quota errors and `404`/`400` unavailable model errors.
4. **Prompt Injection:** Treat `originalRequest` strictly as untrusted data inside delimited XML/code tags in the Gemini prompt and validate output strictly with Zod + `QuoteVerifier`.

---

## 8. Implementation Priorities

1. **P0 — Dependencies & Config:** Install root/server/client `node_modules` + `@google/genai` + `express-rate-limit`; add `env.ts`, `.env.example`, `rateLimiter.ts`.
2. **P0 — Gemini Flash & Quote/Missing Engine:** Implement `geminiService.ts`, enhance `QuoteVerifier.ts` (offsets + status), extract `MissingDetector.ts` (multi-category templates), and add `contradictions` support.
3. **P1 — Brief, Checklist, Questions & Routes:** Upgrade `BriefCompiler` (9 sections), `ChecklistItem` timestamps, `ClientQuestion` answer fields, and dedicated `POST /checklist` & `POST /questions` endpoints.
4. **P1 — Frontend Integration:** Update `client/src/types/analysis.ts`, `api.ts` (45s timeout + new endpoints), and wire `contradictions` / `verificationStatus` / `answer` cleanly into existing Neo-Brutalist UI.
5. **P2 — Verification & Documentation:** Run full unit/integration tests, typechecks, production builds, E2E bakery acceptance test, and write `API_CONTRACT.md`, `ARCHITECTURE.md`, `TESTING_REPORT.md`, and `README.md`.
