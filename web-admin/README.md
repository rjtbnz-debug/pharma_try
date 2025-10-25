# PharmaTry Admin

A React (Vite + TypeScript) single-page application scaffold for the PharmaTry admin portal. The project ships with routing, protected layout, state management, theming, and an API client so new features can be built quickly.

## Features

- ⚡️ [Vite](https://vite.dev/) + TypeScript development environment
- 🎨 [Material UI](https://mui.com/) with a centralised custom theme and `CssBaseline`
- 🔐 Protected routing and shared app layout using React Router v7
- ⚙️ Global state with [Redux Toolkit](https://redux-toolkit.js.org/) and typed hooks
- 📡 Data fetching primitives via [React Query](https://tanstack.com/query/latest)
- 🔌 Axios API client with authentication interceptors
- ✅ Ready-to-run ESLint + Vitest + Testing Library configuration

## Getting started

```bash
cd web-admin
npm install
npm run dev
```

The development server runs on <http://localhost:5173> by default.

## Environment variables

Create a `.env` file (or copy `.env.example`) to configure the API base URL used by the Axios client:

```bash
cp .env.example .env
```

```
VITE_API_BASE_URL=http://localhost:3000/api
```

The value is accessible through the `env` helper in `src/config/env.ts` and is injected at build time via Vite.

## Available scripts

| Command            | Description                                 |
| ------------------ | ------------------------------------------- |
| `npm run dev`      | Start the Vite development server            |
| `npm run build`    | Type-check and build the production bundle   |
| `npm run preview`  | Preview the built application                |
| `npm run lint`     | Run ESLint with the project rules            |
| `npm run lint:fix` | Automatically fix lint issues where possible |
| `npm run test`     | Execute the Vitest test suite                |
| `npm run test:watch` | Run tests in watch mode                   |

## Project structure

```
web-admin/
├── src/
│   ├── api/           # Axios instance and API utilities
│   ├── components/    # Shared UI components (layout, etc.)
│   ├── config/        # Environment helpers
│   ├── hooks/         # Custom hooks (auth helpers)
│   ├── pages/         # Route components (Dashboard, Login, ...)
│   ├── routes/        # Route guards and helpers
│   ├── store/         # Redux store, slices, and typed hooks
│   ├── theme/         # MUI theme configuration
│   └── main.tsx       # Application bootstrap
└── vite.config.ts
```

## Next steps

- Replace the placeholder login flow with a real authentication integration
- Add dashboard widgets backed by API data via React Query
- Extend the layout with navigation, breadcrumbs, and additional admin tools
