# Repository Guidelines

## Project Structure & Module Organization
- `app/` contains the Next.js App Router, including `api/` handlers and domain flows such as `gift-card/` and `checkout/`.
- `components/` groups reusable UI; primitives live in `components/ui/`, while feature widgets sit under folders like `components/checkout/`.
- `contexts/` exposes React providers (e.g., `gift-card-workflow-context.tsx`) for cross-route state.
- `lib/` centralizes Prisma access (`lib/db.ts`), service logic, and shared types; `prisma/` stores `schema.prisma` plus `seed.ts`.
- `public/` holds static assets, `docs/` captures domain explainers, and operational scripts live in `scripts/`.

## Build, Test, and Development Commands
- `pnpm dev` runs the Turbopack dev server at http://localhost:3000 with hot reload.
- `pnpm build` generates the Prisma client then emits the production bundle.
- `pnpm start` serves the compiled output; always run `pnpm build` first.
- `pnpm lint` applies ESLint with the `next/core-web-vitals` ruleset.
- `pnpm db:seed` executes `prisma/seed.ts`; ensure required environment variables exist.

## Coding Style & Naming Conventions
- Author code in TypeScript with the strict defaults from `tsconfig.json`.
- Export React components in PascalCase, keep file names lowercase with hyphen separators (`components/ui/error-boundary.tsx`).
- Lean on Tailwind utility classes in JSX and shared helpers from `lib/utils.ts`; avoid inline style objects.
- Use the `@/` alias for intra-project imports and run `pnpm lint` before committing.

## Testing Guidelines
- Automated tests are not yet scaffolded; document manual QA steps in every PR description.
- Place new test files beside their feature using the `*.test.ts` or `*.test.tsx` pattern so they integrate cleanly once the runner is added.
- Validate Prisma schema changes locally (`pnpm db:seed`) and include notable diff highlights or screenshots when data shape changes.

## Commit & Pull Request Guidelines
- Write imperative, concise summaries (<70 chars) as in `git log` (`Add charge.updated webhook handler`).
- Add multi-line bodies with hyphen bullets for rationale, migrations, or follow-up tasks.
- Squash WIP commits before opening a PR; rebase to keep history linear.
- PRs must outline intent, link any Linear/Jira tickets, attach UI captures when visuals shift, and note scripts invoked (e.g., `scripts/check-delivery-logs.ts`).

## Security & Configuration Tips
- Keep secrets in local `.env` files only; never commit credentials or API keys.
- Prefer the provided scripts (`scripts/check-delivery-logs.ts`, `scripts/inspect-prisma.ts`) over ad-hoc database queries, and scrub sensitive IDs from logs before sharing.
