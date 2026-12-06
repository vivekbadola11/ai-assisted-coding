# ShopLite

The practice project for the **AI-Assisted Coding** series (Claude Code + Cursor).

> ⚠️ **Training repo.** ShopLite contains deliberate bugs, gaps and security
> smells for the labs to find. All customer data is synthetic and every secret
> is fake. Don't copy this code into a real product.

## Quick start

You need **Node.js 22.18 or newer** (see `.nvmrc`) and Git.

```bash
npm install          # web dependencies + type definitions
npm run setup        # creates .env and the SQLite database with sample data
npm test             # API tests, then web tests
npm run dev          # API on http://localhost:4000, web on http://localhost:5173
```

The API has **no runtime dependencies**. It uses Node's built-in HTTP server,
SQLite (`node:sqlite`) and test runner (`node:test`), and Node runs the
TypeScript directly. There's nothing to install and no Docker.

## What's inside

| Path | What it is |
|---|---|
| `api/` | Node + TypeScript REST API on SQLite |
| `web/` | React + Redux Toolkit + Vite storefront |
| `docs/` | Architecture, business rules, API reference, design system |
| `tickets/` | Exported issue tracker tickets (SHOP-100 … SHOP-113) |
| `logs/app.log` | Three days of production-style API logs (~3,000 lines) |

Start with `docs/architecture.md`.

## Labs and checkpoints

The course labs (lab sheets, prompts and checks) live in a separate `labs/` folder
**next to** this folder, not inside it. Open only `shoplite/` in Claude Code or Cursor,
so the agent can't read the expected answers. Git tags mark where each lab starts. Each
`tN-start` includes the reference solutions of every topic before it:

| Tag | State |
|---|---|
| `t1-start` | Fresh project, with deliberate setup problems for Lab 1 |
| `t2-start` | After Topic 1: project context files (`AGENTS.md`, `CLAUDE.md`), `TAX_RATE` fixed |
| `t3-start` | After Topic 2: SHOP-113, SHOP-101, 104 and 105 fixed, SHOP-102 plan and API |
| `t4-start` | After Topic 3: the add-api-endpoint skill, web rule, team permissions, SHOP-111 |
| `t5-start` | After Topic 4: the shoplite-db MCP server, Superpowers enabled, SHOP-100 |
| `t6-start` | After Topic 5: SHOP-106 fixed |
| `t7-start` | After Topic 6: the protect-secrets hook, SHOP-107 |

`main` is the end of the course: every topic's reference solution, including Topic 7's.
Don't do the labs on `main`. Start each lab from its tag, on your own branch:

```bash
git fetch --tags --force
git switch -c lab2/<your-name> t2-start
```
