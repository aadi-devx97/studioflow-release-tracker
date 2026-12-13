# StudioFlow

**StudioFlow** is a release tracker built for an AI-native creative film and music studio. It provides an editorial dashboard for active and upcoming releases, a searchable/filterable release library, in-context deliverable and status management via a detail drawer, and light/dark themes.

## Project Structure

```text
release-tracker/
├── frontend/     # React + TypeScript + Vite + Tailwind CSS application
├── backend/      # Node.js + Express + MongoDB Atlas REST API
├── README.md
└── .gitignore
```

## Getting Started

Start the backend first. See `backend/README.md` for the full setup.

```bash
cd backend
npm install
cp .env.example .env   # add your MongoDB Atlas connection string
npm run dev
```

Then start the frontend in a second terminal:

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_BASE_URL, defaults to http://localhost:5000/api
npm run dev
```

To create a production build:

```bash
cd frontend
npm run build
```

## Architecture Notes

- **Frontend:** React + TypeScript + Vite + Tailwind CSS. `frontend/src/services/releaseService.ts` calls the REST API through `frontend/src/config/api.ts` (`VITE_API_BASE_URL`). Loading, retry and action errors are surfaced in the existing UI.
- **Backend:** Express + Mongoose in `backend/`. The `Release` model validates every field and nested deliverable. The API uses one response envelope: `{ data }` on success and `{ error: { code, message, details } }` on failure.
- **Demo data:** The backend seeds the seven StudioFlow demo releases only when the database is empty. `POST /api/releases/reset-demo` restores them in development; in production that route returns `403`.
- **Local UI state:** The theme preference stays in browser LocalStorage; release data lives in MongoDB.
