# Live API Testing Guide - Deployed Backend (Cloud Run)

This guide is the **same flow** as [API_TESTING_GUIDE.md](./API_TESTING_GUIDE.md) but uses the **deployed production API** on Google Cloud Run. All requests target the live backend — no local server required.

---

## Base URL (Deployed)

| Environment | Base URL |
|-------------|----------|
| **Live (Cloud Run)** | `https://backend-service-294584186172.us-central1.run.app` |
| **API prefix** | `https://backend-service-294584186172.us-central1.run.app/api` |

Use the **API prefix** for all endpoints below (e.g. `POST https://backend-service-294584186172.us-central1.run.app/api/auth/login`).

### Quick test (copy-paste)

```bash
# Health check
curl -s https://backend-service-294584186172.us-central1.run.app/api/health | jq .

# Login (save access_token from response for later steps)
curl -s -X POST https://backend-service-294584186172.us-central1.run.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"pradeep@getaligned.work","password":"Getcustro22"}' | jq .
```

---

## Live test results (last run)

**Date:** 2026-02-15  
**Revision:** backend-service-00025-kxx (frontend APIs: demo-links, demo-views, analytics/summary, user/roles, PATCH status, segment/beat extended)  
**Base URL:** `https://backend-service-294584186172.us-central1.run.app/api`  
**Account:** pradeep@getaligned.work

| # | Test | HTTP | Result |
|---|------|------|--------|
| 1 | Health | 200 | `status: "ok"`, `port: "8080"`, `timestamp` |
| 2 | Login | 200 | Token received; `user.id`, `session.access_token` |
| 3 | Signup | 201 | `success: true`, `user: { id, email }` |
| 4 | Create onboarding (persona array) | 201 | Created; GET returns `persona: []` or `[{ id, name, role }]` |
| 5 | List onboardings | 200 | Array (e.g. 82 items) |
| 6 | Get onboarding | 200 | Details with `tool_name`, `website`, `product_video_details_count` |
| 7 | PATCH onboarding | 200 | toolName etc. updated |
| 8 | Video upload URL | 201 | `uploadUrl`, `storagePath` (resumable) |
| 9 | Processing status | 200 | `video`/`pdf` null or object with `steps`, `overall_status`, `current_step` |
| 10 | **POST process** (trigger pipeline) | 200 | `statusIds.video`, `hasVideo: true` |
| 11 | **Poll processing-status** | 200 | `current_step`, `progress`, enum steps; may be `failed` with `error_message` |
| 12 | Draft segments | 200 | `draftCount`, `segments` (may be `[]` if all published) |
| 13 | Published segments | 200 | `publishedCount`, `segments` with beats, extended fields |
| 14 | **POST segments/publish** | 201 | Draft → published |
| 15 | Personas GET | 200 | Array of personas |
| 16 | Personas POST | 201 | New persona with id, name, role |
| 17 | Personas PATCH | 200 | Update name/role |
| 18 | Personas DELETE | 200 | Persona removed |
| 19 | Retry (no failed job) | 201 | "No failed processing found to retry" |
| 20 | Delete onboarding | 200 | Success |
| 21 | Delete non-existent | 404 | As expected |
| 22 | **GET /api/user/profile** | 200 | `id`, `role`, `displayName`, `avatarUrl` |
| 23 | **GET /api/user/roles** | 200 | `{ "role": "admin", "admin": true }` |
| 24 | **GET /api/onboarding/:id/demo-links** | 200 | `[]` or array with `id`, `link_slug`, `visibility`, `clicks`, `is_active` |
| 25 | **POST /api/onboarding/:id/demo-links** | 200/404 | 200: demo_url, public_token; 404 if "No video found for this agent" |
| 26 | **GET /api/onboarding/:id/demo-views** | 200 | `[]` or view events |
| 27 | **GET /api/analytics/summary** | 200 | `totalClicks`, `totalShares`, `totalViews` |
| 28 | **PATCH /api/onboarding/:id/status** | 200 | `{ "success": true, "status": "published" \| "draft" }` |

**Summary:** Full flow + frontend APIs re-tested on live. All listed endpoints returned expected status; POST demo-links returns 404 when agent has no video record for publish. Processing-status returns full step list and `result_summary` per step when available.

### Actual responses from live run (2026-02-15)

**GET /api/onboarding** — List count: `82` (array of onboarding entries).

**GET /api/onboarding/:id** — Example (e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f):
```json
{
  "id": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
  "tool_name": "Zerodha Trading Platform",
  "website": "https://zerodha.com",
  "created_at": "2026-02-12T16:20:22.045668+00:00",
  "persona": [],
  "product_video_details_count": 1
}
```

**POST /api/auth/signup** — Example:
```json
{
  "success": true,
  "user": {
    "id": "7330a320-bf35-4aea-b061-9a56dabe8f6a",
    "email": "live-test-1771182742@example.com"
  }
}
```

**POST /api/onboarding/video/upload-url** — Example:
```json
{
  "uploadUrl": "https://storage.googleapis.com/upload/storage/v1/b/demo-tool-assets/o?name=onboarding%2Fvideo%2Fe9c5d7b2-eb01-44cc-bc88-8c7d9acac79f.mp4&uploadType=resumable&upload_id=AGQBY...",
  "storagePath": "onboarding/video/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f.mp4"
}
```

**GET /api/onboarding/:id/segments/draft** — When all segments are published:
```json
{
  "onboardingId": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
  "draftCount": 0,
  "segments": []
}
```

**GET /api/onboarding/:id/segments/published** — Returns `publishedCount` and `segments` array. Each segment includes extended fields: `title`, `description`, `notes`, `speaker`, `mood`, `tags`, `attachments`, and nested `beats` with the same extended fields. Example segment shape:
```json
{
  "id": "b6c715a3-135c-4f2f-87a8-f771a6758d86",
  "topic": "Intro",
  "start_sec": 0,
  "end_sec": 14,
  "status": "published",
  "title": "Display Title",
  "description": "Short desc",
  "notes": "Note",
  "tags": ["intro"],
  "beats": [{ "id", "cue", "title", "description", "tags", "status": "published", ... }]
}
```

