# Development

Use Node.js 24 and npm. Start from `develop`; commit focused changes with Conventional Commit messages such as `fix(combat): correct spell targeting` or `feat(gm): add encounter tools`.

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run test:e2e
```

For focused changes, run the affected Vitest file or Playwright spec as described in [AGENTS.md](AGENTS.md). Do not commit credentials, local databases, screenshots or generated test reports. Copy `.env.example` to `.env` only when configuring optional services; keep real values local.

Promote integrated candidates through `full-stack` and production changes through `master`. See [docs/RELEASING.md](docs/RELEASING.md).
