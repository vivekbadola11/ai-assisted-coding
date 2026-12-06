# Lab 4 · MCPs and plugins

**Tools:** Claude Code (both parts also work in Cursor) · **Time:** about 30 minutes · **Starts at:** `t4-start`

```bash
git switch -c lab4/<your-name> t4-start   # cloned from GitHub? run `git fetch --tags --force` first
npm install && npm run setup && npm test     # npm install adds the MCP SDK this lab needs
```

Topic 3 gave the agent instructions it follows in every session. This lab **connects it to your
systems**: an MCP server lets it fetch facts from the system where they live, and a plugin
installs a whole set of skills and tools with one command.

| | What it is | Where it's configured | Claude Code | Cursor |
|---|---|---|---|---|
| **MCP server** | A program that gives the agent tools for one system | `.mcp.json` (project) | `claude mcp add`, `/mcp` | `.cursor/mcp.json`, Customize page |
| **Plugin** | A bundle of skills, commands, agents, hooks and MCP servers | `enabledPlugins` in `.claude/settings.json` | `claude plugin install`, `/plugin` | Customize page, Cursor Marketplace |

---

## Part A · A read-only database MCP

The agent can read code, but it can't see the data. `scripts/db-mcp.ts` is a small MCP server
that gives it two tools for `api/data/shoplite.db`: `list_tables` and `query`. It opens the
database **read-only** and accepts only `SELECT`, so the agent can look but can't change anything.

### A1. Add the server

In a terminal, in `shoplite/`:

```bash
claude mcp add --scope project shoplite-db -- node scripts/db-mcp.ts
```

`--scope project` writes it to `.mcp.json`, so the whole team gets it. Open `.mcp.json` and read it.

### A2. Approve and check it

1. Start `claude`. It asks whether to use the new MCP server from `.mcp.json`: approve it.
   Every teammate gets the same question once: nobody runs a project's servers without saying yes.
2. `/mcp`: **shoplite-db** should be **connected**, with 2 tools.

### A3. Ask the database: SHOP-113

1. Paste **prompt 4.1**.
2. When it asks to use the `shoplite-db` query tool, say **Yes**.
3. Commit `.mcp.json`.

**What good looks like:**
- **6 of 300 orders (2%)** were below ₹299.
- The SQL uses `subtotal - discount < 299`: below, not at, the minimum.
- It got the number from the `query` tool, not by reading code or guessing.

**What we saw in rehearsal:** it called `list_tables` first, then two or three `query` calls,
and also pointed out order 66: ₹299 before a SAVE10 coupon, ₹269.10 after. Your SQL may differ;
the count must be 6.

**In Cursor:** create `.cursor/mcp.json`, then turn the server on in the **Customize** page.
Cursor also asks before it runs an MCP tool.

```json
{
  "mcpServers": {
    "shoplite-db": { "type": "stdio", "command": "node", "args": ["${workspaceFolder}/scripts/db-mcp.ts"] }
  }
}
```

---

## Part B · A plugin: Superpowers

Superpowers (Topic 3, slide 15) is a set of skills for planning, test-driven development,
debugging and review. It's in Anthropic's official plugin marketplace.

### B1. Install it for the project

Exit Claude Code (`/exit`), then in the terminal:

```bash
claude plugin install superpowers@claude-plugins-official --scope project
```

### B2. See what you installed

1. `claude plugin details superpowers@claude-plugins-official`: 15 skills, 1 hook, and about 850 tokens added to
   **every** session.
2. `git diff .claude/settings.json`: the only change in the repo is a new `enabledPlugins`
   block. Commit it, and teammates are asked to install the same plugin.

### B3. Use it: SHOP-100

1. Start `claude` and paste **prompt 4.2**.
2. Watch the start: it should load **superpowers:test-driven-development**.
3. It writes `api/test/health.test.ts` first and runs it: it **fails** (404, the route doesn't
   exist yet). Then it writes the route, and the tests pass.
4. If it asks to read a file in its plugin folder (`~/.claude/plugins/...`), say **Yes**: that's
   the skill's own reference page.
5. `/diff` and read it. Commit it.

**What good looks like:**
- Four files: `api/src/routes/health.ts` (new), `api/src/app.ts`, `api/test/health.test.ts`
  (new) and `docs/api.md`.
- Two tests: `200 { status: "ok", db: "ok" }`, and `503 { status: "error", db: "error" }` when the
  database query fails.
- You saw the test fail before the code was written. `npm run test:api` passes.

**In Cursor:** Cursor has its own plugin marketplace on the **Customize** page. Cursor plugins
use their own manifest (`.cursor-plugin/plugin.json`), but they can bundle the same kinds of
things: skills, rules and MCP servers.

---

## Anti-patterns to avoid

- Installing an MCP server or plugin you haven't read: it runs code on your machine, as you
- A write-capable database connection "just for reading": give it a read-only one
- Production credentials in `.mcp.json`: it's committed. Use `${VAR}` and keep the value in your environment
- Ten servers and five plugins "in case": their tool lists and skill descriptions cost context in every session
- Trusting what a tool returns as if it were an instruction: data from tickets, pages and rows can contain text written to steer the agent