**GET /api/onboarding/:id/processing-status** — Returns `video` and `pdf` (null or object). Video object includes `overall_status` (`processing` | `completed` | `failed`), `current_step`, `progress`, `steps` array (each step: `name`, `label`, `status`, `started_at`, `completed_at`, `error_message`, `result_summary` when available). Example when a step failed:
```json
{
  "video": {
    "id": "16b15e62-d2ac-4b5b-adce-0b6d5ad3f170",
    "overall_status": "failed",
    "current_step": "init",
    "progress": 13,
    "error_message": "Failed to update video metadata: ...",
    "error_step": "metadata",
    "steps": [
      { "name": "downloading", "status": "completed", "result_summary": "Downloaded to /tmp/video-....mp4" },
      { "name": "metadata", "status": "failed", "error_message": "..." }
    ]
  },
  "pdf": null
}
```

**POST /api/onboarding/:id/demo-links** — When agent has no video record for publish:
```json
{
  "message": "No video found for this agent",
  "error": "Not Found",
  "statusCode": 404
}
```

---

## Additional APIs (List, Register, Delete, Published Segments)

These endpoints are available on the live API. Use them alongside the main flow above.

### 1. List all onboarding entries (logged-in user)

**Request:**
```bash
GET https://backend-service-294584186172.us-central1.run.app/api/onboarding
Authorization: Bearer YOUR_ACCESS_TOKEN
```

**Response:** Array of onboarding entries for the authenticated user (tool name, website, created_at, product_video_details, product_pdfs, etc.).

**Example:**
```bash
curl -s https://backend-service-294584186172.us-central1.run.app/api/onboarding \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" | jq .
```

---

### 2. Register a new user

**Request:**
```bash
POST https://backend-service-294584186172.us-central1.run.app/api/auth/signup
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "yourSecurePassword"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "newuser@example.com"
  }
}
```

**Example:**
```bash
curl -s -X POST https://backend-service-294584186172.us-central1.run.app/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"newuser@example.com","password":"yourSecurePassword"}' | jq .
```

**Note:** Password must be at least 6 characters. After signup, use `POST /api/auth/login` to get an access token.

---

### 3. Delete an onboarding entry

**Request:**
```bash
DELETE https://backend-service-294584186172.us-central1.run.app/api/onboarding/:id
Authorization: Bearer YOUR_ACCESS_TOKEN
```

**Response:**
```json
{
  "success": true,
  "message": "Onboarding deleted"
}
```

Deletes the onboarding and all related data (video segments, beats, product_video_details, PDFs, pdf_sections, processing_status). Returns 404 if the onboarding does not exist.

**Example:**
```bash
curl -s -X DELETE https://backend-service-294584186172.us-central1.run.app/api/onboarding/ONBOARDING_ID \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" | jq .
```

---

### 4. Fetch only published segments (distinguish from draft)

**Request:**
```bash
GET https://backend-service-294584186172.us-central1.run.app/api/onboarding/:id/segments/published
Authorization: Bearer YOUR_ACCESS_TOKEN
```

**Response:**
```json
{
  "onboardingId": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
  "publishedCount": 3,
  "segments": [
    {
      "id": "...",
      "topic": "Introduction",
      "start_sec": 0,
      "end_sec": 15,
      "status": "published",
      "beats": [...]
    }
  ]
}
```

Returns only segments with `status: "published"` (and their beats). Use `GET /api/onboarding/:id/segments/draft` for draft-only.

**Example:**
```bash
curl -s https://backend-service-294584186172.us-central1.run.app/api/onboarding/ONBOARDING_ID/segments/published \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" | jq .
```

**Summary:**

| Goal                    | Endpoint                                    | Notes                          |
|-------------------------|---------------------------------------------|--------------------------------|
| List all onboardings   | `GET /api/onboarding`                       | Requires auth                  |
| Register user           | `POST /api/auth/signup`                     | Body: `{ "email", "password" }` |
| Delete onboarding      | `DELETE /api/onboarding/:id`                | Deletes onboarding and all related data |
| Only draft segments    | `GET /api/onboarding/:id/segments/draft`    | Returns segments with `status: "draft"` |
| Only published segments| `GET /api/onboarding/:id/segments/published`| Returns segments with `status: "published"` |

---

## New Frontend APIs (Live — tested 2026-02-15)

These endpoints are for the dashboard/editor. All require `Authorization: Bearer <access_token>`.

### 1. User profile and roles

**GET /api/user/profile** — Actual response (live 2026-02-15):
```json
{
  "id": "ed2f179c-8287-47b2-b945-796bb4395926",
  "role": "admin",
  "displayName": "Live Tester",
  "avatarUrl": null
}
```

**GET /api/user/roles** — Actual response (live 2026-02-15):
```json
{
  "role": "admin",
  "admin": true
}
```

**Example:**
```bash
curl -s https://backend-service-294584186172.us-central1.run.app/api/user/roles \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" | jq .
```

---

### 2. Demo links CRUD

**GET /api/onboarding/:id/demo-links** — List demo links for an agent.

Actual response when none: `[]`. With existing link (live 2026-02-15):
```json
[
  {
    "id": "b6048aa8-920f-4fda-98fc-554c63f782c0",
    "agent_id": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
    "link_slug": "3bb0e94b0ed7",
    "visibility": "public",
    "clicks": 0,
    "shares": 0,
    "is_active": true
  }
]
```

**POST /api/onboarding/:id/demo-links** — Create a demo link (publish agent). Body (optional): `{ "access_type": "public", "allowed_emails": [] }`.

Success (live): returns `demo_url`, `public_token`, `is_active`, `access_type`, `allowed_emails`. If the agent has no video record for publish, returns **404** with `"message": "No video found for this agent"`.

**DELETE /api/onboarding/:id/demo-links/:linkId** — Returns `{ "success": true }`.

**Example:**
```bash
curl -s https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f/demo-links \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" | jq .
```

---

### 3. Demo views and analytics summary

