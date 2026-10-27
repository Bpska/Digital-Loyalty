# Frontend Architecture Guide — HeyLane Web Application

This document establishes the architecture patterns, directory conventions, and engineering standards for the HeyLane frontend application.

---

## 1. High-Level Architectural Principles

1. **Unidirectional Dependency Flow**:
   - `app/` &rarr; depends on `features/`, `shared/`, `core/`
   - `features/` &rarr; depends on `shared/`, `core/`
   - `shared/` &rarr; depends only on `core/`
   - `core/` &rarr; independent foundation (zero external dependencies on other app folders)
   - **Rule**: A feature module may **never** import another feature module directly without going through its public `index.js` interface.

2. **Presentation vs. Logic Separation**:
   - UI components focus purely on rendering and user interaction.
   - All network fetching, mutations, and business transformations are encapsulated inside custom domain hooks (`use<Feature>...`).
   - Raw HTTP calls are never written inline inside page/component JSX.

3. **Strict State Segregation**:
   - **Server State**: Managed exclusively by **TanStack React Query v5** (caching, deduplication, background invalidation).
   - **Client Session State**: Managed by **Zustand** (access tokens, current user, tenant switching).
   - **URL / Filter State**: Managed via React Router (`useSearchParams`, route parameters).
   - **Form / Transient UI State**: Managed via `react-hook-form` and local component state.

---

## 2. Directory Hierarchy

```text
src/
├── app/                                 # Application bootstrap & routing
│   ├── routes/                          # Global router configuration
│   └── routes/guards/                   # Declarative route guards
│       ├── AuthGuard.jsx                # Redirects unauthenticated traffic
│       ├── RoleGuard.jsx                # Validates user role permissions
│       └── LandingGuard.jsx             # Smart portal redirection
│
├── core/                                # Application runtime foundation
│   ├── config/                          # Validated environment & static config
│   │   ├── env.js                       # Zod runtime environment schema
│   │   └── site.js                      # Navigation metadata & site urls
│   ├── api/                             # Unified HTTP client
│   │   ├── httpClient.js                # Core Axios instance with interceptors
│   │   └── apiError.js                  # Normalized ApiError class
│   └── errors/                          # Failure recovery
│       ├── ErrorBoundary.jsx            # Sectional & root React error boundaries
│       └── ErrorFallback.jsx            # Polished fallback UI
│
├── shared/                              # Reusable across all business domains
│   ├── components/                      # Design system primitives & layouts
│   │   ├── ui/                          # Button, Dialog, Input, Tabs, etc.
│   │   └── layout/                      # AppShell, AppSidebar, AppTopBar
│   ├── hooks/                           # Generic utility hooks
│   ├── lib/                             # Shared utility libraries (cn, dates, i18n)
│   └── store/                           # Core Zustand stores (authStore)
│
├── features/                            # Domain-driven business features
│   ├── creators/                        # Affiliate & partner program
│   │   ├── api/                         # creatorsApi.js
│   │   ├── hooks/                       # useCreatorDashboard.js, useCreatorAuth.js
│   │   ├── components/                  # CreatorBadge, CreatorStatCard, CreatorPageHeader
│   │   ├── pages/                       # CreatorAuthPage.jsx, CreatorDashboardPage.jsx
│   │   └── index.js                     # Public export facade
│   ├── loyalty/                         # Loyalty programs, vouchers, checkins
│   ├── pos/                             # Fast billing terminal & cash drawers
│   ├── restaurant/                      # Kitchen display & table order taking
│   └── hotel/                           # Hotel PMS, bookings & tape chart
│
└── main.jsx                             # Application mount & global providers
```

---

## 3. Core API Client (`src/core/api/httpClient.js`)

All network traffic must go through the core HTTP client:

### Interceptors & Capabilities
- **Bearer Token Injection**: Automatically pulls the current `accessToken` from `localStorage` and attaches the `Authorization: Bearer <token>` header.
- **UUID Idempotency Protection**: Mutating methods (`POST`, `PUT`, `PATCH`, `DELETE`) automatically receive an `Idempotency-Key` header if one is not explicitly provided.
- **Mutexed Token Refresh Queue**: Automatically catches `401 Unauthorized` responses and refreshes the session via `/auth/refresh`. Concurrent requests are held in a memory queue to prevent refresh race conditions.
- **Normalized Response Envelopes**: Backwards-compatible payload structure supporting both `res.data` and unwrapped responses.
- **Standardized Error Normalization**: All errors are transformed into `ApiError` instances containing `.statusCode`, `.code`, and `.details`.

---

## 4. State Management Hierarchy

| Category | Storage Solution | Best Practices |
| :--- | :--- | :--- |
| **Server State** | TanStack Query v5 | Define explicit query key factories (`CREATOR_KEYS.all`, `CREATOR_KEYS.dashboard()`). Set sensible `staleTime` (e.g. 60s) to avoid over-fetching. |
| **Auth Session** | Zustand (`authStore`) | Keep stores small. Store only tokens, user identity, and tenant ID. Never use Zustand as a cache for server lists. |
| **URL State** | React Router | Store filters, search queries, pagination, and active tabs in query params (`?tab=earnings&page=2`) so views are shareable. |
| **Local Form UI** | `react-hook-form` + Zod | Validate form inputs with Zod schemas before firing API mutations. |

---

## 5. Resilient Error Handling

- **Root Boundary**: The entire `<App />` tree is wrapped with `<ErrorBoundary isRoot>` to prevent white-screen crashes on fatal exceptions.
- **Sectional Boundaries**: All major layout shells (`AppShell`, `PosLayout`, `FullscreenLayout`, `AuthLayout`) are wrapped in separate `<ErrorBoundary>` boundaries so that an unhandled crash in one tab or module does not interrupt the rest of the application.
- **Manual Retry Action**: Fallbacks include a `Try Again` action that resets the boundary state.

---

## 6. Naming Conventions

- **Components**: PascalCase (`CreatorStatCard.jsx`, `PosLayout.jsx`)
- **Custom Hooks**: camelCase starting with `use` (`useCreatorDashboard.js`, `useCreatorAuth.js`)
- **API Services**: camelCase ending with `Api` (`creatorsApi.js`, `billingApi.js`)
- **Utility Functions**: camelCase (`formatCurrency`, `cn`, `safeApiCall`)
- **Constants**: UPPER_SNAKE_CASE (`API_URL`, `BUSINESS_ROLES`, `CREATOR_KEYS`)
