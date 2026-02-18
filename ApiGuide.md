# Publish, Demo & Analytics – How It Works

This guide explains how to **publish** an agent, get a **shareable demo URL**, and view **analytics**. All endpoints use the API base: `https://backend-service-294584186172.us-central1.run.app/api` (or your deployed URL). **Response examples below are from live API tests** (2026-02-15).

---

## 1. End-to-end flow (summary)

```
Create onboarding → Upload video → Run pipeline → Publish segments → Publish agent (create demo link)
                                                                              ↓
                         Share demo URL → Viewers open link → GET /api/demo/:token (view recorded)
                                                                              ↓
                         Dashboard: GET analytics/summary, GET agent/:id/analytics, GET onboarding/:id/demo-views
```

| Step | What you do | API / Result |
|------|-------------|--------------|
| 1 | Create an agent (onboarding) | `POST /api/onboarding` → `id` (agent ID) |
| 2 | Get upload URL & upload video | `POST /api/onboarding/video/upload-url` → upload to GCS |
| 3 | Run pipeline | `POST /api/onboarding/:id/process` → poll `GET /api/onboarding/:id/processing-status` until completed |
| 4 | Publish segments (draft → published) | `POST /api/onboarding/:id/segments/publish` |
| 5 | Publish agent / create demo link | `POST /api/onboarding/:id/demo-links` → **demo_url** (this is the URL to share) |
| 6 | Share the demo | Share **demo_url** (e.g. `https://.../api/demo/<token>`); no login required for public demos |
| 7 | View analytics | `GET /api/analytics/summary`, `GET /api/agent/:id/analytics`, `GET /api/onboarding/:id/demo-views` |

---

## 2. Publish flow (step by step)

### 2.1 Publish segments (required before creating a demo link)

Segments start as **draft**. You must publish them before the agent can have a demo link.

**Request:**
```http
POST /api/onboarding/:id/segments/publish
Authorization: Bearer <access_token>
```
No body.

**Response (success) — actual API:**
```json
{
  "success": true,
  "message": "Published 6 segment(s)",
  "publishedCount": 6
}
```

**Response (nothing to publish) — actual API:**
```json
{
  "success": true,
  "message": "No draft segments to publish",
  "publishedCount": 0
}
```

If you skip this step and call “create demo link” anyway, the API returns **400** with:  
`"No published segments found. Please publish segments first."`

---

### 2.2 Create demo link (publish agent)

Creates a shareable demo URL for the agent. If a link already exists, it returns the existing one (and optionally updates access settings).

**Request:**
```http
POST /api/onboarding/:id/demo-links
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "access_type": "public",
  "allowed_emails": []
}
```

- **access_type:** `"public"` (anyone with link) or `"private"` (optional: restrict by `allowed_emails`).
- **allowed_emails:** optional; used when access is private.

**Response — actual API (2026-02-15):**
```json
{
  "demo_url": "https://backend-service-294584186172.us-central1.run.app/api/demo/0c973c1ec42b",
  "public_token": "0c973c1ec42b",
  "is_active": true,
  "access_type": "public",
  "allowed_emails": []
}
```

**Alternative endpoint:** `POST /api/agent/:id/publish` — same behaviour (same body and response shape).

---

### What URL you can share when you publish

When you call **POST /api/onboarding/:id/demo-links** (or **POST /api/agent/:id/publish**), the response includes **demo_url**. That is the **exact URL to share** with viewers.

**Format:**
```
https://<your-backend-host>/api/demo/<public_token>
```

**Live example (after publish):**
```
https://backend-service-294584186172.us-central1.run.app/api/demo/0c973c1ec42b
```

- **Share this link** in email, Slack, or your app. Anyone who opens it can view the demo (for **public** access).
- No login required for the viewer; opening the URL loads the agent, video, and segments and records a view for analytics.
- The **public_token** (e.g. `f702c6261b1c`) is stable: the same link keeps working until you delete the demo link or turn it off.

**Where to get it:**
- From the **publish** response: use the `demo_url` field.
- From the dashboard: **GET /api/onboarding/:id/demo-links** returns `link_slug` (same as public_token); build the URL as `https://<host>/api/demo/<link_slug>`.
- From per-agent analytics: **GET /api/agent/:id/analytics** returns `demo_url` when the agent is published.