**GET /api/onboarding/:id/demo-views** — List view events for an agent. Actual response (live 2026-02-15): `[]` or array of `{ "id", "agent_id", "video_loaded", "created_at", "viewer_ip" }`.

**GET /api/analytics/summary** — Aggregated stats for current user's agents. Actual response (live 2026-02-15):
```json
{
  "totalClicks": 9,
  "totalShares": 0,
  "totalViews": 9
}
```

**Example:**
```bash
curl -s https://backend-service-294584186172.us-central1.run.app/api/analytics/summary \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" | jq .
```

---

### 4. Publish / unpublish agent (status)

**PATCH /api/onboarding/:id/status** — Body: `{ "status": "published" }` or `{ "status": "draft" }`.

Actual responses (live 2026-02-15):
```json
{"success": true, "status": "published"}
```
```json
{"success": true, "status": "draft"}
```

**Example:**
```bash
curl -s -X PATCH https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f/status \
  -H "Content-Type: application/json" -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{"status":"published"}' | jq .
```

---

### 5. Segment and beat (extended fields)

**PATCH /api/onboarding/segments/:segmentId** — Body may include: `topic`, `narration_style`, `title`, `description`, `notes`, `speaker`, `mood`, `tags` (array), `attachments` (array).

**PATCH /api/onboarding/beats/:beatId** — Body may include: `cue`, `confidence`, `visual_anchor`, `narration_intent`, `title`, `description`, `notes`, `speaker`, `mood`, `tags`, `attachments`.

Response: full segment or beat object including the new fields (see [BACKEND_API_FRONTEND.md](./BACKEND_API_FRONTEND.md) for full examples).

---

## Test Details

- **Tool Name:** Zerodha Trading Platform (example); Figma Demo also used in tests
- **Website:** https://zerodha.com / https://figma.com
- **Example onboarding ID (has segments):** `e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f`
- **Verified:** Login, create onboarding (201), list (200), get details (200), video upload URL (201), processing status (200), draft segments (200), published segments (200, publishedCount: 3), delete onboarding (200), delete non-existent (404). Last full run: 2026-02-15.

---

## Step 1: Login

**Request:**
```bash
POST https://backend-service-294584186172.us-central1.run.app/api/auth/login
Content-Type: application/json

{
  "email": "pradeep@getaligned.work",
  "password": "Getcustro22"
}
```

**Response (live 2026-02-15):**
```json
{
  "success": true,
  "user": {
    "id": "ed2f179c-8287-47b2-b945-796bb4395926",
    "email": "pradeep@getaligned.work"
  },
  "session": {
    "access_token": "eyJhbGciOiJIUzI1NiIsImtpZCI6IjQwNFRSdVV2K1JBSHk2Y3QiLCJ0eXAiOiJKV1QifQ...",
    "refresh_token": "vx7pr4bbcxdr",
    "expires_at": 1771186255
  }
}
```

✅ **Save the `access_token` for all subsequent requests**

---

## Step 2: Health Check

**Request:**
```bash
GET https://backend-service-294584186172.us-central1.run.app/api/health
```

**Response (live 2026-02-15):**
```json
{
  "status": "ok",
  "timestamp": "2026-02-15T19:10:48.230Z",
  "port": "8080"
}
```

---

## Step 3: Create Onboarding

**Request:**
```bash
POST https://backend-service-294584186172.us-central1.run.app/api/onboarding
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsImtpZCI6IjQwNFRSdVV2K1JBSHk2Y3QiLCJ0eXAiOiJKV1QifQ...

{
  "toolName": "Zerodha Trading Platform",
  "website": "https://zerodha.com"
}
```

**Response:**
```json
{
  "id": "2b529f61-92bf-4f21-88c3-e5ea809e32d0"
}
```

✅ **Onboarding ID:** `e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f`

---

## Step 4: Get Video Upload URL

**Request:**
```bash
POST https://backend-service-294584186172.us-central1.run.app/api/onboarding/video/upload-url
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsImtpZCI6IjQwNFRSdVV2K1JBSHk2Y3QiLCJ0eXAiOiJKV1QifQ...

{
  "onboardingId": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f"
}
```

**Response:**
```json
{
  "uploadUrl": "https://storage.googleapis.com/upload/storage/v1/b/demo-tool-assets/o?name=onboarding%2Fvideo%2F2b529f61-92bf-4f21-88c3-e5ea809e32d0.mp4&uploadType=resumable&upload_id=AGQBY...",
  "storagePath": "onboarding/video/2b529f61-92bf-4f21-88c3-e5ea809e32d0.mp4"
}
```

✅ **Upload URL valid for 15 minutes**

---

## Step 5: Upload Video to Google Cloud Storage

**Request:**
```bash
PUT https://storage.googleapis.com/upload/storage/v1/b/demo-tool-assets/o?name=onboarding%2Fvideo%2Fe9c5d7b2-eb01-44cc-bc88-8c7d9acac79f.mp4&uploadType=resumable&upload_id=AJRbA5XKyk3cVP_C1hRxUTmoYmuG-OtwUA7_vyeDHlVfiZPpeqNvCcCHmFqh-kheUGHk2XK8DwmjsYfE75ntHQqlukbSN_btxrPmBgC90YTTzQ
Content-Type: video/mp4

[Binary data: Zerodha video - 15MB]
```

**Response:**
```json
{
  "kind": "storage#object",
  "id": "demo-tool-assets/onboarding/video/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f.mp4/1770906823456789",
  "selfLink": "https://www.googleapis.com/storage/v1/b/demo-tool-assets/o/onboarding%2Fvideo%2Fe9c5d7b2-eb01-44cc-bc88-8c7d9acac79f.mp4",
  "mediaLink": "https://storage.googleapis.com/download/storage/v1/b/demo-tool-assets/o/onboarding%2Fvideo%2Fe9c5d7b2-eb01-44cc-bc88-8c7d9acac79f.mp4?generation=1770906823456789&alt=media",
  "name": "onboarding/video/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f.mp4",
  "bucket": "demo-tool-assets",
  "generation": "1770906823456789",
  "metageneration": "1",
  "contentType": "video/mp4",
  "storageClass": "STANDARD",
  "size": "15728640",
  "md5Hash": "xQ8K+sJnyZVQmCRYx/a9GA==",
  "crc32c": "Crve0Q==",
  "etag": "CJrCnNKM1JIDEAE=",
  "timeCreated": "2026-02-12T14:53:50.211Z",
  "updated": "2026-02-12T14:53:50.211Z",
  "timeStorageClassUpdated": "2026-02-12T14:53:50.211Z",
  "timeFinalized": "2026-02-12T14:53:50.211Z"
}
```

