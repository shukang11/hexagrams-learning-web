---
name: project-docs-setup
description: 为易经学习网站生成或更新“产品文档 + 路线图 + 技术与部署规划提示词”。当用户要求统一产品约束、技术栈边界、部署与成本策略，或需要可直接交给 Codex 的开工提示词时使用。
---

# Project Docs Setup

## Quick Goal
Create actionable docs for a beginner-focused I Ching product:
- product document
- phased roadmap
- technical and deployment plan
- Codex kickoff prompt

Keep the output concise, low in Markdown noise, and executable.

## Non-Negotiable Constraints
- Keep no self-hosted server.
- Keep static-first architecture with Astro.
- Keep Cloudflare Pages as deployment target.
- Keep bun as the default package manager and script runner.
- Keep lightweight monorepo structure with bun workspaces.
- Keep source data in local JSON and Markdown shipped with repo.
- Keep user-sensitive data local by default.
- Keep Cloudflare Web Analytics as baseline analytics.
- Keep Cloudflare Pages Functions or Workers optional and disabled in MVP.
- Keep auth, subscription, strong social, and realtime features out of MVP scope.

## Required Output Files
Create or update these files under `docs/product/`:
1. `docs/product/product-doc.md`
2. `docs/product/roadmap.md`
3. `docs/product/tech-deploy-plan.md`
4. `docs/product/codex-kickoff-prompt.txt`

Create `docs/product/` if it does not exist.

## Content Requirements

### `docs/product/product-doc.md`
Include:
- Product positioning: beginner-friendly I Ching casting and learning tool, not direct interpretation service.
- Core user loop: `/start -> /result -> copy context -> ask external LLM`.
- MVP routes: `/`, `/start`, `/result`, `/gua`, `/gua/[slug]`, optional `/learn`.
- Engineering organization:
  - `apps/web` for Astro site.
  - `packages/core` for hexagram calculation and template composition.
  - `packages/data` for local dataset and validation.
  - MVP still deploys only `apps/web`.
- Local record strategy:
  - MVP: `localStorage` for recent records.
  - V1: IndexedDB migration.
  - V1.1: JSON import/export for backup and migration.
  - Default to not storing question raw text, or make it explicit opt-in.
- Sharing policy:
  - Share links contain hexagram structure only.
  - Never include personal sensitive text in URL params or hash.

### `docs/product/roadmap.md`
Use phased planning with acceptance checkpoints:
1. Phase 0: bun workspace bootstrap and static foundation with 64 hexagram data readiness.
2. Phase 1: casting flow and result rendering closure.
3. Phase 2: local history, replay, and safe sharing.
4. Phase 3: SEO growth, content expansion, and PWA readiness.
5. Phase 4: optional serverless extensions (anonymous aggregation or read-only API).

State explicitly:
- Defer Ziwei Doushu as an isolated optional module (`/ziwei`), not MVP.
- Treat advanced derived views (互卦/错卦/综卦/纳甲) as progressive enhancement and default-hidden toggles.
- Keep boundary discipline: no account system, no social feed, no realtime interaction system.

### `docs/product/tech-deploy-plan.md`
Include:
- Stack lock: bun + Astro static build, SVG hexagram rendering, lightweight animation only.
- Repo shape: bun workspaces with lightweight monorepo.
- Data model source: local JSON and Markdown files.
- Deployment flow: GitHub-connected Cloudflare Pages static build.
- SEO baseline: `sitemap.xml`, `robots.txt`, stable route generation.
- Cost guardrails:
  - Stay static-first by default.
  - Enable Functions or Workers only for explicit high-value features.
  - Configure routes so static traffic does not hit functions by default.
- Metrics baseline:
  - Cloudflare Web Analytics for traffic.
  - Product KPI priority: result-copy action rate and indexed-page growth.

### `docs/product/codex-kickoff-prompt.txt`
Write a ready-to-paste prompt with:
- concise project objective
- hard constraints
- required deliverables
- explicit scope boundaries
- enough implementation freedom on folder/module detail

Must mention bun and lightweight monorepo as default engineering choice.
Keep style direct and operational with minimal Markdown.

## Execution Workflow
1. Read existing `docs/` files and reuse structure where possible.
2. Merge with existing project decisions instead of duplicating sections.
3. Generate or update the four required files.
4. Keep wording concise and free of decorative formatting.
5. End with a short change summary and deferred-scope list.

## Optional Appendix Trigger
Add a short appendix only when explicitly requested:
- phased traffic estimate ranges and assumptions
- fixed versus variable cost estimate
- criteria for upgrading from static-only to Functions or Workers
