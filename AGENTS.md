# Repository Guidelines

## Project Structure & Module Organization
`app/` contains the Next.js App Router pages and API routes such as `app/api/predict/route.ts`. Reusable UI lives in `components/`, shared hooks in `hooks/`, and domain logic in `lib/` (`lib/agents`, `lib/db`, `lib/ai`, `lib/prediction`). Static assets are in `public/`, seeded team data is in `data/teams-list.ts`, and deployment helpers are in `scripts/`, `Dockerfile`, and `docker-compose.yml`.

## Build, Test, and Development Commands
Use `npm run dev` to start the local app on the default Next.js port. Run `npm run build` to produce a production build and catch integration issues, then `npm start` to serve it. Run `npm run lint` before opening a PR; this uses the repo’s ESLint config for Next.js and TypeScript. Run `npm test` for the Vitest suite, or `npm test -- --run tests/unit/api-head-to-head-route.test.ts` for a focused pass. For containerized deployment, use `docker compose up -d --build` or the repo’s deployment script described in `DEPLOYMENT.md`.

## Coding Style & Naming Conventions
This codebase uses TypeScript with `strict` mode and the `@/*` path alias from `tsconfig.json`. Follow the existing style: 2-space indentation, semicolons, and single quotes in `.ts` and `.tsx` files. Use `PascalCase` for React components (`SharePoster.tsx`), `camelCase` for hooks and utilities (`usePredict.ts`), and kebab-case only where framework conventions already require it. Keep UI components focused and move cross-cutting logic into `lib/` or `hooks/`.

## Testing Guidelines
Vitest is configured for unit and route coverage. Use `npm test` for the full suite and keep new tests in `tests/` with names like `*.test.ts` or `*.test.tsx`. Favor coverage for API routes, football data sync logic, agent pipeline behavior, and quota/database flows. Keep `npm run lint` and `npm run build` green alongside tests before opening a PR.

## Commit & Pull Request Guidelines
Recent history uses Conventional Commit prefixes such as `feat:` and `fix:`. Keep commit messages short, imperative, and scoped to one change, for example `feat: add poster sharing fallback`. PRs should include a concise summary, linked issue if applicable, screenshots or recordings for UI changes, and notes about environment or data model updates.

## Security & Configuration Tips
Copy `.env.example` to `.env.local` and provide `OPENAI_API_KEY`, `OPENAI_BASE_URL`, and `TAVILY_API_KEY`. Do not commit secrets or generated SQLite files from `data/app.db`. If you change database schema or runtime configuration, update `DEPLOYMENT.md` in the same PR.