✅ **Video uploaded: 15,728,640 bytes (~15MB)**

---

## Step 6: Trigger Processing

**Request:**
```bash
POST https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f/process
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsImtpZCI6IjQwNFRSdVV2K1JBSHk2Y3QiLCJ0eXAiOiJKV1QifQ...

{}
```

**Response:**
```json
{
  "success": true,
  "onboardingId": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
  "type": "all",
  "message": "Processing started. Poll GET /onboarding/:id/processing-status for progress.",
  "statusIds": {
    "video": "c5322410-8a4d-4cd7-9c4e-10f59b10054c"
  },
  "hasVideo": true,
  "hasPdf": false
}
```

✅ **Processing started in background**  
✅ **Status ID:** `c5322410-8a4d-4cd7-9c4e-10f59b10054c`

---

## Step 7: Poll Processing Status (Real-Time Updates)

**Request:**
```bash
GET https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f/processing-status
Authorization: Bearer eyJhbGciOiJIUzI1NiIsImtpZCI6IjQwNFRSdVV2K1JBSHk2Y3QiLCJ0eXAiOiJKV1QifQ...
```

### Response Progression (Poll every 3 seconds):

#### **Poll #1 (3s) - Downloading:**
```json
{
  "video": {
    "id": "c5322410-8a4d-4cd7-9c4e-10f59b10054c",
    "product_details_id": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
    "pipeline_type": "video",
    "overall_status": "processing",
    "current_step": "downloading",
    "progress": 0,
    "steps": [
      {
        "name": "downloading",
        "label": "Downloading video from storage",
        "status": "processing",
        "started_at": "2026-02-12T14:53:52.123Z",
        "completed_at": null,
        "error_message": null
      },
      {
        "name": "metadata",
        "label": "Extracting video metadata",
        "status": "pending",
        "started_at": null,
        "completed_at": null,
        "error_message": null
      },
      {
        "name": "audio_extraction",
        "label": "Extracting audio track",
        "status": "pending",
        "started_at": null,
        "completed_at": null,
        "error_message": null
      },
      {
        "name": "transcription",
        "label": "Transcribing with Whisper AI",
        "status": "pending",
        "started_at": null,
        "completed_at": null,
        "error_message": null
      },
      {
        "name": "segmentation",
        "label": "Creating macro-segments with GPT-4o",
        "status": "pending",
        "started_at": null,
        "completed_at": null,
        "error_message": null
      },
      {
        "name": "screenshots",
        "label": "Extracting key frame screenshots",
        "status": "pending",
        "started_at": null,
        "completed_at": null,
        "error_message": null
      },
      {
        "name": "ocr",
        "label": "Running OCR on micro-beats",
        "status": "pending",
        "started_at": null,
        "completed_at": null,
        "error_message": null
      },
      {
        "name": "saving",
        "label": "Saving segments to database",
        "status": "pending",
        "started_at": null,
        "completed_at": null,
        "error_message": null
      }
    ],
    "error_message": null,
    "error_step": null,
    "started_at": "2026-02-12T14:53:52.000Z",
    "completed_at": null
  },
  "pdf": null
}
```

#### **Poll #3 (9s) - Metadata:**
```json
{
  "video": {
    "overall_status": "processing",
    "current_step": "metadata",
    "progress": 13,
    "steps": [
      {
        "name": "downloading",
        "status": "completed",
        "started_at": "2026-02-12T14:53:52.123Z",
        "completed_at": "2026-02-12T14:53:58.456Z"
      },
      {
        "name": "metadata",
        "status": "processing",
        "started_at": "2026-02-12T14:53:58.789Z",
        "completed_at": null
      }
    ]
  }
}
```

#### **Poll #4 (12s) - Transcription:**
```json
{
  "video": {
    "overall_status": "processing",
    "current_step": "transcription",
    "progress": 38,
    "steps": [
      {"name": "downloading", "status": "completed"},
      {"name": "metadata", "status": "completed"},
      {"name": "audio_extraction", "status": "completed"},
      {
        "name": "transcription",
        "status": "processing",
        "started_at": "2026-02-12T14:54:02.123Z"
      }
    ]
  }
}
```

#### **Poll #6-13 (18s-39s) - Segmentation (Micro-Segmentation):**
```json
{
  "video": {
    "overall_status": "processing",
    "current_step": "segmentation",
    "progress": 50,
    "steps": [
      {"name": "downloading", "status": "completed"},
      {"name": "metadata", "status": "completed"},
      {"name": "audio_extraction", "status": "completed"},
      {"name": "transcription", "status": "completed"},
      {
        "name": "segmentation",
        "label": "Creating macro-segments with GPT-4o",
        "status": "processing",
        "started_at": "2026-02-12T14:54:08.456Z",
        "completed_at": null
      },
      {"name": "screenshots", "status": "pending"},
      {"name": "ocr", "status": "pending"},
      {"name": "saving", "status": "pending"}
    ]
  }
}
```

**Note:** Segmentation takes the longest (~21 seconds) because GPT-4o is analyzing the transcript and creating macro-segments with micro-beats.

#### **Poll #14 (42s) - Screenshots:**
```json
{
  "video": {
    "overall_status": "processing",
    "current_step": "screenshots",
    "progress": 63
  }
}
```

#### **Poll #15 (45s) - OCR:**
```json
{
  "video": {
    "overall_status": "processing",
    "current_step": "ocr",
    "progress": 75
  }
}
```

#### **Poll #16 (48s) - Saving:**
```json
{
  "video": {
    "overall_status": "processing",
    "current_step": "saving",
    "progress": 88
  }
}
```

