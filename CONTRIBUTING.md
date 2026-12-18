# Development

Use Node.js 24 and npm. Start from `develop`; commit focused changes with Conventional Commit messages such as `fix(combat): correct spell targeting` or `feat(gm): add encounter tools`.

```sh
npm ci
npm run hooks:install
npm run dev
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

For focused changes, run the affected Vitest file or Playwright spec as described in [AGENTS.md](AGENTS.md). Do not commit credentials, local databases, screenshots or generated test reports. Copy `.env.example` to `.env` only when configuring optional services; keep real values local.

The hook installer configures this clone to reject non-Conventional Commit subjects. Promote integrated candidates through `qa` and production changes through `master`. See [docs/RELEASING.md](docs/RELEASING.md).