**How the user “plays” the demo:**  
Open **demo_url** in a browser (or embed in an iframe / app). The page or app calls `GET /api/demo/:publicToken` to load agent + video + segments; the backend records a view. The demo response returns **video.id** (not `video.url`); use the stream URL `https://<host>/api/onboarding/stream/video/<video.id>` in `<video src="...">` to play the video.

---

### 2.3 Toggle agent status (draft / published)

You can mark the agent as “published” or “draft” in the product sense (separate from “has a demo link”).

**Request:**
```http
PATCH /api/onboarding/:id/status
Authorization: Bearer <access_token>
Content-Type: application/json

{ "status": "published" }
```
or `{ "status": "draft" }`.

**Response:**
```json
{ "success": true, "status": "published" }
```

---

## 3. Demo link (public view)

When someone opens the **demo_url** (e.g. in a browser or app), the frontend typically calls:

**Request:**
```http
GET /api/demo/:publicToken
```
No auth for **public** demos. Optional: `Authorization: Bearer <token>` for private demos or to pass viewer identity.

**Response — actual API (2026-02-15):**
```json
{
  "agent": {
    "id": "ff45c7b3-5ae1-4425-8ea8-ef5b9ed45584",
    "tool_name": "WhatsApp Pipeline Test",
    "product_name": null,
    "website": "https://whatsapp.com"
  },
  "video": {
    "id": "e58a72ab-ef1f-47cf-8983-310eee75a5ff",
    "storage_path": "onboarding/video/ff45c7b3-5ae1-4425-8ea8-ef5b9ed45584.mp4",
    "duration_seconds": 249,
    "content_start_sec": 0
  },
  "segments": [
    {
      "id": "8d2dda9c-b7b8-4129-8066-172b6e9dcadd",
      "topic": "Introduction to Figma",
      "start_sec": 0,
      "end_sec": 11.6,
      "narration_style": "detailed",
      "sequence_order": 0,
      "screenshot_url": "https://storage.googleapis.com/demo-tool-assets/screenshots/e58a72ab-ef1f-47cf-8983-310eee75a5ff/0.jpg",
      "status": "published",
      "micro_video_segments": [
        {
          "id": "7ed92267-5b03-4da1-bdd6-08549c651200",
          "cue": "Initial view of design file",
          "timestamp": 7.4,
          "confidence": 0.9,
          "end_timestamp": 11.6,
          "visual_anchor": "blank design file",
          "sequence_order": 1,
          "narration_intent": "guide",
          "narration_context": "When you open up a design file, the first thing you see is pretty much nothing."
        }
      ]
    }
  ]
}
```

- **agent:** onboarding (product) info: `id`, `tool_name`, `product_name`, `website`.
- **video:** `id`, `storage_path`, `duration_seconds`, `content_start_sec`. The API does not return a `url` field; use the **stream URL** for playback: `https://<host>/api/onboarding/stream/video/<video.id>` (supports Range requests for seeking).
- **segments:** published segments, each with `micro_video_segments` (beats) containing `cue`, `timestamp`, `narration_context`, etc.

Each successful `GET /api/demo/:publicToken` is recorded as a **view** (for analytics).

---

## 4. How the token and views work (everything in one place)

### 4.1 What the token is

- When you **publish** an agent (`POST /api/onboarding/:id/demo-links` or `POST /api/agent/:id/publish`), the backend creates or reuses a **demo link** for that agent.
- Each demo link has a **public_token** (e.g. `f702c6261b1c`): a short, URL‑safe string that uniquely identifies that shareable link.
- The **shareable URL** is always:  
  `https://<host>/api/demo/<public_token>`  
  So the token is the last path segment of the demo URL.

**Same token, same link:** One agent has at most one demo link at a time. If you publish again, you get the **same** `public_token` and `demo_url` (the link is updated, not duplicated). The token is tied to the **agent (onboarding) ID** in the database.

### 4.2 Where the token comes from and where you see it

| Where | What you get |
|-------|----------------|
| **POST /api/onboarding/:id/demo-links** (or **POST /api/agent/:id/publish**) | Response includes **public_token** and **demo_url** (URL = host + `/api/demo/` + public_token). |
| **GET /api/onboarding/:id/demo-links** | Each item has **link_slug** — that is the **public_token** for that agent’s demo link. |
| **GET /api/agent/:id/analytics** | When published, response includes **public_token** and **demo_url**. |

