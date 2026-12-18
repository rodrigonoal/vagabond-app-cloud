# Architecture

The repository is an npm workspaces monorepo. `apps/web` contains the Vite browser application and `packages/server` contains the API and domain services. The root scripts coordinate type checking, API bundling and the web build. Runtime catalogs and assets are imported by the application; editable sprite studies and experiments remain development material where tracked.

The deployed application uses Vercel functions and optional Supabase-backed services. Local character drafts and offline play are browser-local. Authentication, cloud revisions and public scene projection have separate boundaries; consult `docs/migration/architecture.md` and `docs/deep-cleanup.md` for current implementation detail.

Branch intent: `develop` is the complete working tree, `full-stack` is the preview candidate, and `master` is production. The application currently shares a common commit across these branches; branch-specific asset filtering and deployment behavior still require setup and verification.
