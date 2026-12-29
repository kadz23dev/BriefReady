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
9. [API Documentation](#9-api-documentation)
10. [Data Models](#10-data-models)
11. [Requirement Classification and Evidence Verification](#11-requirement-classification-and-evidence-verification)
12. [Privacy and Security](#12-privacy-and-security)
13. [Responsible Design and Limitations](#13-responsible-design-and-limitations)
14. [Roadmap](#14-roadmap)
15. [Team and Contributions](#15-team-and-contributions)
16. [Acknowledgements and Disclosures](#16-acknowledgements-and-disclosures)
17. [License](#17-license)

---

## 1. Project Introduction

**BriefReady** is a full-stack MERN (MongoDB, Express, React, Node.js) application built with TypeScript that turns unstructured client messages into evidence-backed project briefs, deliverables checklists, prioritized clarification questions, and a passwordless client review workflow.

### The Problem

Freelancers, small agencies, consultants, and student teams frequently receive project requests via informal emails or chat messages. These messages often contain vague adjectives (*"simple and modern"*), relative timelines (*"next week"*, *"ASAP"*), contradictory instructions, and omitted decisions (budget, content ownership, revision rounds, approval process). Guessing what the client meant leads to scope creep, rework, and disputes.

### How BriefReady Solves It

BriefReady pairs optional Gemini-assisted extraction with a strict deterministic **Evidence Rule** (*"No quote, no confirmed"*):

- **Confirmed** requirements are accepted only when backed by a verifiable quotation from the client's original message.
- **Unclear** statements are flagged with the exact phrase, ambiguity or conflict reason, and a suggested question.
- **Missing** project decisions are surfaced across **8 project categories** (`Website`, `E-commerce`, `Mobile App`, `Software`, `UI/UX`, `General`, `SaaS`, and `Branding`) with `"Not mentioned in the original request."` — never fabricated.
- From those verified requirements, BriefReady compiles an editable **9-section Project Brief** (exportable as DOCX, PDF, and Markdown), a **Deliverables Checklist**, up to **7 prioritized Client Questions**, and a shareable `/share/:token` **Client Review** link whose accepted responses sync back with `[Client-provided]` attribution.

---

## 2. Product Preview

Official brand asset: [`./client/public/assets/briefready-logo.png`](./client/public/assets/briefready-logo.png)

### Full Product Demo Video

[![BriefReady Full Product Demo](./docs/demo/briefready-preview.gif)](./docs/demo/briefready-demo.mp4)

> Click the preview above to watch the full **1440×860 HD MP4** ([`./docs/demo/briefready-demo.mp4`](./docs/demo/briefready-demo.mp4)) — 57s end-to-end walkthrough: Landing → Voice-to-Text & Category-Specific Sample → Live Gemini Analysis & Quote Highlights → 9-Section Brief (Copy, PDF Export, Approve & Version History/Audit Trail) → Checklist → Client Outreach (Share Link, Copy, Email) → Client Reply Auto-Sync & Live Client Review Portal.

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
   - Real-time voice-to-text dictation (`useVoiceDictation`) via a subtle microphone button in the request input.
   - Eight project categories: `Website`, `E-commerce`, `Mobile App`, `Software`, `UI/UX`, `General`, `SaaS`, and `Branding`.
   - Category-specific sample request insertion (does not auto-analyze, allowing editing before submission).

2. **Adaptive Project Intelligence** (`RequirementAnalyzer` + `MissingDetector`)
   - Domain-specific requirement analysis and templates for all supported project categories.
   - Dedicated SaaS requirement detection, including authentication, user roles, subscriptions, billing, multi-tenancy, security, integrations, usage limits, and data retention.
   - Dedicated Branding requirement detection, including target audience, logo deliverables, color palette, typography, brand guidelines, usage rights, and final source files.
   - Category-aware missing requirement detection and contradiction identification.
   - Category-specific sample requests to help users understand the expected input format.

3. **Requirement Analysis** (`RequirementAnalyzer`)
   - Separates project requirements into **Confirmed**, **Unclear**, and **Missing**.
   - Detects vague quality terms, relative deadlines, unspecified quantities, ambiguous functionality, conflicting instructions, and unclear responsibilities.
   - Combines Gemini-assisted extraction (when configured) with deterministic validation and requirement checks.

4. **Evidence Verification & Source Highlighting** (`QuoteVerifier` + `/results`)
   - Exact, case-normalized, whitespace-normalized, and punctuation-normalized quote verification.
   - Unverifiable manually added quotes are flagged `verified: false` (`Needs review`).
   - Clicking a Confirmed or Unclear requirement highlights and scrolls to its exact quote in the original message.
   - Full editing, deletion, and status reclassification (`CONFIRMED` / `UNCLEAR` / `MISSING`) while preserving requirement IDs.

5. **Project Brief Generator** (`BriefCompiler` + `/brief`)
   - Structured project brief generated from analyzed requirements and pending decisions.
   - Unresolved fields explicitly display `"To be confirmed"`.
   - Inline section editing, adding/removing sections, `Save` to MongoDB, `Reset` (with confirmation), and `Copy brief`.
   - Brief version snapshots, section-level diffing, one-click version restore (`POST /api/analyses/:id/brief/restore`), and audit log.
   - Accepted client responses can be incorporated into the brief with `[Client-provided]` attribution and change history.

6. **Deliverables Checklist** (`ChecklistService` + `/checklist`)
   - Automatically generated from Confirmed deliverables and key Pending decisions.
   - Add, edit, delete (without deleting the source requirement), toggle completion, filter (`All` / `Confirmed` / `Pending`), live progress bar, and `Copy checklist`.
   - Accepted client responses can update related checklist items.

7. **Client Question Generator** (`QuestionGenerator` + `/questions`)
   - Up to 7 deduplicated, actionable questions grouped into `Critical`, `Important`, and `Optional`.
   - Copy individual questions, `Copy all`, edit text/reason, change priority, or delete.

8. **Client Collaboration & Review Workflow** (`/questions` + `/share/:token`)
   - Generate a public, shareable review link for clients without requiring an account or login.
   - Clients can review the shared brief and submit responses to pending questions.
   - Project owners can accept, decline, or request clarification on client responses; declined and clarification-requested answers remain visible on `/share/:token` with the client's previous answer so they can submit a revised response (`Awaiting Review`) without creating duplicate records.
   - Accepted responses synchronize with relevant questions, brief content, and checklist items.
   - Client-provided changes are attributed and recorded in change history.
   - Share links support expiry and revocation.
   - Repeated submissions and duplicate actions are handled to prevent unintended duplicate updates.

9. **Email & WhatsApp Outreach**
   - Prepare client outreach messages containing the public review link.
   - Email sharing opens a pre-filled email draft through the user's configured mail application.
   - WhatsApp sharing prepares a message and opens WhatsApp with the encoded message.
   - Copy message and review-link fallbacks are available when browser or clipboard restrictions prevent automatic handoff.
   - Messages are never sent automatically; the user reviews and sends them manually.

10. **Analysis Quality Benchmarking**
    - Curated 48-case evaluation dataset covering eight project categories.
    - Measures extraction precision, recall and F1, quote accuracy, contradiction detection, pending-decision detection, missing coverage, and false missing rate.
    - Deterministic and optional AI-assisted evaluation modes.
    - Generates benchmark reports in Markdown and JSON.
    - Run the deterministic benchmark with `npm --prefix server run eval`.
    - Benchmark results describe performance on the curated evaluation dataset and should not be interpreted as a guarantee of real-world accuracy.

11. **Multi-Format Document Export** (`DownloadDropdown`)
    - **DOCX** (`.docx` with headings, tables, metadata, yellow `To be confirmed` highlights, and embedded logo).
    - **PDF** (`.pdf` with print-ready tables, yellow highlights, embedded logo, and `Page X of Y` numbering).
    - **Markdown** (`.md` preserving headings, tables, lists, and unresolved labels).
    - Dynamic filenames formatted as `BriefReady_<Project_Title>.<ext>`.

12. **Reliability & Error Handling**
    - Input validation and structured API error responses.
    - Handles malformed JSON, oversized request bodies, unsupported content types, and unavailable database connections.
    - Loading, error, empty, and retry states across relevant workflows.
    - Duplicate-action protection for operations such as saving, sharing, revoking, and reviewing client responses.
    - Refresh-safe result handling and improved handling of failed requests.

13. **Responsive Desktop & Mobile Experience**
    - Neo-brutalist design (`#FFF4E0` cream, `#2F3CFF` electric blue, `#FFD23F` yellow, `#111111` ink) with `Space Grotesk`, `Inter`, and `IBM Plex Mono` typography.
    - Desktop left sidebar (`>= 768px`) and mobile 5-tab bar (`New`, `Results`, `Brief`, `Tasks`, `Ask` on `< 768px`).

### Planned Features

- Expand the benchmark dataset with broader real-world project requests and additional edge cases.
- Improve semantic extraction and analysis quality using further evaluation and feedback.
- Expand client review capabilities with richer feedback workflows, improved response tracking, and more detailed change history.

---

## 4. How BriefReady Works

![How BriefReady Works](./docs/screenshots/workflow.png)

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
| **AI Provider** | Google Gemini Flash (`@google/genai`) | Server-side structured JSON extraction (`gemini-2.5-flash`) paired with deterministic quote verification and conflict/missing detection |

---

## 6. System Architecture

![BriefReady System Architecture](./docs/screenshots/architecture.png)

- **Frontend**: Presentation components remain decoupled from database logic. All mutations go through `useAnalysisStore` -> `analysisApi` -> Express REST API (`/api/analyses` and `/share`), covering workspace pages, public `ClientReviewPage` (`/share/:token`), category-specific samples (`sampleRequests.ts`), and WhatsApp/Email outreach (`outreach.ts`).
- **Backend**: Express `analysisRoutes` (`aiRateLimiter` & `shareRateLimiter`) delegate to `AnalysisController` (request parsing/response) -> `AnalysisService` (orchestration, persistence & collaboration) -> `GeminiService` + deterministic domain services (`RequirementAnalyzer`, `QuoteVerifier`, `MissingDetector` across 8 project categories, `RequirementCoverageVerifier`, `PendingDecisionExtractor`, `BriefCompiler`, `ChecklistService`, `QuestionGenerator`).
- **Exporters**: `DocxExporter`, `PdfExporter`, and `MarkdownExporter` consume a single unified `StructuredBriefDocument` built by `briefDocumentBuilder.ts`.

---

## 7. Project Directory Structure

```text
Briefready/
├── .editorconfig
├── .env.example
├── .gitignore
├── LICENSE
├── package.json
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vercel.json
│   ├── vite.config.ts
│   ├── public/
│   │   └── assets/
│   │       ├── briefready-logo.png
│   │       └── briefready-logo.webp
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── vite-env.d.ts
│       ├── components/
│       │   ├── AnalysisEmptyState.tsx
│       │   ├── WorkspaceLayout.tsx
│       │   └── brief/
│       │       ├── BriefDocument.tsx
│       │       ├── BriefEditor.tsx
│       │       ├── BriefMetadata.tsx
│       │       ├── BriefSection.tsx
│       │       └── DownloadDropdown.tsx
│       ├── constants/
│       │   └── sampleRequests.ts
│       ├── exporters/
│       │   ├── DocxExporter.ts
│       │   ├── MarkdownExporter.ts
│       │   └── PdfExporter.ts
│       ├── hooks/
│       │   └── useVoiceDictation.ts
│       ├── pages/
│       │   ├── AnalyzePage.tsx
│       │   ├── BriefPage.tsx
│       │   ├── ChecklistPage.tsx
│       │   ├── ClientReviewPage.tsx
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
│           ├── logoLoader.ts
│           └── outreach.ts
├── docs/
│   ├── API_CONTRACT.md
│   ├── ARCHITECTURE.md
│   ├── BENCHMARK_REPORT.json
│   ├── BENCHMARK_REPORT.md
│   ├── CONTRIBUTING.md
│   ├── PROJECT_AUDIT.md
│   ├── TESTING_REPORT.md
│   ├── demo/
│   │   ├── briefready-demo.mp4
│   │   └── briefready-preview.gif
│   └── screenshots/
│       ├── architecture.png
│       ├── brief.png
│       ├── checklist.png
│       ├── landing.png
│       ├── questions.png
│       ├── results.png
│       ├── workflow.png
│       └── workspace.png
└── server/
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── app.ts
        ├── server.ts
        ├── __tests__/
        │   ├── api.test.ts
        │   ├── briefVersioning.test.ts
        │   ├── categorySamples.test.ts
        │   ├── collaboration.test.ts
        │   ├── health.test.ts
        │   ├── outreach.test.ts
        │   └── reliability.test.ts
        ├── config/
        │   ├── db.ts
        │   └── env.ts
        ├── controllers/
        │   └── analysisController.ts
        ├── evaluation/
        │   ├── __tests__/
        │   │   └── metrics.test.ts
        │   ├── benchmarkRunner.ts
        │   ├── metrics.ts
        │   └── runCliBenchmark.ts
        ├── middleware/
        │   ├── errorHandler.ts
        │   ├── rateLimiter.ts
        │   └── validateRequest.ts
        ├── models/
        │   └── Analysis.ts
        ├── routes/
        │   └── analysisRoutes.ts
        ├── services/
        │   ├── __tests__/
        │   │   ├── adaptiveIntelligence.test.ts
        │   │   ├── analysisEngine.test.ts
        │   │   ├── briefDocumentBuilder.test.ts
        │   │   ├── briefready.test.ts
        │   │   ├── evaluation.test.ts
        │   │   └── evaluationDataset.ts
        │   ├── AnalysisService.ts
        │   ├── BriefCompiler.ts
        │   ├── ChecklistService.ts
        │   ├── geminiService.ts
        │   ├── MissingDetector.ts
        │   ├── PendingDecisionExtractor.ts
        │   ├── QuestionGenerator.ts
        │   ├── QuoteVerifier.ts
        │   ├── RequirementAnalyzer.ts
        │   └── RequirementCoverageVerifier.ts
        ├── types/
        │   └── analysis.ts
        └── validators/
            └── analysisValidator.ts
```

### Key Directory Highlights

- **client/src/pages/** — Main application pages, including analysis, results, brief editing, checklist, questions, and public client review.
- **client/src/components/** — Reusable interface components and brief-related UI.
- **client/src/exporters/** — DOCX, PDF, and Markdown export implementations.
- **client/src/constants/** — Category-specific sample project requests.
- **client/src/utils/** — Shared utilities, including outreach and clipboard functionality.
- **server/src/services/** — Core analysis, adaptive intelligence, brief generation, checklist, question generation, quote verification, and Gemini integration.
- **server/src/evaluation/** — Benchmark execution and evaluation metrics.
- **server/src/__tests__/** and service-level test directories — API, collaboration, reliability, analysis, and evaluation tests.
- **docs/** — Architecture, API documentation, benchmark reports, testing reports, screenshots, and demo assets.

---

## 8. Installation and Local Setup

### Prerequisites

- **Node.js**: v20+ (verified on v24.14.0)
- **npm**: v10+ (verified on v11.9.0)
- **MongoDB**: Running locally on `mongodb://127.0.0.1:27017` (or provide a `MONGODB_URI`)
- **Gemini API Key** *(optional for deterministic mode / required for live AI extraction)*: Get one from Google AI Studio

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
   Create `server/.env` based on [`.env.example`](./.env.example):
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://127.0.0.1:27017/briefready
   CLIENT_ORIGIN=http://localhost:5173,http://localhost:5174

   # Optional: enables live Gemini extraction (deterministic verification runs either way)
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   GEMINI_TIMEOUT_MS=30000
   ```
   > If you want the client to point to a custom API URL instead of Vite's `/api` proxy, create `client/.env` with `VITE_API_BASE_URL=http://localhost:5000/api`.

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
   Visit `http://localhost:5173` (or the port printed by Vite if `5173` is already occupied). Health check: `GET http://localhost:5000/api/health`.

### How to Use BriefReady (2-Minute Walkthrough)

1. **Paste or load a sample request (`/analyze`):** Choose one of the 8 project categories (`Website`, `E-commerce`, `Mobile App`, `Software`, `UI/UX`, `General`, `SaaS`, `Branding`), click **Load sample** (or paste any client message up to 6,000 chars), and click **Analyze request**.
2. **Inspect evidence (`/results`):** Click any **Confirmed** or **Unclear** item to scroll to and highlight the exact source quote in the original message. Edit, delete, or reclassify items as needed.
3. **Edit & export the brief (`/brief`):** Review the compiled 9-section brief (`"To be confirmed"` marks unresolved items), edit inline, **Save**, or **Download** as **DOCX**, **PDF**, or **Markdown**.
4. **Track deliverables (`/checklist`):** Check off items, filter by `All` / `Confirmed` / `Pending`, or add/remove tasks.
5. **Collaborate with the client (`/questions` → `/share/:token`):**
   - Click **Create review link** and open the generated `/share/<token>` URL in an **Incognito/private window** (no login required).
   - Submit client answers from the share page, then return to `/questions` to **Accept**, **Reject**, or **Request Clarification**.
   - Accepted answers update the Brief and Checklist with `[Client-provided]` provenance.

### Available Scripts

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `concurrently "npm run dev:server" "npm run dev:client"` | Starts backend and frontend dev servers |
| `npm run build` | `npm --prefix server run build && npm --prefix client run build` | Compiles TypeScript server and Vite production bundle |
| `npm test` | `npm --prefix server test` | Runs Vitest unit and integration tests |
| `npm run typecheck` | `npm --prefix server run typecheck && npm --prefix client run typecheck` | Runs `tsc --noEmit` on server and client |
| `npm run check` | `npm run typecheck && npm test` | Runs full TypeScript checks and Vitest suite |
| `npm --prefix server run eval` | `tsx src/evaluation/runCliBenchmark.ts` | Runs the 48-case deterministic benchmark (`docs/BENCHMARK_REPORT.md` & `.json`) |
| `npm --prefix server run eval:ai` | `tsx src/evaluation/runCliBenchmark.ts --ai` | Runs the optional Gemini-assisted benchmark (requires `GEMINI_API_KEY`) |

---

## 9. API Documentation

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

- **`POST /api/analyses/:id/brief/restore`** — Restore an earlier saved brief version snapshot.

- **`DELETE /api/analyses/:id`** — Delete an analysis (`204 No Content`).

### Requirements
- **`PATCH /api/analyses/:id/requirements/:requirementId`** — Edit title, description/reason, quote, suggested question, or reclassify `status` (`CONFIRMED` / `UNCLEAR` / `MISSING`) while preserving `requirementId`. Re-verifies quotes via `QuoteVerifier` and propagates updates to brief, checklist, and questions.
- **`DELETE /api/analyses/:id/requirements/:requirementId`** — Remove a requirement and update dependent outputs.

### Checklist
- **`POST /api/analyses/:id/checklist`** — Add a new checklist item.
- **`PATCH /api/analyses/:id/checklist/:itemId`** — Toggle `completed`, or update `title`, `description`, or `status` (`CONFIRMED` / `PENDING`).
- **`DELETE /api/analyses/:id/checklist/:itemId`** — Delete a checklist item without deleting its source requirement.

### Client Questions
- **`POST /api/analyses/:id/questions`** — Add a custom client question.
- **`PATCH /api/analyses/:id/questions/:questionId`** — Edit `text`, `priority` (`CRITICAL` / `IMPORTANT` / `OPTIONAL`), or `reason`.
- **`DELETE /api/analyses/:id/questions/:questionId`** — Delete a question.

### Client Collaboration & Public Review
- **`POST /api/analyses/:id/share`** — Generate a cryptographically random public share token (`/share/:token`) with optional expiry.
- **`DELETE /api/analyses/:id/share`** — Revoke an active share link.
- **`GET /api/analyses/share/:token`** — Publicly fetch the shared brief and open questions (rate-limited; excludes internal secrets).
- **`POST /api/analyses/share/:token/respond`** — Submit client responses to pending questions without requiring an account or Gemini call.
- **`POST /api/analyses/:id/responses/:responseId/accept`** — Accept a client response and sync it to the Brief, Checklist, and Questions with `[Client-provided]` attribution.
- **`POST /api/analyses/:id/responses/:responseId/reject`** — Decline a client response.
- **`POST /api/analyses/:id/responses/:responseId/clarify`** — Request clarification from the client.

---

## 10. Data Models

MongoDB collection: `analyses` ([`server/src/models/Analysis.ts`](./server/src/models/Analysis.ts)).

- **Indexes**: `{ createdAt: -1 }` and `{ projectType: 1, createdAt: -1 }`.
- **Root Document (`Analysis`)**:
  - `originalRequest` (`String`, required, `maxlength: 6000`)
  - `projectType` (`'website' | 'ecommerce' | 'mobile' | 'uiux' | 'software' | 'general' | 'saas' | 'branding'`)
  - `status` (`'completed' | 'draft'`)
  - `requirements`: `{ confirmed: ConfirmedRequirement[], unclear: UnclearRequirement[], missing: MissingRequirement[] }`
    - Confirmed items store `id`, `title`, `description`, `category`, `quote`, `status: 'CONFIRMED'`, `verified`, `needsReview`.
    - Unclear items store `id`, `title`, `quote`, `reason`, `reasonCode`, `suggestedQuestion`, `status: 'UNCLEAR'`, `verified`.
    - Missing items store `id`, `title`, `quote: 'Not mentioned in the original request.'`, `whyItMatters`, `suggestedQuestion`, `status: 'MISSING'`.
  - `brief`: `{ title, clientName, statusLabel, dateLabel, sections[], userEdited, lastCompiledAt }`
  - `checklist`: `[{ id, title, description, status: 'CONFIRMED' | 'PENDING', sourceRequirementId, completed }]`
  - `questions`: `[{ id, text, priority: 'CRITICAL' | 'IMPORTANT' | 'OPTIONAL', relatedRequirementId, reason }]`
  - `shareToken` (`String`, sparse unique index for `/share/:token`)
  - `clientResponses`: `[{ id, questionId, answer, status, submittedAt, reviewedAt }]`
  - `changeHistory`: `[{ id, summary, source, timestamp }]`
  - `createdAt`, `updatedAt` (Mongoose timestamps)

---

## 11. Requirement Classification and Evidence Verification

BriefReady combines **optional Gemini-assisted extraction** (`GeminiService`) with a **deterministic verification and domain-rule pipeline** (`RequirementAnalyzer`, `QuoteVerifier`, `MissingDetector`, `RequirementCoverageVerifier`, `PendingDecisionExtractor`):

- **Confirmed (`CONFIRMED`)**: Accepted only when backed by an explicit phrase from the original message that passes `QuoteVerifier.verify()` (exact, case-insensitive, whitespace-normalized, or punctuation-normalized match).
- **Unclear (`UNCLEAR`)**: Flags ambiguous adjectives (`modern`, `simple`, `clean`, etc.), relative deadlines (`next week`, `ASAP`, `before 26 January`), unspecified quantities (`a few pages`), ambiguous functionality (e.g., online ordering without payment method), unclear responsibilities, and contradictory instructions.
- **Missing (`MISSING`)**: Checks coverage across all **8 project categories** (`website`, `ecommerce`, `mobile`, `uiux`, `software`, `general`, `saas`, `branding`) with domain-specific exclusions (e.g., pure branding requests do not trigger irrelevant hosting/database missing items). Uncovered items are marked `"Not mentioned in the original request."`.
- **Responsible Design**: BriefReady never fabricates source quotations or treats assumptions as confirmed requirements. Manually entered requirements with unverified quotes are marked `verified: false` and `needsReview: true`.

---

## 12. Privacy and Security

- **Server-Side API Keys**: `GEMINI_API_KEY` / `GEMINI_API_KEYS` live strictly in `server/.env` and are never exposed to the React client. Client collaboration (`/share/:token`), brief editing, exports, and deterministic verification run without requiring external AI calls.
- **Safe Public Share Links**: Public review endpoints (`/api/analyses/share/:token`) use cryptographically random tokens, support expiry and revocation, are rate-limited (`publicShareRateLimiter`), and expose only the shared brief and questions — never internal IDs, raw owner data, or secrets.
- **Secrets Management**: `.env` files are excluded from Git via `.gitignore`; `.env.example` contains only non-sensitive defaults.
- **Input & Payload Protection**: Zod schemas enforce non-empty, non-whitespace-only strings up to `6,000` characters, and Express limits JSON payloads to `64kb`.
- **Safe Error Handling**: Mongoose cast/network errors and Zod validation errors are mapped to clean JSON error responses without exposing stack traces or database credentials.
- **User Guidance**: Users are reminded in the UI to only paste client information they are authorized to share.

---

## 13. Responsible Design and Limitations

- **Human-in-the-Loop**: A matching quote proves where text came from, not that it was interpreted correctly; users retain final edit/delete/reclassify control over every requirement, brief section, checklist item, and question, and accepted client responses preserve `[Client-provided]` provenance.
- **Current Limitations**:
  - Live AI extraction requires a configured `GEMINI_API_KEY`; without it, BriefReady falls back to deterministic extraction/verification rules.
  - Benchmark scores (`docs/BENCHMARK_REPORT.md`) reflect our curated 48-case ground-truth dataset and do not guarantee 100% accuracy on arbitrary unseen inputs.
  - PDF export uses built-in Helvetica via `jspdf` rather than embedding custom `Space Grotesk` font glyphs.
  - Multi-user owner authentication and multi-project workspace dashboards are not implemented in this version.

---

## 14. Roadmap

The following items are **planned** (not yet implemented):

- Expand the benchmark dataset with broader anonymized real-world client requests and run automated AI vs. deterministic regression tracking in CI.
- Add owner authentication (OAuth / magic link) and multi-project history dashboards.
- Expand client review capabilities with richer feedback workflows, improved response tracking, and more detailed change history.
- End-to-end Playwright browser test suite in CI.

---

## 15. Team and Contributions

| Member | Role | Contributions |
|---|---|---|
| **Piyush Kadam (Lead)** | UI/UX & Business Logic | Neo-brutalist UI/UX design system, React workspace architecture, project brief editor, and core requirement analysis & compiler business logic |
| **Tejas Ingle** | Backend / AI | Express & TypeScript REST API, MongoDB/Mongoose persistence layer, Zod validation, and analysis pipeline integration |
| **Lisha Talele** | Research | Requirement classification research, ambiguity & missing-scope discovery, and domain evaluation |
| **Yash Madane** | Rule & Quality | Evidence verification rules, ambiguity detection rules, and quality assurance testing |

---

## 16. Acknowledgements and Disclosures

- **Open-Source Libraries**: React, Vite, React Router, Zustand, Axios, Express, Mongoose, Zod, `docx`, `jspdf`, `jspdf-autotable`, Vitest, Supertest.
- **Fonts**: Google Fonts (`Space Grotesk`, `Inter`, `IBM Plex Mono`).
- **AI Assistance Disclosure**: Portions of the full-stack architecture, refactoring, documentation, and test scaffolding were developed with AI coding assistance, and verified via TypeScript checks, Vitest/Supertest, and Vite production builds.

---

## 17. License

This project is licensed under the **MIT License** — see the [`LICENSE`](./LICENSE) file for full details.
