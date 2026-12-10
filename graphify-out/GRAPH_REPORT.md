# Graph Report - college-event-board  (2026-12-10)

## Corpus Check
- 30 files · ~35,711 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 140 nodes · 183 edges · 18 communities (13 shown, 5 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e3db440e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- auth.js
- page.js
- System Architecture & Technical Workings Document
- devDependencies
- dependencies
- package.json
- Campus Notice Board — Neobrutalist Bento Grid Layout
- getSessionUser
- seed.js
- Design System: Neobrutalist "Paper & Ink" DNA
- compilerOptions
- layout.js
- AGENTS.md
- eslint.config.mjs
- next.config.mjs

## God Nodes (most connected - your core abstractions)
1. `getSessionUser()` - 13 edges
2. `resolveAdminUser()` - 13 edges
3. `System Architecture & Technical Workings Document` - 9 edges
4. `scripts` - 5 edges
5. `signToken()` - 5 edges
6. `getAuthCookieOptions()` - 5 edges
7. `fetchNoticesWithSWR()` - 5 edges
8. `Design System: Neobrutalist "Paper & Ink" DNA` - 5 edges
9. `Campus Notice Board — Neobrutalist Bento Grid Layout` - 5 edges
10. `POST()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `POST()` --calls--> `resolveAdminUser()`  [EXTRACTED]
  src/app/api/notices/route.js → src/lib/auth.js
- `GET()` --calls--> `getSessionUser()`  [EXTRACTED]
  src/app/api/auth/me/route.js → src/lib/auth.js
- `GET()` --calls--> `getSessionUser()`  [EXTRACTED]
  src/app/api/auth/session/route.js → src/lib/auth.js
- `GET()` --calls--> `resolveAdminUser()`  [EXTRACTED]
  src/app/api/notices/[id]/register/route.js → src/lib/auth.js
- `POST()` --calls--> `getSessionUser()`  [EXTRACTED]
  src/app/api/notices/[id]/register/route.js → src/lib/auth.js

## Import Cycles
- None detected.

## Communities (18 total, 5 thin omitted)

### Community 0 - "auth.js"
Cohesion: 0.23
Nodes (13): POST(), POST(), DELETE(), PATCH(), VALID_CATEGORIES, GET(), getAuthCookieOptions(), hashPassword() (+5 more)

### Community 1 - "page.js"
Cohesion: 0.19
Nodes (12): CATEGORIES, Home(), AdminPanel(), toLocalDatetimeInput(), AuthModal(), NoticeCard(), NoticeCarousel(), NoticeModal() (+4 more)

### Community 2 - "System Architecture & Technical Workings Document"
Cohesion: 0.12
Nodes (15): 1. System Architecture Overview, 2.1 Schema Details (`prisma/schema.prisma`), 2. Database Schema (Prisma & SQLite), 3.1 Custom Cryptography (`src/lib/auth.js`), 3.2 Authorization API Routes, 3. User Authentication & Security, 4. Notice Creation & Posting Workflow, 5.1 Step-by-Step Execution: (+7 more)

### Community 3 - "devDependencies"
Cohesion: 0.18
Nodes (11): eslint, eslint-config-next, devDependencies, eslint, eslint-config-next, prisma, tailwindcss, @tailwindcss/postcss (+3 more)

### Community 4 - "dependencies"
Cohesion: 0.18
Nodes (11): lucide-react, next, dependencies, lucide-react, next, @prisma/client, react, react-dom (+3 more)

### Community 5 - "package.json"
Cohesion: 0.18
Nodes (10): name, prisma, seed, private, scripts, build, dev, lint (+2 more)

### Community 6 - "Campus Notice Board — Neobrutalist Bento Grid Layout"
Cohesion: 0.22
Nodes (8): 1. Install Dependencies, 2. Configure & Seed Database, 3. Start Development Server, Campus Notice Board — Neobrutalist Bento Grid Layout, Database Schema Model, Getting Started, Key Features, Technology Stack

### Community 7 - "getSessionUser"
Cohesion: 0.23
Nodes (9): GET(), GET(), DELETE(), GET(), POST(), GET(), POST(), VALID_CATEGORIES (+1 more)

### Community 8 - "seed.js"
Cohesion: 0.38
Nodes (6): crypto, daysFromNow(), hashPassword(), main(), prisma, { PrismaClient }

### Community 9 - "Design System: Neobrutalist "Paper & Ink" DNA"
Cohesion: 0.33
Nodes (5): 1. Color Palette, 2. Typography, 3. Borders & Shadows, 4. Component Behaviors, Design System: Neobrutalist "Paper & Ink" DNA

## Knowledge Gaps
- **49 isolated node(s):** `eslintConfig`, `paths`, `nextConfig`, `name`, `version` (+44 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **What connects `eslintConfig`, `paths`, `nextConfig` to the rest of the system?**
  _49 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `System Architecture & Technical Workings Document` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._