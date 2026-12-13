# StudioFlow Backend

Express + MongoDB API for StudioFlow. It stores releases, deliverables and
distribution metadata, and replaces the browser LocalStorage persistence used by
the frontend.

## Setup

1. Install dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Create `backend/.env` from the example and fill in your MongoDB Atlas
   connection string:

   ```bash
   cp .env.example .env
   ```

   Required variables:

   | Variable       | Purpose                                                    |
   | -------------- | ---------------------------------------------------------- |
   | `MONGODB_URI`  | MongoDB Atlas connection string (include a database name). |
   | `PORT`         | API port. Default `5000`.                                  |
   | `FRONTEND_URL` | Origin allowed by CORS. Default `http://localhost:5173`.   |
   | `NODE_ENV`     | `development`, `production` or `test`.                     |

   In Atlas, add your current IP address to the project's IP access list and
   create a database user. Never commit `backend/.env`.

3. Start the API:

   ```bash
   npm run dev     # node --watch
   # or
   npm start
   ```

The demo catalog is inserted only when the `releases` collection is empty, so a
server restart does not duplicate records. In development, use
`POST /api/releases/reset-demo` to restore the seven sample releases. The API
returns `403 FORBIDDEN` for that route when `NODE_ENV=production`.

The API starts before MongoDB is reachable. If the first connection fails, it
retries with a growing delay (2 s, 4 s, 8 s, up to 30 s) until it connects, so
no manual restart is needed. `/health` stays available and database routes
return `503 DATABASE_UNAVAILABLE` while the database is disconnected.

## API

Base path: `/api`

| Method | Path                  | Description                              |
| ------ | --------------------- | ---------------------------------------- |
| GET    | `/health`             | Service and database status.             |
| GET    | `/releases`           | List all releases.                       |
| GET    | `/releases/:id`       | Get one release.                         |
| POST   | `/releases`           | Create a release.                         |
| PATCH  | `/releases/:id`       | Partially update a release.              |
| DELETE | `/releases/:id`       | Delete a release.                        |
| POST   | `/releases/reset-demo`| Replace all data with the demo catalog (development only). |

Success responses use `{ "data": ... }`. Errors use
`{ "error": { "code": "...", "message": "...", "details": [...] } }`.

Status codes: `200` read/update, `201` create, `204` delete, `400` invalid id or
body, `403` demo reset in production, `404` missing release or route, `409`
duplicate catalog code, `503` database unavailable, `500` unexpected error.

## Structure

```text
backend/
  src/
    config/db.js                 MongoDB connection helpers
    models/Release.js            Mongoose schema and validation
    controllers/releaseController.js
    routes/releaseRoutes.js
    middleware/errorMiddleware.js
    utils/seedReleases.js        Demo catalog
    utils/validateRelease.js     Request validation
    server.js                    Express app and startup
  .env.example
  package.json
```
