│   │   ├── core/             # Theme, constants, network client, router, l10n
│   │   ├── data/             # Models, remote data sources, repositories impl
│   │   ├── domain/           # Entities, repository contracts, use cases
│   │   └── presentation/     # Screens, widgets, state (Riverpod providers)
│   ├── assets/
│   ├── l10n/                 # Multi‑language ARB files
│   └── pubspec.yaml
│
├── database/                 # SQL migrations + seed data
│   ├── migrations/
│   └── seeds/
│
├── assets/                   # Shared brand assets (logo, icons)
├── docs/                     # Architecture, API reference, runbooks
├── .env.example              # Environment variable template
└── docker-compose.yml        # Local dev: Postgres + Redis + API
```

---

## 3. Clean Architecture (Backend)

Dependencies point **inward only**. Inner layers never import outer layers.

```
  delivery/http  ──▶  usecase  ──▶  domain  ◀──  repository
       (Gin)          (logic)     (entities)      (Postgres)
                          ▲                            │
                          └──────── interfaces ────────┘
```

- **domain** — Pure Go structs (entities) + repository interfaces. Zero external
  dependencies. Example: `User`, `Tent`, `Booking`, `UserRepository`.
- **usecase** — Business rules. Depends only on `domain`. Example:
  `BookingUsecase.CreateBooking()` enforces availability, surge pricing, KYC.
- **repository** — Implements the `domain` interfaces against PostgreSQL.
- **delivery/http** — Gin handlers translate HTTP ⇄ usecase calls. Owns routing,
  middleware (JWT, CORS, rate‑limit, logging), and request/response DTOs.
- **service** — Third‑party adapters (Razorpay, Twilio/MSG91 OTP, Google Maps, S3).

Dependency injection is wired manually in `cmd/api/main.go` (constructor injection).

---

## 4. Feature → Module Map

| Feature              | Backend module(s)                     | Frontend screen(s)              |
|----------------------|---------------------------------------|---------------------------------|
| OTP Login            | service/otp, usecase/auth             | auth/login, auth/otp            |
| User Registration    | usecase/auth, repository/user         | auth/register                   |
| User Profile         | usecase/user                          | profile/profile                 |
| KYC Verification     | usecase/kyc, service/storage          | kyc/kyc                         |
| Search Tents         | usecase/tent, repository/tent         | explore/explore                 |
| Filters              | usecase/tent (query params)           | explore/filters                 |
| Google Maps          | service/maps                          | explore/map                     |
| Tent Details         | usecase/tent                          | tent/details                    |
| Live Availability    | delivery/ws, usecase/availability     | tent/details (WS subscribe)     |
| Booking System       | usecase/booking                       | booking/booking                 |
| Payment Integration  | service/payment (Razorpay)            | payment/payment                 |
| QR Code Ticket       | usecase/booking, pkg/qrcode           | booking/ticket                  |
| Booking History      | usecase/booking                       | bookings/history                |
| Reviews & Ratings    | usecase/review                        | reviews/review                  |
| Wishlist             | usecase/wishlist                      | wishlist/wishlist               |
| Notifications        | service/notification (FCM)            | notifications/notifications     |
| AI Chat Support      | service/ai (LLM proxy)                | support/chat                    |
| Emergency SOS        | usecase/sos, service/notification     | sos/sos                         |
| Admin Dashboard      | usecase/admin, RBAC middleware        | admin/*                         |
| Tent Owner Dashboard | usecase/owner, RBAC middleware        | owner/*                         |
| Analytics            | usecase/analytics                     | admin/analytics                 |
| Multi‑language       | —                                     | core/l10n (ARB)                 |
| Dark Mode            | —                                     | core/theme                      |

---

## 5. API Conventions

- Base path: `/api/v1`
- JSON only. `Content-Type: application/json`.
- Auth: `Authorization: Bearer <access_token>`.
- Standard envelope:
  ```json
  { "success": true, "data": { }, "error": null }
  ```
- Errors return `success: false` with a machine code and human message:
  ```json
  { "success": false, "data": null, "error": { "code": "BOOKING_UNAVAILABLE", "message": "No tents left for these dates." } }
  ```
- Pagination: `?page=1&limit=20`, response includes `meta: { page, limit, total }`.

### Roles (RBAC)
`pilgrim` (default) · `tent_owner` · `admin`. Enforced by JWT `role` claim + middleware.

---

## 6. Authentication Flow

1. `POST /auth/otp/request` → server generates OTP, stores in Redis (TTL 5 min),
   sends via SMS provider. Never returns the OTP in production.
2. `POST /auth/otp/verify` → on match, issue **access token** (15 min) and
   **refresh token** (30 days). New numbers are auto‑registered as `pilgrim`.
3. `POST /auth/refresh` → exchange a valid refresh token for a new access token.
4. `POST /auth/logout` → revoke the refresh token.

---

## 7. Build Order (file sequence)

Files are generated one at a time, in this order:

1. `docs/ARCHITECTURE.md` ← **you are here**
2. `.env.example` — all environment variables with placeholders
3. `docker-compose.yml` — local Postgres + Redis + API
4. `database/migrations/0001_init.sql` — core schema
5. `backend/go.mod` — Go module + dependencies
6. `backend/internal/config/config.go` — env loading
7. `backend/internal/domain/*` — entities + repository interfaces
8. `backend/pkg/*` — jwt, hash, response, validator helpers
9. `backend/internal/repository/*` — Postgres implementations
10. `backend/internal/usecase/*` — business logic
11. `backend/internal/service/*` — OTP, payment, maps, storage adapters
12. `backend/internal/delivery/http/*` — router, middleware, handlers
13. `backend/cmd/api/main.go` — wire everything together
14. `frontend/pubspec.yaml` → `frontend/lib/*` — Flutter app, screen by screen
15. `database/seeds/*` — sample tents and Kumbh calendar

Each file states its number, path, purpose, and dependencies before the code.

---

_This is the reference prototype's evolution into a production system. The static
prototype in the repo root remains as a UX reference while this build proceeds._
