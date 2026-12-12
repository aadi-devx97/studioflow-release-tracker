# StudioFlow

**StudioFlow** is a release tracker built for an AI-native creative film and music studio. It provides an editorial dashboard for active and upcoming releases, a searchable/filterable release library, in-context deliverable and status management via a detail drawer, and light/dark themes.

## Project Structure

```text
release-tracker/
├── frontend/     # React + TypeScript + Vite + Tailwind CSS application
├── backend/      # Reserved for future Node.js / Express / MongoDB API
├── README.md
└── .gitignore
```

## Getting Started (Frontend)

```bash
cd frontend
npm install
npm run dev
```

To create a production build:

```bash
cd frontend
npm run build
```

## Architecture Notes

- **Persistence:** Currently backed by `localStorage` via `frontend/src/services/releaseService.ts` with curated demo seed data.
- **Future Backend Integration:** The `ReleaseService` async boundary is designed so `localStorage` can be swapped for Express/MongoDB API calls without rewriting UI components.
