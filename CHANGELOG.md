# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]
### Added
- **Rate limiting**: repo/profile chat (20/min anonymous per IP, 60/min signed in) and `/api/fix-mermaid` (20/min) return `429` with `Retry-After`; KV-backed and fails open.
- **Accessibility**: Escape closes modals and the mobile sidebar; dialogs are announced to screen readers; file tree, diagram zoom and blog image picker work with the keyboard; chat conversations are focusable labelled regions; form fields have associated labels. The full `jsx-a11y` recommended rules now run in CI.
- **Profile chat tests**: validation, access rules, run persistence and anonymous-cookie behavior.

### Changed
- **RepoIQ branding**: user-facing text, metadata, OG cards, prompts, emails and badges now say RepoIQ; the About page notes that RepoIQ is built on RepoMind by Sameer Verma. Testimonials, third-party video titles and blog articles keep their original wording.

### Security
- **Chat API limits**: `/api/chat/repo` and `/api/chat/profile` cap query length (32k chars), history (last 10 messages, 16k chars each) and file paths (100k), reject malformed JSON with `400`, oversized input with `413`, and require `repoDetails.owner/repo`.
- **Mermaid fixer limits**: `/api/fix-mermaid` caps diagram size (20k chars) and auxiliary fields before calling the model.
- **No internal error leakage**: API routes return generic `500` messages instead of raw provider/database errors.
- **Blog uploads**: only PNG/JPEG/GIF/WebP/AVIF up to 10 MB, sanitized `blog/` paths, random suffixes to prevent overwrites; SVG is rejected.
- **Security badge**: SVG text is XML-escaped and invalid `owner/repo` values are rejected before storage lookups.

### Fixed
- **User avatar**: a failed avatar load no longer sticks after switching users, and stale responses can no longer overwrite the current avatar.
- **README previews**: relative image paths such as `../assets/img.png` now resolve correctly.
- **Trending page**: unknown `?tier=` values fall back to weekly instead of rendering an empty page.
- **Traffic estimate script**: the total-queries fallback is now actually printed when ChatRun data is unavailable.
- **Blog build resilience**: blog post static generation no longer fails the whole build when the database is unreachable.

### Developer Experience
- `prisma generate`, tests and builds' compile step work on a fresh clone without `DATABASE_URL`.
- Lint-baseline scripts work on Windows (no longer spawn `npx` directly).
- ESLint and TypeScript are clean: fixed 63 lint problems and 41 type errors, removed dead code and stale one-off scripts (`replace.py`, `replace_svg.js`).
- Added `npm run typecheck`, a Node engine requirement (`>=20.9.0`), and a CI workflow running lint, type-check and tests.
- `InstallPWA`, `TrustedByMarquee` and `UserAvatar` no longer set state synchronously inside effects.

## [v1.3.6] - 2026-02-23
### Added
- **Hierarchical Pruning**: Multi-stage file selection engine for repositories with 1,000+ files using Gemini 3 Flash.
- **Explicit Metadata Enrichment**: Integrated primary language and topic metadata from GitHub API for faster profile analysis.
- **User-Selectable Reasoning Models**: Introduced "Flash" and "Thinking" modes to allow users to choose between speed and deep reasoning.

### Improved
- **AI Pruning Efficiency**: Switched selection logic to use Gemini 3 Flash Preview with "Minimal/Low Thinking" mode for rapid classification and lower latency.
- **Profile Context Accuracy**: Language detection now relies on authoritative GitHub metadata rather than README inference for core project tags.
- **AI Core Cleanup**: Removed unused Gemini 2.5 Flash Lite integration in favor of a unified Gemini 3 Flash architecture.

## [v1.3.5] - 2026-01-26
### Added
- **Security Report UX**: New DevTools Security tab with scan depth controls and AI toggle.
- **File Scope Picker**: Tree-based file selection to scope security scans precisely.
- **Per-Finding Patch Copy**: Generate and copy suggested patches for individual findings.
- **Snippet Context**: Findings now include surrounding code context for faster review.

### Improved
- **AI Quality Parsing**: More resilient JSON parsing to prevent malformed AI responses from crashing analysis.

## [v1.3.4] - 2026-01-25
### Added
- **Chat Export**: Export chats to Markdown with Mermaid rendering.
- **Copy Response**: One-click copy for AI responses with enhanced clipboard support and icon updates.
- **Chat UX**: Reference text handling, selection support, and refined chat input/profile chat interfaces.
- **File Preview**: Refactored base64 decoding logic for readability.

## [v1.3.3] - 2025-12-8
### Added
 - **Markdown Support**: User input contained between three backticks is now treated as markdown.
 - **PWA Support**: Full Progressive Web App support is now available.
 - **GitHub Link**: GitHub repository link is now implemented on the webpage.

## [v1.3.2] - 2025-11-30
### Added
- **Blazing Fast Optimization**: Instant profile loads & faster file selection with Flash-Lite.
- **Native Web Search**: Real-time answers for competitors, news, and jobs using Gemini's `googleSearch`.
- **Smart URL Handling**: Intelligent LinkedIn summarization & identity verification.

## [v1.3.1]
### Improved
- **Flowchart Accuracy**: Increased accuracy in complex flowchart generation from 70% to 95+%.
- **Error Handling**: Mermaid syntax errors are now hidden from the UI.
- **Context Awareness**: Added context for better chat results.

## [v1.3]
### Added
- **Code Blocks**: Horizontal scrolling code blocks in chat UI.
- **Enhanced Flowcharts**: Integrated enhanced flowchart diagrams.
- **Hidden Files**: Added hidden files section to optimize the repo tree.
- **DevTools**: Implemented the devtools suite.
- **Real-time Response**: Added realtime Next.js server response.
- **Caching**: Introduced Vercel KV caching for GitHub API calls.
- **Mermaid Fix Pipeline**: Robust diagram fix pipeline using JSON-to-Mermaid conversion.

## [v1.2]
### Added
- **Dev Tools Suite**: Advanced Search (Regex/AST), Code Quality Analysis, and Automated Generators.
- **Zero-Cost Security**: Vulnerability scanning using pattern matching and Gemini AI.
- **Enhanced Data**: Precise language statistics via GraphQL and commit history.
- **Auto-Persistence**: Conversations are now automatically saved locally and restored instantly.

## [v1.1]
### Added
- **Smart Caching**: Instant load times for previously visited profiles and repositories.
- **Mobile Experience**: Optimized layout for mobile devices.
- **Repo Chat**: Deep dive into repositories with AI-powered chat and file analysis.
- **File Preview**: Instant syntax-highlighted previews for any file in the repository.