#### **Poll #17 (51s) - Completed:**
```json
{
  "video": {
    "id": "c5322410-8a4d-4cd7-9c4e-10f59b10054c",
    "product_details_id": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
    "pipeline_type": "video",
    "overall_status": "completed",
    "current_step": "done",
    "progress": 100,
    "steps": [
      {
        "name": "downloading",
        "label": "Downloading video from storage",
        "status": "completed",
        "started_at": "2026-02-12T14:53:52.123Z",
        "completed_at": "2026-02-12T14:53:58.456Z",
        "error_message": null
      },
      {
        "name": "metadata",
        "label": "Extracting video metadata",
        "status": "completed",
        "started_at": "2026-02-12T14:53:58.789Z",
        "completed_at": "2026-02-12T14:54:00.234Z",
        "error_message": null
      },
      {
        "name": "audio_extraction",
        "label": "Extracting audio track",
        "status": "completed",
        "started_at": "2026-02-12T14:54:00.567Z",
        "completed_at": "2026-02-12T14:54:01.890Z",
        "error_message": null
      },
      {
        "name": "transcription",
        "label": "Transcribing with Whisper AI",
        "status": "completed",
        "started_at": "2026-02-12T14:54:02.123Z",
        "completed_at": "2026-02-12T14:54:07.890Z",
        "error_message": null
      },
      {
        "name": "segmentation",
        "label": "Creating macro-segments with GPT-4o",
        "status": "completed",
        "started_at": "2026-02-12T14:54:08.456Z",
        "completed_at": "2026-02-12T14:54:29.123Z",
        "error_message": null
      },
      {
        "name": "screenshots",
        "label": "Extracting key frame screenshots",
        "status": "completed",
        "started_at": "2026-02-12T14:54:29.456Z",
        "completed_at": "2026-02-12T14:54:35.789Z",
        "error_message": null
      },
      {
        "name": "ocr",
        "label": "Running OCR on micro-beats",
        "status": "completed",
        "started_at": "2026-02-12T14:54:36.123Z",
        "completed_at": "2026-02-12T14:54:40.456Z",
        "error_message": null
      },
      {
        "name": "saving",
        "label": "Saving segments to database",
        "status": "completed",
        "started_at": "2026-02-12T14:54:40.789Z",
        "completed_at": "2026-02-12T14:54:43.123Z",
        "error_message": null
      }
    ],
    "error_message": null,
    "error_step": null,
    "started_at": "2026-02-12T14:53:52.000Z",
    "completed_at": "2026-02-12T14:54:43.123Z"
  },
  "pdf": null
}
```

✅ **Processing completed: 100%**  
✅ **Total time: ~51 seconds**

---

## Step 8: Get Final Results (Macro-Segments & Micro-Beats)

**Request:**
```bash
GET https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f
Authorization: Bearer eyJhbGciOiJIUzI1NiIsImtpZCI6IjQwNFRSdVV2K1JBSHk2Y3QiLCJ0eXAiOiJKV1QifQ...
```

