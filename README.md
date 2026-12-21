<p align="center">
  <img src="./client/public/assets/briefready-logo.png" alt="BriefReady — From a messy request to a clear, shared brief." width="420" />
</p>

<h1 align="center">BriefReady</h1>

<p align="center">
  <strong>From a messy request to a clear, shared brief.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Stack-MERN%20(TypeScript)-2F3CFF?style=flat-square" alt="Stack: MERN (TypeScript)" />
  <img src="https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-FFD23F?style=flat-square&labelColor=111111" alt="Frontend: React 19 + Vite" />
  <img src="https://img.shields.io/badge/Backend-Express%20%2B%20MongoDB-5CE08A?style=flat-square&labelColor=111111" alt="Backend: Express + MongoDB" />
  <img src="https://img.shields.io/badge/Tests-14%2F14%20Passing%20(Vitest)-5CE08A?style=flat-square&labelColor=111111" alt="Tests: 14/14 Passing" />
  <img src="https://img.shields.io/badge/License-MIT-FFC53D?style=flat-square&labelColor=111111" alt="License: MIT" />
</p>

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Product Preview](#2-product-preview)
3. [Key Features](#3-key-features)
4. [How BriefReady Works](#4-how-briefready-works)
5. [Technology Stack](#5-technology-stack)
6. [System Architecture](#6-system-architecture)
7. [Project Directory Structure](#7-project-directory-structure)
8. [Installation and Local Setup](#8-installation-and-local-setup)
9. [Environment Variables](#9-environment-variables)
10. [API Documentation](#10-api-documentation)
11. [Data Models](#11-data-models)
12. [Requirement Classification and Evidence Verification](#12-requirement-classification-and-evidence-verification)
13. [Privacy and Security](#13-privacy-and-security)
14. [Testing](#14-testing)
15. [Performance and Optimization](#15-performance-and-optimization)
16. [Responsible Design and Limitations](#16-responsible-design-and-limitations)
17. [Roadmap](#17-roadmap)
18. [Team and Contributions](#18-team-and-contributions)
19. [Acknowledgements and Disclosures](#19-acknowledgements-and-disclosures)
20. [License](#20-license)

---

## 1. Project Introduction

**BriefReady** is a full-stack MERN (MongoDB, Express, React, Node.js) application built with TypeScript that transforms unstructured client messages into structured, evidence-backed project briefs, deliverables checklists, and prioritized client clarification questions.

### The Problem

Freelancers, small agencies, consultants, and student teams frequently receive project requests via informal emails or chat messages. These messages often contain vague adjectives (*"simple and modern"*), relative timelines (*"next week"*, *"ASAP"*), and omitted decisions (budget, content ownership, revision rounds, approval process). Guessing what the client meant leads to scope creep, rework, and disputes.

### How BriefReady Solves It

BriefReady enforces a strict **Evidence Rule** (*"No quote, no confirmed"*):

- **Confirmed** requirements are only accepted when backed by a verifiable quotation from the client's original message.
- **Unclear** statements are flagged with the exact phrase, ambiguity reason, and a suggested question.
- **Missing** project decisions are surfaced from predefined `website` and `general` project checklists with `"Not mentioned in the original request."` — never fabricated.
- From those verified requirements, BriefReady compiles an editable 7-section **Project Brief**, a **Deliverables Checklist**, and up to **7 prioritized Client Questions**.

---

## 2. Product Preview

Official brand asset: [`./client/public/assets/briefready-logo.png`](./client/public/assets/briefready-logo.png)

### Landing Page (`/`)
![BriefReady Landing Page](./docs/screenshots/landing.png)

### Workspace (`/analyze`)
![BriefReady New Analysis Workspace](./docs/screenshots/workspace.png)

### Requirement Analysis (`/results`)
![BriefReady Requirement Analysis Results](./docs/screenshots/results.png)

### Project Brief (`/brief`)
![BriefReady Project Requirements Report](./docs/screenshots/brief.png)

### Deliverables Checklist (`/checklist`)
![BriefReady Deliverables Checklist](./docs/screenshots/checklist.png)

### Client Questions (`/questions`)
![BriefReady Client Questions](./docs/screenshots/questions.png)

### Mobile Experience (`< 768px`)
*Responsive 5-tab mobile navigation (`New`, `Results`, `Brief`, `Tasks`, `Ask`) and stacked card views are implemented in [`briefready.css`](./client/src/styles/briefready.css) (mobile screenshot can be added to `docs/screenshots/mobile.png`).*

---

## 3. Key Features

### Implemented Features

1. **Project Request Input** (`/analyze` & `/`)
   - Multiline request editor with live character counter (`0 / 6,000`), `Clear` button, `Ctrl+Enter` / `Cmd+Enter` submit shortcut, and `sessionStorage` draft preservation across navigation.
   - `Website` and `General Project` type selector.
   - One-click **Bakery Sample** insertion (does not auto-analyze, allowing editing before submission).
2. **Deterministic Requirement Analysis** (`RequirementAnalyzer`)
   - Single-pass $O(N)$ scanning separating requirements into **Confirmed**, **Unclear**, and **Missing**.
   - Detects vague quality terms, relative deadlines, unspecified quantities, ambiguous functionality, conflicting instructions, and unclear responsibilities.
3. **Evidence Verification & Source Highlighting** (`QuoteVerifier` + `/results`)
   - Exact, case-normalized, whitespace-normalized, and punctuation-normalized quote verification.
   - Unverifiable manually added quotes are flagged `verified: false` (`Needs review`).
   - Clicking a Confirmed or Unclear requirement highlights and scrolls to its exact quote in the original message.
   - Full editing, deletion, and status reclassification (`CONFIRMED` / `UNCLEAR` / `MISSING`) while preserving requirement IDs.
4. **Project Brief Generator** (`BriefCompiler` + `/brief`)
   - 7-section report: *Project Overview*, *Confirmed Deliverables*, *Functional Requirements*, *Constraints and Deadlines*, *Responsibilities*, *Pending Decisions*, and *Definition of Done*.
   - Unresolved fields explicitly display `"To be confirmed"`.
   - Inline section editing, adding/removing sections, `Save` to MongoDB, `Reset` (with confirmation), and `Copy brief`.
5. **Deliverables Checklist** (`ChecklistService` + `/checklist`)
   - Automatically generated from Confirmed deliverables and key Pending decisions.
   - Add, edit, delete (without deleting the source requirement), toggle completion, filter (`All` / `Confirmed` / `Pending`), live progress bar, and `Copy checklist`.
6. **Client Question Generator** (`QuestionGenerator` + `/questions`)
   - Up to 7 deduplicated, actionable questions grouped into `Critical`, `Important`, and `Optional`.
   - Copy individual questions, `Copy all`, edit text/reason, change priority, or delete.
7. **Multi-Format Document Export** (`DownloadDropdown`)
   - **DOCX** (`.docx` with headings, tables, metadata, yellow `To be confirmed` highlights, and embedded logo).
   - **PDF** (`.pdf` with print-ready tables, yellow highlights, embedded logo, and `Page X of Y` numbering).
   - **Markdown** (`.md` preserving headings, tables, lists, and unresolved labels).
   - Dynamic filenames formatted as `BriefReady_<Project_Title>.<ext>`.
8. **Responsive Desktop & Mobile Experience**
   - Neo-brutalist design (`#FFF4E0` cream, `#2F3CFF` electric blue, `#FFD23F` yellow, `#111111` ink) with `Space Grotesk`, `Inter`, and `IBM Plex Mono` typography.
   - Desktop left sidebar (`>= 768px`) and mobile 5-tab bar (`New`, `Results`, `Brief`, `Tasks`, `Ask` on `< 768px`).

### Planned Features

- Optional LLM-assisted semantic extraction alongside deterministic quote verification (see [Roadmap](#17-roadmap)).

---

## 4. How BriefReady Works

```mermaid
flowchart TD
    A[Client Request] --> B[Input Validation: 1-6000 chars]
    B --> C[RequirementAnalyzer: O-N Single-Pass Scan]
    C --> D[Requirement Classification]
    D --> E[Confirmed]
    D --> F[Unclear]
    D --> G[Missing]
    E --> H[QuoteVerifier: Exact and Normalized Match]
    F --> H
    G --> I[Not mentioned in original request]
    H --> J[BriefCompiler / ChecklistService / QuestionGenerator]
    I --> J
    J --> K[Interactive Workspace: Results, Brief, Checklist, Questions]
    K --> L[Export: DOCX, PDF, Markdown, Clipboard]
```

**Core Principle**: Assumptions are never silently presented as confirmed facts. Unresolved or unquoted items remain visibly marked `"To be confirmed"` until the user verifies or edits them.

---

## 5. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite 6 | Component UI, strict static typing, fast HMR and code-split production builds |
| **Routing & HTTP** | React Router v7, Axios | Multi-screen workspace routing and typed API communication with timeout handling |
| **State Management** | Zustand | Lightweight centralized client state with `sessionStorage` draft persistence |
| **Styling & Fonts** | Custom CSS (`briefready.css`), Google Fonts (`Space Grotesk`, `Inter`, `IBM Plex Mono`) | Preserves the neo-brutalist visual system across desktop and mobile |
| **Document Export** | `docx`, `jspdf`, `jspdf-autotable` | Client-side `.docx` and `.pdf` generation (dynamically imported on demand) |
| **Backend** | Node.js, Express 4, TypeScript | REST API server with modular routes, controllers, services, and error middleware |
| **Database** | MongoDB, Mongoose 8 | Persistent document storage for analyses, requirements, briefs, checklists, and questions |
| **Validation** | Zod | Runtime request payload validation and 6,000-character enforcement |
| **Testing** | Vitest, Supertest | Unit tests for core engines and integration tests against MongoDB |
| **AI Provider** | *None integrated (Deterministic Engine)* | Current version uses deterministic rule-based parsing and quote verification with zero external AI API calls |

---

## 6. System Architecture

```mermaid
flowchart LR
    subgraph Client [React + TypeScript + Vite]
        UI[Pages: Landing, Analyze, Results, Brief, Checklist, Questions]
        Store[Zustand Store]
        API[Axios Client]
        Exp[Lazy Exporters: DOCX, PDF, Markdown]
    end

    subgraph Server [Node.js + Express + TypeScript]
        Routes[analysisRoutes]
        Ctrl[AnalysisController]
        Val[Zod Validators]
        Svc[AnalysisService]
        Eng[Engines: RequirementAnalyzer, QuoteVerifier, BriefCompiler, ChecklistService, QuestionGenerator]
    end

    DB[(MongoDB: Analysis Collection)]

    UI --> Store
    Store --> API
    UI --> Exp
    API -->|HTTP JSON /api/analyses| Routes
    Routes --> Ctrl
    Ctrl --> Val
    Ctrl --> Svc
    Svc --> Eng
    Svc --> DB
```

- **Frontend**: Presentation components remain decoupled from database logic. All mutations go through `useAnalysisStore` -> `analysisApi` -> Express REST API.
- **Backend**: Express routes delegate to `AnalysisController` (request parsing/response) -> `AnalysisService` (orchestration & persistence) -> domain services (`RequirementAnalyzer`, `QuoteVerifier`, `BriefCompiler`, `ChecklistService`, `QuestionGenerator`).
- **Exporters**: `DocxExporter`, `PdfExporter`, and `MarkdownExporter` consume a single unified `StructuredBriefDocument` built by `briefDocumentBuilder.ts`.

---

## 7. Project Directory Structure

```text
Briefready/
├── .env.example
├── .gitignore
├── package.json
├── PERFORMANCE_AUDIT.md
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── public/
│   │   └── assets/
│   │       ├── briefready-logo.png
│   │       └── briefready-logo.webp
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── components/
│       │   ├── WorkspaceLayout.tsx
│       │   └── brief/
│       │       ├── BriefDocument.tsx
│       │       ├── BriefEditor.tsx
│       │       ├── BriefMetadata.tsx
│       │       ├── BriefSection.tsx
│       │       └── DownloadDropdown.tsx
│       ├── exporters/
│       │   ├── DocxExporter.ts
│       │   ├── MarkdownExporter.ts
│       │   └── PdfExporter.ts
│       ├── pages/
│       │   ├── AnalyzePage.tsx
│       │   ├── BriefPage.tsx
│       │   ├── ChecklistPage.tsx
│       │   ├── LandingPage.tsx
│       │   ├── QuestionsPage.tsx
│       │   └── ResultsPage.tsx
│       ├── services/
│       │   └── api.ts
│       ├── store/
│       │   └── useAnalysisStore.ts
│       ├── styles/
│       │   └── briefready.css
│       ├── types/
│       │   └── analysis.ts
│       └── utils/
│           ├── briefDocumentBuilder.ts
│           ├── clipboard.ts
│           └── logoLoader.ts
└── server/
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── app.ts
        ├── server.ts
        ├── __tests__/
        │   └── api.test.ts
        ├── config/
        │   └── db.ts
        ├── controllers/
        │   └── analysisController.ts
        ├── middleware/
        │   └── errorHandler.ts
        ├── models/
        │   └── Analysis.ts
        ├── routes/
        │   └── analysisRoutes.ts
        ├── services/
        │   ├── AnalysisService.ts
        │   ├── BriefCompiler.ts
        │   ├── ChecklistService.ts
        │   ├── QuestionGenerator.ts
        │   ├── QuoteVerifier.ts
        │   ├── RequirementAnalyzer.ts
        │   └── __tests__/
        │       └── briefready.test.ts
        ├── types/
        │   └── analysis.ts
        └── validators/
            └── analysisValidator.ts
```

---

## 8. Installation and Local Setup

### Prerequisites

- **Node.js**: v20+ (verified on v24.14.0)
- **npm**: v10+ (verified on v11.9.0)
- **MongoDB**: Running locally on `mongodb://127.0.0.1:27017` (or provide a `MONGODB_URI`)

### Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/kadz23dev/BriefReady.git
   cd BriefReady
   ```

2. **Install dependencies** (root, server, and client)
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

3. **Configure environment variables**
   Create `server/.env` based on `.env.example`:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://127.0.0.1:27017/briefready
   CLIENT_ORIGIN=http://localhost:5173,http://localhost:5174
   ```

4. **Start the application**
   Run both the Express API (`:5000`) and Vite dev server (`:5173` / `:5174`) concurrently:
   ```bash
   npm run dev
   ```
   Or start them separately:
   ```bash
   npm run dev:server
   npm run dev:client
   ```

5. **Open in browser**
   Visit `http://localhost:5173` (or the port printed by Vite if `5173` is already occupied).

### Available Root Scripts (`package.json`)

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `concurrently "npm run dev:server" "npm run dev:client"` | Starts backend and frontend dev servers |
| `npm run build` | `npm --prefix server run build && npm --prefix client run build` | Compiles TypeScript server and Vite production bundle |
| `npm test` | `npm --prefix server test` | Runs Vitest unit and integration tests |
| `npm run typecheck` | `npm --prefix server run typecheck && npm --prefix client run typecheck` | Runs `tsc --noEmit` on server and client |

---

## 9. Environment Variables

Source of truth: [`.env.example`](./.env.example).

| Variable | Purpose | Required | Default |
|---|---|---|---|
| `PORT` | Express API listening port | No | `5000` |
| `NODE_ENV` | Runtime environment (`development` / `production`) | No | `development` |
| `MONGODB_URI` | MongoDB connection string | Yes (for persistence) | `mongodb://127.0.0.1:27017/briefready` |
| `CLIENT_ORIGIN` | Allowed CORS origin(s), comma-separated | No | `http://localhost:5173,http://localhost:5174` |
| `VITE_API_BASE_URL` | Optional frontend API base URL override | No | `/api` (proxied by Vite to `:5000`) |

> Never commit `.env`, `server/.env`, or `client/.env`. All `.env` files are excluded in `.gitignore`.

---

## 10. API Documentation

Base URL: `/api`

### Health Check
- **`GET /api/health`**
  - **Response (`200 OK` / `503 Service Unavailable`)**:
    ```json
    { "status": "ok", "database": "connected" }
    ```

### Analyses & Project Brief
- **`POST /api/analyses`** — Create and analyze a new client request.
  - **Body**:
    ```json
    {
      "originalRequest": "I need a 5-page website for my bakery...",
      "projectType": "website"
    }
    ```
  - **Response (`201 Created`)**: Full `Analysis` JSON object (`id`, `originalRequest`, `projectType`, `status`, `requirements`, `brief`, `checklist`, `questions`, `createdAt`, `updatedAt`).
  - **Errors**: `400 VALIDATION_ERROR` (empty, whitespace-only, or `> 6000` characters).

- **`GET /api/analyses/:id`** — Fetch an existing analysis by MongoDB ObjectId.
  - **Errors**: `400 INVALID_ID`, `404 ANALYSIS_NOT_FOUND`.

- **`PATCH /api/analyses/:id`** — Update brief edits, reset brief (`resetBrief: true`), change `projectType`, or add a requirement / checklist item / question.
  - **Body (example — saving brief edits)**:
    ```json
    {
      "brief": {
        "title": "Bakery Website",
        "clientName": "Sweet Crumbs",
        "sections": [
          { "id": "s1", "key": "overview", "heading": "1. Project overview", "content": "..." }
        ]
      }
    }
    ```

- **`POST /api/analyses/:id/reanalyze`** — Re-run `RequirementAnalyzer`, `BriefCompiler` (preserving `userEdited` briefs), `ChecklistService`, and `QuestionGenerator`.

- **`DELETE /api/analyses/:id`** — Delete an analysis (`204 No Content`).

### Requirements
- **`PATCH /api/analyses/:id/requirements/:requirementId`** — Edit title, description/reason, quote, suggested question, or reclassify `status` (`CONFIRMED` / `UNCLEAR` / `MISSING`) while preserving `requirementId`. Re-verifies quotes via `QuoteVerifier` and propagates updates to brief, checklist, and questions.
- **`DELETE /api/analyses/:id/requirements/:requirementId`** — Remove a requirement and update dependent outputs.

### Checklist
- **`PATCH /api/analyses/:id/checklist/:itemId`** — Toggle `completed`, or update `title`, `description`, or `status` (`CONFIRMED` / `PENDING`).
- **`DELETE /api/analyses/:id/checklist/:itemId`** — Delete a checklist item without deleting its source requirement.

### Client Questions
- **`PATCH /api/analyses/:id/questions/:questionId`** — Edit `text`, `priority` (`CRITICAL` / `IMPORTANT` / `OPTIONAL`), or `reason`.
- **`DELETE /api/analyses/:id/questions/:questionId`** — Delete a question.

---

## 11. Data Models

MongoDB collection: `analyses` ([`server/src/models/Analysis.ts`](./server/src/models/Analysis.ts)).

- **Indexes**: `{ createdAt: -1 }` and `{ projectType: 1, createdAt: -1 }`.
- **Root Document (`Analysis`)**:
  - `originalRequest` (`String`, required, `maxlength: 6000`)
  - `projectType` (`'website' | 'general'`)
  - `status` (`'completed' | 'draft'`)
  - `requirements`: `{ confirmed: ConfirmedRequirement[], unclear: UnclearRequirement[], missing: MissingRequirement[] }`
    - Confirmed items store `id`, `title`, `description`, `category`, `quote`, `status: 'CONFIRMED'`, `verified`, `needsReview`.
    - Unclear items store `id`, `title`, `quote`, `reason`, `reasonCode`, `suggestedQuestion`, `status: 'UNCLEAR'`, `verified`.
    - Missing items store `id`, `title`, `quote: 'Not mentioned in the original request.'`, `whyItMatters`, `suggestedQuestion`, `status: 'MISSING'`.
  - `brief`: `{ title, clientName, statusLabel, dateLabel, sections[], userEdited, lastCompiledAt }`
  - `checklist`: `[{ id, title, description, status: 'CONFIRMED' | 'PENDING', sourceRequirementId, completed }]`
  - `questions`: `[{ id, text, priority: 'CRITICAL' | 'IMPORTANT' | 'OPTIONAL', relatedRequirementId, reason }]`
  - `createdAt`, `updatedAt` (Mongoose timestamps)

---

## 12. Requirement Classification and Evidence Verification

BriefReady currently uses a **deterministic, rule-based NLP/regex pipeline** (`RequirementAnalyzer` + `QuoteVerifier`) rather than an external LLM API:

- **Confirmed (`CONFIRMED`)**: Extracted only when an explicit phrase matches in the original message and passes `QuoteVerifier.verify()` (exact, case-insensitive, whitespace-normalized, or punctuation-normalized match).
- **Unclear (`UNCLEAR`)**: Flags ambiguous adjectives (`modern`, `simple`, `clean`, etc.), relative deadlines (`next week`, `ASAP`, `before 26 January`), unspecified quantities (`a few pages`), ambiguous functionality (e.g., online ordering without payment method), unclear responsibilities, and contradictory instructions.
- **Missing (`MISSING`)**: Checks coverage against 15 predefined `website` or 13 `general` requirement templates using a `Set<string>` lookup. Uncovered items are marked `"Not mentioned in the original request."`.
- **Responsible Design**: BriefReady never fabricates source quotations or treats assumptions as confirmed requirements. Manually entered requirements with unverified quotes are marked `verified: false` and `needsReview: true`.

---

## 13. Privacy and Security

- **Zero External AI Transmission**: Client messages are processed locally by the Express backend and stored in your configured MongoDB instance — no third-party AI API keys or external LLM calls are made.
- **Secrets Management**: `.env` files are excluded from Git via `.gitignore`; `.env.example` contains only non-sensitive defaults.
- **Input & Payload Protection**: Zod schemas enforce non-empty, non-whitespace-only strings up to `6,000` characters, and Express limits JSON payloads to `64kb`.
- **Safe Error Handling**: Mongoose cast/network errors and Zod validation errors are mapped to clean JSON error responses without exposing stack traces or database credentials.
- **User Guidance**: Users are reminded in the UI to only paste client information they are authorized to share.

---

## 14. Testing

### Automated Tests (Vitest + Supertest)

Run all backend unit and MongoDB integration tests:

```bash
npm test
```

Latest verified run: **14 / 14 tests passing** across 2 test files:
- [`server/src/services/__tests__/briefready.test.ts`](./server/src/services/__tests__/briefready.test.ts) (12 unit tests): Empty/whitespace requests, simple & detailed website analysis, vague design terms, relative deadlines, missing responsibilities, contradictory requirements, deduplication, quote verification/rejection, brief compilation & `userEdited` preservation, checklist progress, and max-7 prioritized question generation.
- [`server/src/__tests__/api.test.ts`](./server/src/__tests__/api.test.ts) (2 integration suites): Invalid/oversized (`>6000`) API rejections, 400/404 handling, full CRUD lifecycle, unverifiable quote flagging, requirement status reclassification preserving ID, and checklist deletion without removing source requirements.

### Type Checking & Build Verification

```bash
npm run typecheck
npm run build
```

### Manual Testing Checklist

- Desktop (`>= 768px`) and mobile (`< 768px`) navigation and responsive layouts.
- Bakery sample insertion, quote highlighting on `/results`, inline brief editing, and `.docx` / `.pdf` / `.md` file downloads.

---

## 15. Performance and Optimization

Detailed complexity analysis is documented in [`PERFORMANCE_AUDIT.md`](./PERFORMANCE_AUDIT.md):

| Operation | Complexity | Key Optimization |
|---|---|---|
| **Requirement Scanning** | $O(N)$ time, $O(K)$ output space | Precompiled regexes, single source normalization per analysis, `Set<string>` deduplication |
| **Quote Verification** | $O(N)$ once + $O(M)$ per quote | Reuses pre-normalized source text across all extracted quotes |
| **Brief Compilation** | $O(1)$ if `userEdited`, else $O(K)$ | Early return on `userEdited`; consolidated 7+ `.filter()` passes into 1 loop per array |
| **Checklist & Questions UI** | $O(K)$ single-pass `useMemo` | Grouped items and computed completion percentage in 1 pass per state change |
| **Frontend Initial Bundle** | `384.96 kB` (`120.52 kB` gzip) | Dynamic `import()` for `DocxExporter` (`206.94 kB`) and `PdfExporter` (`424.95 kB`), reducing initial JS by **62.3%** |

---

## 16. Responsible Design and Limitations

- **Human-in-the-Loop**: A matching quote proves where text came from, not that it was interpreted correctly; users retain final edit/delete/reclassify control over every requirement, brief section, checklist item, and question.
- **Current Limitations**:
  - Requirement extraction uses deterministic regex/rule patterns rather than an LLM, so highly idiomatic or domain-specific phrasing outside the rule set may require manual addition.
  - PDF export uses built-in Helvetica via `jspdf` rather than embedding custom `Space Grotesk` font glyphs.
  - Authentication/multi-user workspaces are not implemented in this version.

---

## 17. Roadmap

The following items are **planned** (not yet implemented):

- Optional LLM-assisted semantic extraction paired with mandatory `QuoteVerifier` grounding.
- Additional project-type templates (e.g., Mobile App, Branding, SaaS MVP).
- Version history and diffing for edited project briefs.
- User authentication and shared team workspaces.
- End-to-end Playwright browser test suite in CI.

---

## 18. Team and Contributions

| Member | Role | Contributions |
|---|---|---|
| **Piyush Kadam (Lead)** | UI/UX & Business Logic | Neo-brutalist UI/UX design system, React workspace architecture, project brief editor, and core requirement analysis & compiler business logic |
| **Tejas Ingle** | Backend / AI | Express & TypeScript REST API, MongoDB/Mongoose persistence layer, Zod validation, and analysis pipeline integration |
| **Lisha Talele** | Research | Requirement classification research, ambiguity & missing-scope discovery, and domain evaluation |
| **Yash Madane** | Rule & Quality | Evidence verification rules, ambiguity detection rules, and quality assurance testing |

---

## 19. Acknowledgements and Disclosures

- **Open-Source Libraries**: React, Vite, React Router, Zustand, Axios, Express, Mongoose, Zod, `docx`, `jspdf`, `jspdf-autotable`, Vitest, Supertest.
- **Fonts**: Google Fonts (`Space Grotesk`, `Inter`, `IBM Plex Mono`).
- **AI Assistance Disclosure**: Portions of the full-stack architecture, refactoring, documentation, and test scaffolding were developed with AI coding assistance, and verified via TypeScript checks, Vitest/Supertest, and Vite production builds.

---

## 20. License

This project is licensed under the **MIT License** — see the [`LICENSE`](./LICENSE) file for full details.
