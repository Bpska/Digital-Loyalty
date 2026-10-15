# API Contracts & Client Standards

## 1. Authoritative API Prefix & Base URL
- **Base URL**: `http://localhost:4000/api/v1` (configured via `VITE_API_URL` for web and `EXPO_PUBLIC_API_URL` / `API_BASE_URL` for mobile).
- **Backend Technology**: NestJS 10 + Fastify adapter + Prisma ORM.

## 2. Response Standard Envelope
All endpoints consistently return:
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```
Error envelope:
```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Detailed validation message",
  "code": "VALIDATION_ERROR"
}
```

## 3. Client Adapters & Token Refresh Engine
- **Web**: `frontend/src/lib/api.js` automatically queues concurrent 401s, calls `POST /api/v1/auth/refresh`, and replays requests transparently.
- **Mobile**: `mobile/customer_app/lib/core/api/` leverages Dio with auth interceptor and Drift SQLite offline cache.