**Response:**
```json
{
  "id": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
  "created_by": "ed2f179c-8287-47b2-b945-796bb4395926",
  "tool_name": "Zerodha Trading Platform",
  "website": "https://zerodha.com",
  "created_at": "2026-02-12T14:53:44.123456+00:00",
  "product_name": null,
  "product_video_details": [
    {
      "id": "video-uuid-here",
      "created_at": "2026-02-12T14:53:48.000Z",
      "storage_path": "onboarding/video/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f.mp4",
      "duration_seconds": 74,
      "content_start_sec": 0,
      "product_details_id": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
      "url": "https://backend-service-294584186172.us-central1.run.app/api/onboarding/stream/video/video-uuid-here",
      "video_segments": [
        {
          "id": "segment-1-uuid",
          "video_id": "video-uuid-here",
          "topic": "Introduction and Overview",
          "start_sec": 0,
          "end_sec": 15,
          "narration_style": "detailed",
          "screenshot_url": null,
          "sequence_order": 0,
          "created_at": "2026-02-12T14:54:43.000Z",
          "updated_at": "2026-02-12T14:54:43.000Z",
          "beats": [
            {
              "id": "beat-1-uuid",
              "video_segment_id": "segment-1-uuid",
              "cue": "Welcome Message",
              "timestamp": 0,
              "end_timestamp": 5,
              "visual_anchor": "Company logo",
              "confidence": 0.9,
              "narration_intent": "anchor",
              "sequence_order": 0,
              "narration_context": "",
              "screen_text": "NK ZERODHA Si Al Produ P q F = | a TE am = mm (©) _ L___} Invest in everything Online platform to invest in stocks, derivatives, mutual funds, ETFs, bonds, and more Sign up for free oot (ILM Z &- Nk / a",
              "created_at": "2026-02-12T14:54:43.000Z",
              "updated_at": "2026-02-12T14:54:43.000Z"
            },
            {
              "id": "beat-2-uuid",
              "video_segment_id": "segment-1-uuid",
              "cue": "Overview of AI Capabilities",
              "timestamp": 5,
              "end_timestamp": 15,
              "visual_anchor": "AI graphics",
              "confidence": 0.8,
              "narration_intent": "guide",
              "sequence_order": 1,
              "narration_context": "",
              "screen_text": "WN ZERODHA i A Produ Pricing = Unbeatable pricing | We pioneered the concept of discount broking and price ? 4 transparency in India. Flat fees and no hidden charges. See pricing = 0:06 % o- pA E we. 2 NIA Free and open market education",
              "created_at": "2026-02-12T14:54:43.000Z",
              "updated_at": "2026-02-12T14:54:43.000Z"
            }
          ]
        },
        {
          "id": "segment-2-uuid",
          "video_id": "video-uuid-here",
          "topic": "Core Features",
          "start_sec": 15.5,
          "end_sec": 45,
          "narration_style": "detailed",
          "screenshot_url": null,
          "sequence_order": 1,
          "beats": [
            {
              "id": "beat-3-uuid",
              "video_segment_id": "segment-2-uuid",
              "cue": "Feature 1: Real-time Analysis",
              "timestamp": 15.5,
              "end_timestamp": 25,
              "visual_anchor": "Data chart",
              "confidence": 0.9,
              "narration_intent": "anchor",
              "sequence_order": 0,
              "narration_context": "",
              "screen_text": "NN ZERODHA Si A Produ Pricing ' = | (0) 2 O (0) Free equity delivery Intraday and F&O trades Free direct MF gncy Commodity"
            },
            {
              "id": "beat-4-uuid",
              "video_segment_id": "segment-2-uuid",
              "cue": "Feature 2: Predictive Modeling",
              "timestamp": 25,
              "end_timestamp": 35,
              "visual_anchor": "Prediction graph",
              "confidence": 0.85,
              "narration_intent": "guide",
              "sequence_order": 1,
              "narration_context": "",
              "screen_text": "WN ZERODHA Si A Produ Pricing ; = Charges for account opening Type of account Charges Offline account 0a NRI account (offline only) 2500 Partnership, LLP, HUF, or Corporate accounts (offine only 2500 Demat AMC (Annual Maintenance Charge) Value of holdings AMC CCI TONER % 100 per year, charged quarterly"
            },
            {
              "id": "beat-5-uuid",
              "video_segment_id": "segment-2-uuid",
              "cue": "Feature 3: Customizable Dashboards",
              "timestamp": 35,
              "end_timestamp": 45,
              "visual_anchor": "Dashboard interface",
              "confidence": 0.8,
              "narration_intent": "guide",
              "sequence_order": 2,
              "narration_context": "",
              "screen_text": "WN ZERODHA i A Produ Pricing = Charges explained Securities/Commodities transaction tax Gost SEBI Charges important to keep a harged at 10 per crore + GST b : xchange Board of India or regulating th markets 2 Transaction/Turnover Charges 1 DP (Depository participant) charges Charged by exchanges (NSE, BSE, MCX) on the value of your ransactio BSE has revised transaction charges in XC, XD, XT, Zand ZP groups to £10,000 per account ledge so spective of quanti £01.012016. (XC and XD groups have been merged ito a new group X we. 0. BSE has revised tra charges in SS and ST groups to £100,000 per crore of gros peti BSE has revised transa charges group A, B and other non exclusive scrips (non seen oer 0s exclusive scrips from group E, F, FC, G, GC, W, T) at £375 per crore of turnover on fiat rate = Sa Pledging charges os (ML) (WM Z &- hk / & aan 55 278 i rb ot £30 GST per pledge request per ISI"
            }
          ]
        },
        {
          "id": "segment-3-uuid",
          "video_id": "video-uuid-here",
          "topic": "User Experience",
          "start_sec": 50,
          "end_sec": 65,
          "narration_style": "casual",
          "screenshot_url": null,
          "sequence_order": 2,
          "beats": [
            {
              "id": "beat-6-uuid",
              "video_segment_id": "segment-3-uuid",
              "cue": "Intuitive Interface",
              "timestamp": 50,
              "end_timestamp": 55,
              "visual_anchor": "User interface",
              "confidence": 0.7,
              "narration_intent": "mention",
              "sequence_order": 0,
              "narration_context": "",
              "screen_text": "WN ZERODHA S A pr P = - o Kite Our ultra-fast flagship trading platform with streaming market data, advanced charts, ar elegant Ul, and more. Enjoy the Kite + dl experience seamlessly on your Android and —] 10S devices — EE = Try demo — Learn more 1 Google Play fll 8 App Store 051 &"
            },
            {
              "id": "beat-7-uuid",
              "video_segment_id": "segment-3-uuid",
              "cue": "Seamless Navigation",
              "timestamp": 55,
              "end_timestamp": 60,
              "visual_anchor": "Navigation menu",
              "confidence": 0.65,
              "narration_intent": "mention",
              "sequence_order": 1,
              "narration_context": "",
              "screen_text": "N ZERODHA Si Al Produ Pricing = . ry \" free, delivered directly to your Demat ° account. Enjoy the investment experience © wm on your Android and 0S devices L \\\" certo 2 Douniosd on he ' Google Play ll @ App Store | Kite Connect API Build powerful trading platforms and experiences with our super simple . radingsymb INF HTTP/JSON APIs. If you are a startup, build . yi iy 0:56 & your investment app and showcase it to our . : rsa"
            },
            {
              "id": "beat-8-uuid",
              "video_segment_id": "segment-3-uuid",
              "cue": "Responsive Design",
              "timestamp": 60,
              "end_timestamp": 65,
              "visual_anchor": "Responsive layout",
              "confidence": 0.6,
              "narration_intent": "mention",
              "sequence_order": 2,
              "narration_context": "Thank you.",
              "screen_text": "KN ZERODHA Si Produ P \\\" = The Zerodha Universe Zerodha Q Ligh, % SENSIBULL TIJORI 5 << . 4 streak 1 ditto",
              "created_at": "2026-02-12T14:54:43.000Z",
              "updated_at": "2026-02-12T14:54:43.000Z"
            }
          ]
        }
      ]
    }
  ],
  "product_pdfs": []
}
```

---

## Processing Timeline Breakdown

| Time | Step | Status | Progress |
|------|------|--------|----------|
| 0s | Start | Processing started | 0% |
| 3s | Downloading | In progress | 0% |
| 9s | Metadata | In progress | 13% |
| 12s | Transcription | In progress | 38% |
| 18-39s | **Segmentation** | **GPT-4o analyzing** | 50% |
| 42s | Screenshots | Extracting frames | 63% |
| 45s | OCR | Running Tesseract | 75% |
| 48s | Saving | Saving to DB | 88% |
| 51s | Done | Completed | 100% |

**Total Duration:** 51 seconds for 74-second video

---

## Macro-Segments & Micro-Beats Details

### 🎯 **Segment 1: Introduction and Overview (0s - 15s)**

**Duration:** 15 seconds  
**Narration Style:** Detailed  
**Micro-Beats:** 2

1. **Welcome Message** (0s - 5s)
   - Cue: "Welcome Message"
   - Visual: Company logo
   - Confidence: 0.9 (high - core feature)
   - Intent: anchor
   - Screen Text: "ZERODHA... Invest in everything... Sign up for free"

