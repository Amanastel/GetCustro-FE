# Missing Backend API Endpoints

Endpoints needed by the frontend that don't exist in the backend yet.

---

## 1. Demo Links CRUD (Implemented)
✅ `src/services/onboarding.ts`

## 2. Demo Views / Analytics (Implemented)
✅ `src/services/onboarding.ts` & `src/services/analytics.ts`

## 3. User Profile (Implemented)
✅ `src/services/user.ts`

## 4. Publish / Unpublish Agent (Implemented)
✅ `src/services/onboarding.ts`

## 5. User Roles (Implemented)
✅ `src/services/user.ts`

---


## 6. Extended Segment & Beat Fields (Implemented)
✅ Supported in `src/services/onboarding.ts` (VideoSegment & VideoBeat interfaces)


## 7. Pagination for Agents List
- `GET /api/onboarding`
  - Current behavior: Returns all agents (or a fixed limit).
  - Required behavior: Support `page` and `limit` query parameters for pagination.
  - Response structure should include metadata: `{ data: Agent[], meta: { total: number, page: number, limit: number, total_pages: number } }`

## 8. Persona-Specific Notes
- `POST /api/onboarding`
  - Current behavior: `persona` field might expect simple array or not support detailed structure.
  - Required behavior: `persona` field should accept an array of objects:
    ```json
    "persona": [
      {
        "name": "CTO",
        "role": "User",
        "note": "Focus on security and scalability."
      },
      {
        "name": "Sales Manager",
        "role": "User",
        "note": "Highlight ROI and ease of use."
      }
    ]
    ```
  - Backend must store these notes associated with each specific persona to allow for targeted tailoring.

## 9. Consolidated Analytics API
- `GET /api/analytics/dashboard`
  - Current behavior: Frontend iterates through every agent to fetch analytics individually (N+1 problem), causing slow loading.
  - Required behavior: A single endpoint that returns aggregated analytics for the user's dashboard.
  - Expected response:
    ```json
    {
      "summary": {
        "total_views": 100,
        "total_shares": 50,
        "total_clicks": 150
      },
      "recent_activity": [
        { "agent_id": "123", "action": "view", "timestamp": "...", "details": "..." }
      ],
      "top_agents": [
        { "id": "123", "name": "Agent A", "views": 50, "shares": 10 }
      ]
    }
    ```

## 10. OAuth Integration (Google & Microsoft)
- `POST /api/auth/google` & `POST /api/auth/microsoft`
  - Current behavior: Only email/password login is supported.
  - Required behavior: Support OAuth 2.0 flows for Google and Microsoft.
  - Frontend will send an authorization code or access token.
  - Backend must verify the token with the provider, find/create the user, and return a session token (JWT).

## 11. Passwordless / Magic Link Auth (Detailed Spec)
### 11.1 Send OTP / Magic Link
- **Endpoint:** `POST /api/auth/otp/send`
- **Request:**
  ```bash
  curl -X POST https://backend-service-294584186172.us-central1.run.app/api/auth/otp/send \
    -H "Content-Type: application/json" \
    -d '{ "email": "user@example.com" }'
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "OTP sent successfully"
  }
  ```

### 11.2 Verify OTP / Token
- **Endpoint:** `POST /api/auth/otp/verify`
- **Request:**
  ```bash
  curl -X POST https://backend-service-294584186172.us-central1.run.app/api/auth/otp/verify \
    -H "Content-Type: application/json" \
    -d '{
      "email": "user@example.com",
      "token": "123456",
      "type": "email"
    }'
  ```
- **Response:**
  ```json
  {
    "success": true,
    "user": { ... },
    "session": {
      "access_token": "...",
      "refresh_token": "..."
    }
  }
  ```

### 11.3 Magic Link Redirect Handling (Frontend Support)
- Supabase/Backend redirects user to: `http://localhost:3000/#access_token=...&refresh_token=...&type=magiclink`
- Frontend logic (already implemented in `MagicLinkHandler.tsx`):
  1. Parse URL hash for `access_token` and `refresh_token`.
  2. Store tokens in `localStorage`.
  3. Verify session with `GET /api/auth/me`.
  4. Clear URL hash and redirect to Dashboard.

## 12. Auth Providers Check
- `GET /api/auth/providers`
  - Current behavior: Endpoint not found (404).
  - Required behavior: Return available auth methods `{ "google": true, "microsoft": false }`.
