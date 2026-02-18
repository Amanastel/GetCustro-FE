# Backend API for Frontend

Endpoints consumed by the dashboard and editor. Base URL: `/api` (e.g. `https://your-host/api`).

**Actual responses below were tested on:** 2026-02-16 (local backend on port 5001, after restart). Auth: `pradeep@getaligned.work`. Migrations 006 and 007 applied in Supabase; all endpoints returned 200 with the responses shown.

---

## 1. Demo Links CRUD

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/onboarding/:id/demo-links` | List demo links for an agent |
| POST | `/api/onboarding/:id/demo-links` | Create a demo link (publish agent) |
| DELETE | `/api/onboarding/:id/demo-links/:linkId` | Delete a demo link |

**GET /api/onboarding/:id/demo-links** — Response (actual tested):
```json
[
  {
    "id": "80a74d7b-a4b3-4542-815e-55096d6460d1",
    "agent_id": "e9c5d7b2-eb01-44cc-bc88-8c7d9acac79f",
    "link_slug": "6e51154da357",
    "visibility": "public",
    "clicks": 0,
    "shares": 0,
    "is_active": true
  }
]
```
When no link exists: `[]`.

**POST /api/onboarding/:id/demo-links** — Body (optional):
```json
{
  "access_type": "public",
  "allowed_emails": ["user@example.com"]
}
```
Actual response:
```json
{
  "demo_url": "http://localhost:5001/api/demo/6e51154da357",
  "public_token": "6e51154da357",
  "is_active": true,
  "access_type": "public",
  "allowed_emails": []
}
```

**DELETE /api/onboarding/:id/demo-links/:linkId** — Actual response:
```json
{
  "success": true
}
```

---

## 2. Demo Views / Analytics

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/onboarding/:id/demo-views` | List view events for an agent |
| GET | `/api/analytics/summary` | Aggregated stats for current user's agents |

**GET /api/onboarding/:id/demo-views** — Response (actual tested):
```json
[]
```
When there are views, each item: `{ "id", "agent_id", "video_loaded": true, "created_at", "viewer_ip" }`.

**GET /api/analytics/summary** — Actual response:
```json
{
  "totalClicks": 9,
  "totalShares": 0,
  "totalViews": 9
}
```
(Values are for the current user's agents.)

---

## 3. User Profile

Already implemented. Used by Dashboard for display name.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/user/profile` | Get display name, avatar, role |
| PUT | `/api/user/profile` | Update display name or avatar |

**PUT** body: `{ "displayName": "..." }` or `{ "display_name": "..." }`, `{ "avatarUrl": "..." }`.

**GET /api/user/profile** — Actual response:
```json
{
  "id": "ed2f179c-8287-47b2-b945-796bb4395926",
  "role": "admin",
  "displayName": "Live Tester Updated",
  "avatarUrl": null
}
```

**PUT /api/user/profile** — Actual response:
```json
{
  "success": true,
  "profile": {
    "id": "ed2f179c-8287-47b2-b945-796bb4395926",
    "role": "admin",
    "displayName": "Live Tester",
    "avatarUrl": null
  }
}
```

---

## 4. User Roles

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/user/roles` | Check if user is admin / get role |

**GET /api/user/roles** — Actual response:
```json
{
  "role": "admin",
  "admin": true
}
```

---

## 5. Publish / Unpublish Agent

| Method | Path | Description |
|--------|------|-------------|
| PATCH | `/api/onboarding/:id/status` | Toggle agent status (draft ↔ published) |

**Body:** `{ "status": "published" }` or `{ "status": "draft" }`.

Actual responses:
```json
{"success": true, "status": "published"}
```
```json
{"success": true, "status": "draft"}
```
Requires migration 006 (`product_details.status` column).

---

## 6. Segment & Beat (Extended Fields)

### Update macro segment  
**PATCH /api/onboarding/segments/:id**

Body may include:
- `topic`, `narration_style`, `start_sec`, `end_sec`
- `title`, `description`, `notes`, `speaker`, `mood`
- `tags`: `["intro", "important"]`
- `attachments`: `[{ "name": "file.pdf", "size": "1.2MB", "type": "application/pdf" }]`

### Update micro segment (beat)  
**PATCH /api/onboarding/beats/:id**

Body may include:
- `cue`, `confidence`, `visual_anchor`, `narration_intent`, `timestamp`, `end_timestamp`, `narration_context`, `screen_text`
- `title`, `description`, `notes`, `speaker`, `mood`
- `tags`: `["detail"]`
- `attachments`: `[]`

**PATCH /api/onboarding/segments/:id** — Actual response (with extended fields):
```json
{
  "id": "b6c715a3-135c-4f2f-87a8-f771a6758d86",
  "video_id": "ba4240cc-1f38-4ee3-9659-4141997b2b7d",
  "topic": "Intro",
  "start_sec": 0,
  "end_sec": 14,
  "narration_style": "detailed",
  "sequence_order": 0,
  "created_at": "2026-02-12T16:21:40.962+00:00",
  "updated_at": "2026-02-15T19:00:08.321297+00:00",
  "screenshot_url": "https://storage.googleapis.com/demo-tool-assets/screenshots/ba4240cc-1f38-4ee3-9659-4141997b2b7d/0.jpg",
  "status": "published",
  "title": "Display Title",
  "description": "Short desc",
  "notes": "Note",
  "speaker": null,
  "mood": null,
  "tags": ["intro"],
  "attachments": []
}
```

**PATCH /api/onboarding/beats/:id** — Actual response (with extended fields):
```json
{
  "id": "3262a9b8-64e3-4f10-893d-389ea15d040e",
  "video_segment_id": "b6c715a3-135c-4f2f-87a8-f771a6758d86",
  "cue": "Updated Cue",
  "timestamp": 0,
  "visual_anchor": "Company logo",
  "confidence": 0.9,
  "narration_intent": "anchor",
  "sequence_order": 0,
  "created_at": "2026-02-12T16:21:41.596338+00:00",
  "end_timestamp": 5,
  "narration_context": "",
  "screen_text": "NK ZERODHA Si Al Produ...",
  "status": "published",
  "title": "Beat Title",
  "description": "Beat desc",
  "notes": null,
  "speaker": null,
  "mood": null,
  "tags": ["detail"],
  "attachments": []
}
```
Requires migration 007 for extended fields.

---

## Auth

All endpoints above (except public demo view) require:

```
Authorization: Bearer <access_token>
```

Get token via `POST /api/auth/login` with `{ "email", "password" }`.

---