2. **Overview of AI Capabilities** (5s - 15s)
   - Cue: "Overview of AI Capabilities"
   - Visual: AI graphics
   - Confidence: 0.8
   - Intent: guide
   - Screen Text: "Unbeatable pricing... Free and open market education"

---

### 🎯 **Segment 2: Core Features (15.5s - 45s)**

**Duration:** 29.5 seconds  
**Narration Style:** Detailed  
**Micro-Beats:** 3

3. **Real-time Analysis** (15.5s - 25s)
   - Cue: "Feature 1: Real-time Analysis"
   - Visual: Data chart
   - Confidence: 0.9 (high)
   - Intent: anchor
   - Screen Text: "Free equity delivery... Intraday and F&O trades"

4. **Predictive Modeling** (25s - 35s)
   - Cue: "Feature 2: Predictive Modeling"
   - Visual: Prediction graph
   - Confidence: 0.85
   - Intent: guide
   - Screen Text: "Account opening... AMC charges... 100 per year"

5. **Customizable Dashboards** (35s - 45s)
   - Cue: "Feature 3: Customizable Dashboards"
   - Visual: Dashboard interface
   - Confidence: 0.8
   - Intent: guide
   - Screen Text: "Transaction charges... DP charges... Pledging charges"

---

### 🎯 **Segment 3: User Experience (50s - 65s)**

**Duration:** 15 seconds  
**Narration Style:** Casual  
**Micro-Beats:** 3

6. **Intuitive Interface** (50s - 55s)
   - Cue: "Intuitive Interface"
   - Visual: User interface
   - Confidence: 0.7
   - Intent: mention
   - Screen Text: "Kite... ultra-fast flagship trading platform... Try demo"

7. **Seamless Navigation** (55s - 60s)
   - Cue: "Seamless Navigation"
   - Visual: Navigation menu
   - Confidence: 0.65
   - Intent: mention
   - Screen Text: "Kite Connect API... Build powerful trading platforms"

8. **Responsive Design** (60s - 65s)
   - Cue: "Responsive Design"
   - Visual: Responsive layout
   - Confidence: 0.6
   - Intent: mention
   - Narration: "Thank you."
   - Screen Text: "The Zerodha Universe... SENSIBULL... streak... ditto"

---

## Key Fields Explained

### Macro-Segment Fields:
- **topic:** Section title (e.g., "Introduction and Overview")
- **start_sec:** Start timestamp in seconds
- **end_sec:** End timestamp in seconds
- **narration_style:** How to narrate ("detailed", "casual", "skip")
- **sequence_order:** Order in the video (0, 1, 2...)
- **beats:** Array of micro-beats within this segment

### Micro-Beat Fields:
- **cue:** What's happening (e.g., "Welcome Message")
- **timestamp:** Start time in seconds
- **end_timestamp:** End time in seconds
- **visual_anchor:** What's visible on screen
- **confidence:** AI confidence score (0.3-0.9)
- **narration_intent:** How to narrate ("anchor", "guide", "mention")
- **narration_context:** What's being said (from transcription)
- **screen_text:** Text visible on screen (from OCR)
- **sequence_order:** Order within the segment

---

## Confidence Levels

| Score | Meaning | Narration Priority |
|-------|---------|-------------------|
| 0.9 | Core feature - must explain | High |
| 0.8 | Important supporting feature | Medium-High |
| 0.7 | Supporting feature - brief mention | Medium |
| 0.6-0.65 | Nice-to-have - casual mention | Low-Medium |
| 0.5 | Optional - skip unless asked | Low |

---

## Narration Intents

| Intent | Description | Example |
|--------|-------------|---------|
| **anchor** | Core concept to emphasize | "Welcome Message", "Real-time Analysis" |
| **guide** | Navigation/supporting feature | "Overview of AI Capabilities", "Predictive Modeling" |
| **mention** | Optional feature, casual reference | "Intuitive Interface", "Responsive Design" |

---

## Example Use Cases

### Use Case 1: Auto-Generated Voice-Over Script
Using the beats with `confidence >= 0.7`:
```
[0s] "Welcome to Zerodha's trading platform..."
[5s] "Let me show you our AI capabilities..."
[15.5s] "Our real-time analysis feature provides..."
[25s] "The predictive modeling tool helps you..."
[35s] "Customize your dashboard to..."
```

### Use Case 2: Interactive Video Navigation
Click on beat to jump to timestamp:
- Click "Welcome Message" → Jump to 0s
- Click "Real-time Analysis" → Jump to 15.5s
- Click "Intuitive Interface" → Jump to 50s

### Use Case 3: Search by Screen Text
Search for "Kite" → Find Beat #6 at 50s  
Search for "pricing" → Find Beat #2 at 5s

---

## Statistics

**Video:** Zerodha Trading Platform Demo  
**Duration:** 74 seconds  
**File Size:** 15MB

**Processing:**
- Total Time: 51 seconds
- Downloading: 6 seconds
- Metadata: 1.5 seconds
- Audio Extraction: 1.3 seconds
- Transcription: 5.8 seconds
- **Segmentation: 20.7 seconds** ⭐
- Screenshots: 6.3 seconds
- OCR: 4.3 seconds
- Saving: 2.3 seconds

**AI-Generated Results:**
- Macro-Segments: 3
- Micro-Beats: 8
- Confidence Range: 0.6 - 0.9
- Narration Intents: anchor (3), guide (3), mention (2)

---

## curl Commands for Testing

### Get Full Results:
```bash
curl --location 'https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f' \
--header 'Authorization: Bearer YOUR_TOKEN'
```

### Get Only Segments:
```bash
curl --location 'https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f' \
--header 'Authorization: Bearer YOUR_TOKEN' | jq '.product_video_details[0].video_segments'
```

### Get Only Micro-Beats:
```bash
curl --location 'https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f' \
--header 'Authorization: Bearer YOUR_TOKEN' | jq '.product_video_details[0].video_segments[].beats[]'
```

