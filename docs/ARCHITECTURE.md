# BriefReady — System Architecture (`docs/ARCHITECTURE.md`)

## 1. High-Level Overview

BriefReady is a MERN-stack application (MongoDB, Express, React, Node.js, TypeScript) designed to convert unstructured client project requests into evidence-backed requirements, a 9-section editable Project Brief, a deliverables checklist, and prioritized clarification questions.

```text
React Frontend (Vite + Zustand + Axios + Neo-Brutalist UI)
        │  REST/JSON (45s timeout)
        ▼
Express API Server (CORS + 64KB limit + Rate Limiter + Zod Validation)
        │
        ├──► GeminiService (@google/genai, env-configured GEMINI_MODEL)
        │         └── Prompt-injection delimited input + JSON Schema + Zod
        ├──► QuoteVerifier (O(n + m) exact / case-insensitive / normalized offsets)
        ├──► MissingDetector (Configurable templates: website, ecommerce, mobile, uiux, software, general)
        ├──► Contradiction Detector (AI + deterministic conflict checks)
        ├──► BriefCompiler (9-section brief, O(k) pass, preserves userEdited)
        ├──► ChecklistService (Timestamps + completion percentage)
        └──► QuestionGenerator (Up to 7 prioritized questions + answer tracking)
        │
        ▼
MongoDB (Mongoose AnalysisModel)
```

---

## 2. Analysis Pipeline

1. **Input Validation (`analysisValidator.ts`)**: Rejects empty/whitespace-only requests and requests exceeding `6000` characters.
2. **AI Extraction (`geminiService.ts`)**: Sends the untrusted request wrapped in `<UNTRUSTED_CLIENT_REQUEST>` tags to Gemini Flash (`GEMINI_MODEL`, default `gemini-2.5-flash`) with `responseMimeType: 'application/json'` and `responseSchema`. Validates the output with `geminiExtractionSchema` (Zod).
3. **Evidence Verification (`QuoteVerifier.ts`)**: Verifies every `CONFIRMED`, `UNCLEAR`, and `CONFLICT` quote against `originalRequest`, recording `startOffset`, `endOffset`, and `verificationStatus` (`VERIFIED` | `INVALID` | `UNVERIFIED`). Invalid quotes are flagged `needsReview: true` and never marked verified.
4. **Missing Decision Detection (`MissingDetector.ts`)**: Resolves the effective category and supplements AI-detected missing items with category-specific templates, skipping items already satisfied by keywords in the request or extracted requirements.
5. **Contradiction Detection (`RequirementAnalyzer.ts`)**: Preserves both sides of conflicting statements (`statementA`/`quoteA` and `statementB`/`quoteB`) for human review without silently picking one.
6. **Artifact Compilation**: `BriefCompiler` builds 9 sections (respecting `userEdited`), `ChecklistService` creates trackable items with `createdAt`/`updatedAt`, and `QuestionGenerator` produces up to 7 prioritized questions (`CRITICAL`, `IMPORTANT`, `OPTIONAL`).

---

## 3. Security & Privacy Controls

- **Server-side Secrets**: `GEMINI_API_KEY` and `MONGODB_URI` live exclusively in backend environment variables (`server/src/config/env.ts`).
- **Prompt-Injection Defense**: Client text is delimited inside `<UNTRUSTED_CLIENT_REQUEST>` tags and treated strictly as data.
- **Rate Limiting & Payload Bounds**: `aiRateLimiter` (`express-rate-limit`) protects AI endpoints; Express JSON limit is `64kb`; request text is capped at `6000` chars.
- **Safe Error Handling**: `errorHandler.ts` maps Zod, Mongoose, and Gemini `ApiError` exceptions into clean JSON responses without leaking stack traces or sensitive request text.