So: **token** = **link_slug** in the demo-links list, and it’s the same value used in **demo_url** and **public_token** in the other endpoints.

### 4.3 How a view is recorded

1. A **viewer** opens the shareable URL (e.g. in a browser or app).
2. The frontend calls **GET /api/demo/:publicToken** (with that token in the path).
3. The backend:
   - Looks up the demo link by **public_token**.
   - Checks that the link is **active** and (for private links) that the viewer is allowed.
   - Loads the **agent**, **video**, and **published segments** and returns them.
   - **Records one view** for that demo link: stores a row in analytics (e.g. timestamp, viewer IP, optional viewer email, user-agent).
   - Updates the demo link’s **total_views** (and optionally **unique_viewers** / **last_viewed_at**).

So: **one successful GET /api/demo/:publicToken = one view**. No extra API call is needed to “record” the view; it happens inside that same request.

### 4.4 Where views show up (analytics)

| Endpoint | What it shows |
|----------|----------------|
| **GET /api/analytics/summary** | **totalClicks** / **totalViews**: sum of all views across **all** demo links owned by the logged‑in user. |
| **GET /api/agent/:id/analytics** | For **that** agent: **total_views**, **unique_viewers**, **last_viewed_at**, and **recent_views** (last 10 view events with viewed_at, ip_address, user_agent, viewer_email). |
| **GET /api/onboarding/:id/demo-views** | List of **view events** for that agent: each with **id**, **created_at** (when the view happened), **viewer_ip**, and **video_loaded**. |

So:

- **Summary** = totals across all your agents.
- **Per‑agent analytics** = totals + last view time + recent view list for one agent.
- **Demo-views** = full list of view events for one agent (for “who viewed and when”).

### 4.5 Token and view lifecycle (short)

```
You publish agent
  → Backend creates/updates demo link with a public_token
  → You share demo_url = https://<host>/api/demo/<public_token>

Viewer opens demo_url
  → Frontend calls GET /api/demo/<public_token>
  → Backend returns agent + video + segments and records one view (IP, time, etc.)

You check analytics
  → GET /api/analytics/summary          → total views across all your agents
  → GET /api/agent/:id/analytics       → this agent’s total_views, recent_views, demo_url
  → GET /api/onboarding/:id/demo-views → list of view events for this agent
```

If you **delete** the demo link (`DELETE /api/onboarding/:id/demo-links/:linkId`), that **public_token** stops working (GET /api/demo/:publicToken will 404 or error). View **history** for that link may still be available until you clear or archive it, depending on your backend. If you **publish again**, a **new** demo link (and new token) is created.

---

## 5. Managing demo links

### 5.1 List demo links for an agent

**Request:**
```http
GET /api/onboarding/:id/demo-links
Authorization: Bearer <access_token>
```

**Response — actual API (2026-02-15):**
```json
[
  {
    "id": "8902fbc1-007a-41e3-bf4d-d86042633490",
    "agent_id": "ff45c7b3-5ae1-4425-8ea8-ef5b9ed45584",
    "link_slug": "0c973c1ec42b",
    "visibility": "public",
    "clicks": 1,
    "shares": 0,
    "is_active": true
  }
]
```

When there are no links: `[]`.  
**link_slug** is the **public_token** used in the demo URL: `/api/demo/<link_slug>`.

---

### 5.2 Delete a demo link

**Request:**
```http
DELETE /api/onboarding/:id/demo-links/:linkId
Authorization: Bearer <access_token>
```

**Response:**
```json
{ "success": true }
```

After deletion, the old demo URL will no longer return data (404 or error). The agent can be “re-published” later with `POST /api/onboarding/:id/demo-links` to get a new link.

---

### 5.3 Toggle demo link on/off (without deleting)

**Request:**
```http
PATCH /api/agent/:id/demo-link
Authorization: Bearer <access_token>
Content-Type: application/json

{ "is_active": false }
```
or `{ "is_active": true }`.

**Response:**
```json
{ "success": true, "is_active": false }
```

When `is_active` is false, the demo URL can be disabled on the backend (depending on implementation); when true, the link works again.