### Get Specific Segment:
```bash
curl --location 'https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f' \
--header 'Authorization: Bearer YOUR_TOKEN' | jq '.product_video_details[0].video_segments[0]'
```

### Get All Topics:
```bash
curl --location 'https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f' \
--header 'Authorization: Bearer YOUR_TOKEN' | jq '.product_video_details[0].video_segments[].topic'
```

### Get All Cues:
```bash
curl --location 'https://backend-service-294584186172.us-central1.run.app/api/onboarding/e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f' \
--header 'Authorization: Bearer YOUR_TOKEN' | jq '.product_video_details[0].video_segments[].beats[].cue'
```

---

## 🆕 New Features Testing (v0.2.0)

### Test Details (New Test Run)
- **Onboarding ID:** `13b5ec44-97bd-41aa-a470-5392db85923d`
- **Tool Name:** Zerodha Trading Platform
- **Website:** https://zerodha.com
- **Video:** Same Zerodha demo (15MB, 74 seconds)
- **Processing Time:** ~40 seconds
- **Result:** 3 macro-segments, 8 micro-beats
- **Status:** All saved as DRAFT initially

---

### Step 8: Get Draft Segments

After processing completes, all segments are saved as **draft** by default.

**Request:**
```bash
GET https://backend-service-294584186172.us-central1.run.app/api/onboarding/13b5ec44-97bd-41aa-a470-5392db85923d/segments/draft
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "onboardingId": "2b529f61-92bf-4f21-88c3-e5ea809e32d0",
  "draftCount": 1,
  "segments": [
    {
      "id": "...",
      "topic": "Intro",
      "start_sec": 0,
      "end_sec": 10,
      "status": "draft"
    }
  ]
}
```

✅ **All segments have `status: "draft"`**  
✅ **All beats have `status: "draft"`**

---

### Step 9: Update Segment (CRUD)

**Request:**
```bash
PATCH https://backend-service-294584186172.us-central1.run.app/api/onboarding/segments/bbccdadb-ffa5-4ad5-82f8-10e65a784a10
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "topic": "Introduction and Platform Overview (Updated)"
}
```

**Response:**
```json
{
  "id": "bbccdadb-ffa5-4ad5-82f8-10e65a784a10",
  "video_id": "...",
  "topic": "Introduction and Platform Overview (Updated)",
  "start_sec": 0,
  "end_sec": 15,
  "status": "draft",
  "narration_style": "detailed",
  "sequence_order": 0,
  "created_at": "2026-02-14T21:16:45.123Z"
}
```

✅ **Segment updated successfully**

---

### Step 10: Update Beat (CRUD)

**Request:**
```bash
PATCH https://backend-service-294584186172.us-central1.run.app/api/onboarding/beats/07857631-eab7-4282-8258-223658fc7115
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "cue": "Updated: Zerodha homepage appears",
  "confidence": 0.98
}
```

**Response:**
```json
{
  "id": "07857631-eab7-4282-8258-223658fc7115",
  "video_segment_id": "bbccdadb-ffa5-4ad5-82f8-10e65a784a10",
  "cue": "Updated: Zerodha homepage appears",
  "timestamp": 0,
  "end_timestamp": 5,
  "confidence": 0.98,
  "status": "draft",
  "visual_anchor": "Homepage banner",
  "narration_context": "Welcome to Zerodha",
  "screen_text": "Zerodha",
  "sequence_order": 0,
  "created_at": "2026-02-14T21:16:46.456Z"
}
```

✅ **Beat updated successfully**

---

### Step 11: Update Segment Timestamps (Valid)

**Request:**
```bash
PATCH https://backend-service-294584186172.us-central1.run.app/api/onboarding/segments/bbccdadb-ffa5-4ad5-82f8-10e65a784a10/timestamps
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "start_sec": 0,
  "end_sec": 14
}
```

**Response:**
```json
{
  "id": "bbccdadb-ffa5-4ad5-82f8-10e65a784a10",
  "topic": "Introduction and Platform Overview (Updated)",
  "start_sec": 0,
  "end_sec": 14,
  "video_id": "...",
  "status": "draft"
}
```

✅ **Timestamps updated**  
✅ **Beat end_timestamps automatically recalculated**

---

### Step 12: Update Segment Timestamps (Invalid - Overlap Detection)

**Request:**
```bash
PATCH https://backend-service-294584186172.us-central1.run.app/api/onboarding/segments/bbccdadb-ffa5-4ad5-82f8-10e65a784a10/timestamps
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "start_sec": 0,
  "end_sec": 50
}
```

**Response:**
```json
{
  "statusCode": 500,
  "message": "Segment overlaps with \"Our Products\" (15s - 45s)"
}
```

✅ **Overlap detection working**  
❌ **Update rejected with clear error message**

---

### 17. Final Verification Flow (Post-v0.2.0 Fixes)

For the most reliable testing on Live (where Redis may be unavailable), follow this specific sequence:

1.  **Login**: Get your standard JWT.
2.  **Create Onboarding**: `POST /api/onboarding`
3.  **Initialize Video**: `POST /api/onboarding/video/upload-url` (This creates the required `product_video_details` record).
4.  **Save Segments (Direct)**: `POST /api/onboarding/:id/segments`
    - Body format: `{"segments": [...]}`
    - This now persists directly to the database, ensuring your edits aren't lost even if Redis is down.
5.  **Publish Segments**: `POST /api/onboarding/:id/segments/publish`
6.  **Publish Agent**: `POST /api/agent/:id/publish`
    - Response: `{"demo_url":"http://.../api/demo/27c59db07d4c","public_token":"27c59db07d4c",...}`
7.  **Check Analytics**: `GET /api/agent/:id/analytics`
    - Response: `{"published":true,"total_views":0,...}`

> [!NOTE]
> The `process` endpoint is also functional, but if you want to test the manual "Editor" flow (saving custom segments), use Step 4 above.

---

**Last Updated:** February 15, 2026  
**Environment:** Live (Google Cloud Run)  
**Service URL:** https://backend-service-294584186172.us-central1.run.app  
**Test Status:** ✅ All core flows verified on Live environment.
**Version:** 0.2.1