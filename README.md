# RepoIQ

<p align="center"><strong>AI code reasoning for GitHub repositories.</strong></p>

<p align="center">
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-black" alt="Next.js" /></a>
  <a href="https://ai.google.dev/"><img src="https://img.shields.io/badge/Gemini-3.8_Flash-blue" alt="Gemini" /></a>
  <a href="https://github.com/pateldhriti/repoiq/actions/workflows/ci.yml"><img src="https://github.com/pateldhriti/repoiq/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
</p>

RepoIQ helps you understand public GitHub repositories and developer profiles. Paste a repo or a username, then ask questions about architecture, code, or security. It combines deep code reasoning, architecture diagrams, and security scanning in one fast, browser-based app.

![RepoIQ landing page](public/assets/landing_page.png)

## Contents

- [Features](#features)
- [How It Works](#how-it-works)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Usage Limits & Behavior](#usage-limits--behavior)
- [Contributing](#contributing)
- [Tech Stack](#tech-stack)
- [Changelog](#changelog)

## Features

### Ask questions about any public repo

- **Zero setup**: paste `owner/repo`, a GitHub URL (HTTPS or SSH), or a username and start right away.
- **Context-aware answers**: RepoIQ loads complete, relevant files instead of fragmented vector chunks.
- **Live progress**: chat streams what it is doing (selecting files, reading files, preparing the answer).
- **Fast search**: press `/` or `Ctrl/Cmd+K` to jump to the search bar; trending repositories and autocomplete are on the landing page.

![Repo profile](public/assets/repo_profile.png)

### Visualize architecture

Generate architecture maps and flow diagrams to get up to speed on an unfamiliar codebase.

![Architecture example](public/assets/architecture_example.png)

### Scan for security issues

- **Quick scan** for fast triage, **deep scan** for broader coverage
- **Live dependency checks** against the [OSV.dev](https://osv.dev) vulnerability database
- **Verification first**: only findings that pass verification appear in the report
- Suggested fixes inside the repo chat

![Security report](public/assets/security_report.png)

### Personal dashboard

Track recent scans, your repositories, and starred repositories after signing in with GitHub.

| Overview | Recent scans |
| --- | --- |
| ![Dashboard overview](public/assets/dashboard_overview.png) | ![Recent scans](public/assets/dashboard_recent_scans.png) |
| **My repositories** | **Starred repositories** |
| ![My repositories](public/assets/dashboard_my_repos.png) | ![Starred repositories](public/assets/dashboard_starred_repos.png) |

### Accessible by keyboard and screen reader

- Every pop-up closes with `Escape` and is announced as a dialog
- The file tree, full-screen diagrams and blog image picker work with `Enter` and `Space`
- Chat conversations can be focused and scrolled from the keyboard
- Form fields have proper labels

![Core capabilities](public/assets/repomind_capabilities.png)

## How It Works

RepoIQ uses **Agentic Context-Augmented Generation (CAG)**. Instead of relying only on embeddings, it picks and loads whole, coherent source files so the model sees the real structure and logic of the code.

![CAG vs RAG](public/assets/cag_vs_rag.gif)

<details>
<summary><strong>Query and context pipeline</strong></summary>

```mermaid
flowchart TD
    A[User enters repo or profile query] --> B[Context-Aware Engine]
    B --> C[Repository/Profile metadata fetch + file tree]
    B --> D[File selection via GEMINI_FILE_SELECTOR_MODEL]
    D --> E[25 files for Lite or 50 files for Thinking]
    E --> F[Fetch selected files with SHA-aware cache reuse]
    F --> G[Build context with repo folder structure + selected files]
    G --> H[Answer generation via Lite or Thinking model]
    H --> I[Streaming response with text-only live steps]
```

</details>

<details>
<summary><strong>Caching and retrieval</strong></summary>

```mermaid
flowchart TD
    A[Request selected files] --> B{SHA-keyed file cache hit?}
    B -->|Yes| C{Compressed entry?}
    C -->|Yes| D[Decompress]
    C -->|No| E[Return cached payload]
    D --> E
    B -->|No| F[Fetch only missing/new files from GitHub API]
    F --> G{Payload <= 2MB?}
    G -->|Yes| H[Gzip + store in KV]
    G -->|No| I[Skip cache write]
    H --> J[Return full context]
    I --> J
    J --> K[Cache query -> selected files - 24h]
    J --> L[Cache query answer - 24h]
```

</details>

<details>
<summary><strong>Security scan and verification</strong></summary>

```mermaid
flowchart TD
    A[Start scan] --> B{Quick or Deep}
    B --> C[Collect scoped files + dependencies]
    C --> D[Deterministic security engine]
    C --> E[OSV API live vulnerability check]
    D --> F{AI assist enabled?}
    E --> F
    F -->|Yes| G[AI validation pass]
    F -->|No| H[Verification gate]
    G --> H
    H --> I{Verified true?}
    I -->|Yes| J[Show finding in report]
    I -->|No| K[Hide as rejected/inconclusive]
```

</details>

## Getting Started

### Prerequisites

- Node.js **20.9 or newer** and npm
- A [GitHub token](https://github.com/settings/tokens) and a [Gemini API key](https://ai.google.dev/)
- A PostgreSQL database (for example [Neon](https://neon.tech/)) and a Vercel KV / Upstash Redis store
- A GitHub OAuth app, for sign-in

### Setup

```bash
git clone https://github.com/pateldhriti/repoiq.git
cd repoiq
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run prisma:migrate       # create the database tables
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> Tests, linting and the type check don't need a database or `.env` file, so you can run them right after `npm install`.

### Environment variables

All variables are listed in [`.env.example`](.env.example).

| Group | Variables | Used for |
| --- | --- | --- |
| App | `NEXT_PUBLIC_APP_URL` | Public URL of the app |
| GitHub | `GITHUB_TOKEN` | GitHub API access (higher rate limits) |
| Gemini | `GEMINI_API_KEY`, `GEMINI_FILE_SELECTOR_MODEL`, `GEMINI_LITE_MODEL`, `GEMINI_THINKING_MODEL` | AI models (see defaults below) |
| Cache & storage | `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`, `KV_URL`, `REDIS_URL`, `BLOB_READ_WRITE_TOKEN` | Caching, analytics, blog image uploads |
| Auth | `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `AUTH_SECRET`, `ADMIN_GITHUB_USERNAME` | GitHub sign-in and admin access |
| Database | `DATABASE_URL`, `DIRECT_URL` | PostgreSQL (pooled and direct connections) |
| Email | `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_WEBHOOK_SECRET`, `EMAIL_RETRY_JOB_SECRET` | Transactional email |
| Cron (optional) | `CRON_SECRET` | Authorizes scheduled jobs |

Model defaults:

- `GEMINI_FILE_SELECTOR_MODEL`: `gemini-3.5-flash-lite`
- `GEMINI_LITE_MODEL`: `gemini-3.5-flash-lite`
- `GEMINI_THINKING_MODEL`: `gemini-3.8-flash`

### Commands

```bash
npm run dev            # local dev server
npm run build          # production build
npm run lint           # lint checks (including accessibility rules)
npm run typecheck      # TypeScript type check (tsc --noEmit)
npm run test           # test suite
npm run test:security  # security-focused tests
```

## Project Structure

```text
src/
├── app/            # Next.js App Router pages, layouts and API routes (app/api/*)
├── components/     # React UI components (chat, dashboard, admin, ...)
├── lib/            # Core logic: GitHub client, Gemini, caching, security scanner, prompts
│   └── services/   # Domain services: query pipeline, scans, reports, blog, history
├── test-utils/     # Shared test helpers
└── types/          # Type declarations
prisma/             # Database schema and migrations
scripts/            # Maintenance scripts (catalog refresh, lint baseline, data tools)
public/             # Static assets, PWA files and the repository catalog
```

## Usage Limits & Behavior

<details>
<summary><strong>Sign-in tiers and budgets</strong></summary>

| | Anonymous | Signed in |
| --- | --- | --- |
| Lite mode | ✅ | ✅ |
| Thinking mode | ❌ | ✅ |
| Cross-repo profile context | ❌ | ✅ |
| Tool budget (per day, per scope: `repo`, `profile`) | 10 | 30 |
| File-cache write budget (per day) | 10 MB | 20 MB |
| File cache TTL | 30 minutes | 1 hour |

- Anonymous users can cache files up to **128 KB**, or up to **2 MB** for files used in two consecutive queries.
- When anonymous limits are reached, the UI suggests signing in. When signed-in limits are reached, chat shows a contact message for extended limits.

</details>

<details>
<summary><strong>Chat tools</strong></summary>

**Repo chat**

- `fetch_recent_commits` works in both Lite and Thinking modes and fetches up to the **latest 10 commits**.
- Answers can show `Commits checked: just now` / `cached N min ago` and `Tools used: ...`.

**Profile chat**

- Works for anonymous and signed-in users.
- Preloads the **latest 20 commits across repos**, cached for **15 minutes**; can fetch the **latest 10 commits** of a specific repo when asked.
- `fetch_repos_by_age` supports `oldest` (10 repos), `newest` (10 repos) and `journey` (up to 20 repos spread across the profile's history).
- Signed-in users can turn on cross-repo context from the chat input.

Both chats stream live status updates such as selecting files, reading repository context, preparing the answer, and tool activity.

</details>

<details>
<summary><strong>Caching rules</strong></summary>

- Public repo file cache is shared per repository.
- Private repo file cache is scoped to the user (not shared).
- Query → selected-files cache: **24 hours**
- Query answer cache: **24 hours**

</details>

<details>
<summary><strong>API request limits</strong></summary>

The chat and diagram-fix APIs enforce limits on the server and return `400` for malformed requests and `413` for oversized ones:

- Chat query: up to 32,000 characters
- Chat history: the last 10 messages, up to 16,000 characters each
- Mermaid diagram fix: up to 20,000 characters

Requests are also rate limited per minute, returning `429` with a `Retry-After` header when exceeded:

| Endpoint | Anonymous (per IP) | Signed in (per user) |
| --- | --- | --- |
| Repo and profile chat | 20 / min | 60 / min |
| Mermaid diagram fix | 20 / min | 20 / min |

Size limits are defined in [`src/lib/request-limits.ts`](src/lib/request-limits.ts) and rate limits in [`src/lib/rate-limit.ts`](src/lib/rate-limit.ts). If the KV store is unavailable, rate limiting is skipped rather than blocking requests.

</details>

## Contributing

Contributions of all sizes are welcome.

**High-impact areas**

- **Query pipeline and reasoning quality**: file selection, prompting, response quality
- **Security scanner and verification**: detection accuracy, fewer false positives
- **Dashboard and DevTools UX**: discoverability, workflows, performance
- **Docs, tests and reliability**: onboarding and contributor confidence

**Workflow**

1. Fork the repository
2. Create a branch: `git checkout -b feature/your-change`
3. Make focused changes with tests
4. Run `npm run lint`, `npm run typecheck` and `npm run test` (CI runs the same checks)
5. Open a pull request with context, screenshots and validation notes

**Pull request expectations**

- Keep the scope clear and reviewable
- Add or update tests when behavior changes
- Update docs for user-visible changes
- Include before/after screenshots for UI work
- Keep UI keyboard-accessible: `npm run lint` enforces the [`jsx-a11y`](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y) recommended rules, and CI fails on any warning

## Tech Stack

[Next.js](https://nextjs.org/) · [React](https://react.dev/) · [Gemini](https://ai.google.dev/) · [Prisma](https://www.prisma.io/) · [PostgreSQL](https://www.postgresql.org/) · [Vercel KV](https://vercel.com/docs/storage/vercel-kv) · [OSV](https://osv.dev/) · [Vitest](https://vitest.dev/)

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for the full history. Recent highlights:

- **Rate limiting**: per-minute limits on the chat and diagram-fix APIs, with `429` and `Retry-After` when exceeded
- **Accessibility**: keyboard support, dialog semantics and labeled form fields, enforced by lint in CI
- **RepoIQ branding**: app text, page metadata, share cards, emails and badges now use the RepoIQ name
- **More tests**: profile chat validation, access rules and run tracking
- **Security hardening**: server-side API input limits, safer error messages, validated blog uploads, escaped badge SVGs
- **Reliability**: clean lint and type checks, CI on every push and pull request, and setup that works on a fresh clone (including Windows)
- **Better input handling**: SSH clone URLs, `.git` suffixes and stricter `github.com` checks in search
- **Faster search**: `/` and `Ctrl/Cmd+K` shortcuts with improved accessibility labels

