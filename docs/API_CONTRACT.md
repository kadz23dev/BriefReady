# BriefReady — REST API Contract (`docs/API_CONTRACT.md`)

Base URL: `/api` (default local: `http://localhost:5000/api`)

All JSON error responses use a consistent structure:
```json
{
  "error": {
    "message": "Human-readable error message",
    "code": "ERROR_CODE"
  }
}
```

---

## Health Check

### `GET /api/health`
Returns server and MongoDB connection status.
- **200 OK**: `{ "status": "ok", "database": "connected" }`
- **503 Service Unavailable**: `{ "status": "degraded", "database": "disconnected" }`

---

## Analyses

### `POST /api/analyses`
Creates a new analysis using Gemini Flash extraction, deterministic `QuoteVerifier`, `MissingDetector`, `Contradiction` detection, `BriefCompiler`, `ChecklistService`, and `QuestionGenerator`. Rate-limited via `aiRateLimiter`.

**Request Body:**
```json
{
  "originalRequest": "I need a modern five-page bakery website with a home page, menu, about us, contact and gallery. Customers should be able to place orders online. I will provide the images. Please finish ASAP.",
  "projectType": "website"
}
```
- `originalRequest`: `string` (trimmed, 1–6000 chars)
- `projectType`: `'website' | 'mobile' | 'ecommerce' | 'uiux' | 'software' | 'general'` (default `'website'`)

**Responses:**
- `201 Created`: Full `AnalysisDTO` object.
- `400 Bad Request`: `VALIDATION_ERROR` (empty or >6000 chars).
- `429 Too Many Requests`: `RATE_LIMITED` or `AI_RATE_LIMITED`.
- `502 Bad Gateway`: `AI_MODEL_UNAVAILABLE`, `AI_INVALID_RESPONSE`, `AI_INVALID_JSON`, `AI_AUTH_ERROR`.
- `503 Service Unavailable`: `AI_NOT_CONFIGURED` (missing `GEMINI_API_KEY`) or `DB_UNAVAILABLE`.
- `504 Gateway Timeout`: `AI_TIMEOUT`.

---

### `GET /api/analyses/:id`
Retrieves a complete `AnalysisDTO` by MongoDB ObjectId.
- `200 OK`: Full `AnalysisDTO`.
- `400 Bad Request`: `INVALID_ID`.
- `404 Not Found`: `ANALYSIS_NOT_FOUND`.

---

### `PATCH /api/analyses/:id`
Updates `projectType`, `brief` (sets `userEdited: true`), `resetBrief: true`, or adds a requirement/checklist item/question.
- `200 OK`: Updated `AnalysisDTO`.

---

### `DELETE /api/analyses/:id`
Deletes an analysis by ID.
- `204 No Content`
- `404 Not Found`: `ANALYSIS_NOT_FOUND`.

---

### `POST /api/analyses/:id/reanalyze`
Re-runs AI extraction and verification on `originalRequest` (rate-limited). Preserves `brief` if `brief.userEdited === true`.
- **Request Body (optional):** `{ "projectType": "ecommerce" }`
- `200 OK`: Updated `AnalysisDTO`.

---

## Requirements

### `PATCH /api/analyses/:id/requirements/:requirementId`
Updates a requirement's fields or moves it across `CONFIRMED`, `UNCLEAR`, and `MISSING` buckets. Re-runs `QuoteVerifier` when `quote` changes and persists `startOffset`, `endOffset`, and `verificationStatus`.
- `200 OK`: Updated `AnalysisDTO`.

### `DELETE /api/analyses/:id/requirements/:requirementId`
Removes a requirement from `confirmed`, `unclear`, or `missing`.
- `200 OK`: Updated `AnalysisDTO`.

---

## Checklist

### `POST /api/analyses/:id/checklist`
Creates a new checklist item with `createdAt` and `updatedAt` timestamps.
- **Request Body:** `{ "title": "string", "description": "string", "status": "CONFIRMED" | "PENDING" }`
- `201 Created`: Updated `AnalysisDTO`.

### `PATCH /api/analyses/:id/checklist/:itemId`
Updates `title`, `description`, `status`, or `completed`, refreshing `updatedAt`.
- `200 OK`: Updated `AnalysisDTO`.

### `DELETE /api/analyses/:id/checklist/:itemId`
Deletes a checklist item without deleting its source requirement.
- `200 OK`: Updated `AnalysisDTO`.

---

## Client Questions

### `POST /api/analyses/:id/questions`
Creates a new client clarification question (`answered: false`).
- **Request Body:** `{ "text": "string", "priority": "CRITICAL" | "IMPORTANT" | "OPTIONAL", "reason": "string" }`
- `201 Created`: Updated `AnalysisDTO`.

### `PATCH /api/analyses/:id/questions/:questionId`
Updates `text`, `priority`, `reason`, `answered`, or `answer`.
- `200 OK`: Updated `AnalysisDTO`.

### `DELETE /api/analyses/:id/questions/:questionId`
Deletes a question by ID.
- `200 OK`: Updated `AnalysisDTO`.