---

## 6. Analytics

### 6.1 Aggregated summary (all your agents)

**Request:**
```http
GET /api/analytics/summary
Authorization: Bearer <access_token>
```

**Response — actual API (2026-02-15):**
```json
{
  "totalClicks": 11,
  "totalShares": 0,
  "totalViews": 11
}
```

Use this for a dashboard “total views / clicks” across all agents owned by the current user.

---

### 6.2 Per-agent analytics

**Request:**
```http
GET /api/agent/:id/analytics
Authorization: Bearer <access_token>
```

**Response — actual API (2026-02-15):**
```json
{
  "published": true,
  "demo_url": "https://backend-service-294584186172.us-central1.run.app/api/demo/0c973c1ec42b",
  "public_token": "0c973c1ec42b",
  "total_views": 1,
  "unique_viewers": 1,
  "last_viewed_at": "2026-02-15T21:27:57.446+00:00",
  "is_active": true,
  "created_at": "2026-02-15T21:27:50.268463+00:00",
  "recent_views": [
    {
      "viewer_email": null,
      "viewed_at": "2026-02-15T21:27:57.309421+00:00",
      "ip_address": "2409:4089:ae94:73d3:39cd:452d:8565:5b7e",
      "user_agent": "curl/8.7.1"
    }
  ],
  "access_type": "public",
  "allowed_emails": []
}
```

When the agent has **no** demo link: **published** is `false`, **demo_url** and **public_token** are `null`, counts are 0, **recent_views** is `[]`.

Use this to show “how this agent’s demo is doing” and recent viewers.

---

### 6.3 List view events (demo-views) for an agent

**Request:**
```http
GET /api/onboarding/:id/demo-views
Authorization: Bearer <access_token>
```

**Response — actual API (2026-02-15):**
```json
[
  {
    "id": "9a2110e1-d38d-4ff5-8236-31e45f1c6358",
    "agent_id": "ff45c7b3-5ae1-4425-8ea8-ef5b9ed45584",
    "video_loaded": true,
    "created_at": "2026-02-15T21:27:57.309421+00:00",
    "viewer_ip": "2409:4089:ae94:73d3:39cd:452d:8565:5b7e"
  }
]
```

When there are no views: `[]`. Use this for a “view log” or “who viewed this demo” list.

---

## 7. Quick reference table

| Goal | Method | Endpoint | Auth |
|------|--------|----------|------|
| Publish segments (draft → published) | POST | `/api/onboarding/:id/segments/publish` | Yes |
| Create demo link (publish agent) | POST | `/api/onboarding/:id/demo-links` or `/api/agent/:id/publish` | Yes |
| Set agent status (draft/published) | PATCH | `/api/onboarding/:id/status` | Yes |
| List demo links | GET | `/api/onboarding/:id/demo-links` | Yes |
| Delete demo link | DELETE | `/api/onboarding/:id/demo-links/:linkId` | Yes |
| Toggle demo link on/off | PATCH | `/api/agent/:id/demo-link` | Yes |
| Open demo (viewer) | GET | `/api/demo/:publicToken` | No (public) / optional (private) |
| Total views/clicks (all agents) | GET | `/api/analytics/summary` | Yes |
| Per-agent analytics | GET | `/api/agent/:id/analytics` | Yes |
| View log for agent | GET | `/api/onboarding/:id/demo-views` | Yes |

---

## 8. How the user can play the video

1. **From onboarding (editor):**  
   `GET /api/onboarding/:id` returns `product_video_details` with stream URLs (e.g. `.../api/onboarding/stream/video/:videoId`). Use that URL in `<video src="...">` to play.

2. **From demo (public):**  
   `GET /api/demo/:publicToken` returns `video.id` (and `storage_path`, `duration_seconds`). Build the stream URL as `https://<host>/api/onboarding/stream/video/<video.id>` and use it in `<video src="...">` in your demo page/app. The stream endpoint supports **Range** requests, so seeking works.

All stream URLs use the deployed base (no localhost) when `PUBLIC_API_URL` is set in the backend.

---

**Last verified:** 2026-02-15. All response samples in this doc are from **live API** calls against the deployed backend.  
**Base URL:** `https://backend-service-294584186172.us-central1.run.app/api`