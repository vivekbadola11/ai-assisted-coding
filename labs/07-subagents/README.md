# Lab 7 · Subagents

**Tools:** Claude Code (Cursor note below) · **Time:** about 25 minutes · **Starts at:** `t7-start`

```bash
git switch -c lab7/<your-name> t7-start   # cloned from GitHub? run `git fetch --tags --force` first
npm install && npm run setup && npm test
```

A subagent is a specialist the main session hands work to. It runs in **its own context**, with
**its own tools**, and sends back only a report. So the noise stays with the subagent, and you
can give each specialist only the access its job needs.

A subagent is a Markdown file in `.claude/agents/`:

| Part | What it does |
|---|---|
| `name` | How you ask for it: "use the log-analyst subagent" |
| `description` | When the main session should use it, like a skill's description |
| `tools` | The only tools it gets. Leave out Edit, Write and Bash, and it can't change anything |
| `model` | Optional. A smaller model, like `haiku`, for simple, high-volume work |
| The body | Its instructions: how to work, and what to report |

Two specialists ship with this lab, in `labs/07-subagents/agents/`:

| Subagent | Tools | Ticket |
|---|---|---|
| `log-analyst` | Read, Grep, Glob · model haiku | SHOP-109: checkout sometimes fails with a 500 |
| `sql-specialist` | Read, Grep, Glob, and the two shoplite-db MCP tools | SHOP-108: order history is slow |

---

## Part A · A log analyst: SHOP-109

`logs/app.log` has about 3,000 lines. Read in the main session, every line stays in its context.

### A1. Add the subagents

In the terminal, in `shoplite/`:

```bash
mkdir -p .claude/agents
cp ../labs/07-subagents/agents/*.md .claude/agents/
```

Read `.claude/agents/log-analyst.md`: three read-only tools, the haiku model, and a body that
says "search first, report findings, never paste the raw log".

### A2. Hand it the log

1. Start `claude`. Run `/context`. Under **Custom agents**, both subagents are listed, from the
   project. Note **Messages**.
2. Paste **prompt 7.1**. Watch it hand the work to **log-analyst**: its searches run in their
   own box, and only the report comes back.
3. `/context` again.
4. Commit `.claude/agents`.

Older Claude Code had an `/agents` screen. It has been removed: you create and edit subagents as
files, and `/context` shows which ones loaded.

**What good looks like:**
- 9 failures, all the same crash: `orders.ts:61`, reading `price` of `undefined`.
- The cause: the cart holds a product that was discontinued after it was added. Checkout only
  loads active products, so the lookup finds nothing.
- The affected carts, from the "checkout started" lines, including cart 3.
- Messages in `/context` stays small. The log stayed with the subagent.

**What we saw in rehearsal:**

| | Main session reads the log | log-analyst reads the log |
|---|---|---|
| Messages in `/context` | about 214k tokens | about 26k tokens |
| Cost | about $2.26 | about $0.52 |
| Cause found | orders.ts:61, discontinued product | orders.ts:61, discontinued product |

---

## Part B · A read-only SQL specialist: SHOP-108

### B1. Read it before you use it

1. `/clear`.
2. Open `.claude/agents/sql-specialist.md`. Its tools: Read, Grep, Glob, and the shoplite-db MCP
   tools from Topic 4. No Edit, no Write, no Bash. It can look, but it can't change anything,
   and the hook from Topic 6 still keeps it away from the database file.

### B2. Ask the specialist

1. Paste **prompt 7.2**.
2. When it asks to use the shoplite-db tools, say **Yes**.
3. Read its report.

**What good looks like:**
- An N+1 query in `GET /api/orders` (`api/src/routes/orders.ts`): one query for the orders, then
  one more for each order's items.
- The numbers from the real data: customer 12 has **45 orders**, so one request runs **46
  queries**. Every other customer has 5 or fewer.
- A suggested fix: load all the items in one query, and group them by order.

### B3. Fix it in the main session

1. Press Shift+Tab until the status bar shows **accept edits**. Paste **prompt 7.3**.
2. `npm run test:api` runs without asking.
3. `/diff` and read it. Commit it.

**What good looks like:**
- `orders.ts`: two queries per request, whatever the number of orders.
- The response is exactly the same as before.
- New tests in `api/test/orders.test.ts`. `npm run test:api` passes.

**What we saw in rehearsal:** the specialist ran a handful of SELECTs through the MCP server
and changed nothing. The main session made the fix: customer 12 went from 46 queries to 2, with 3
new tests, and 48 of 48 passed.

**In Cursor:** Cursor has subagents too. It reads `.cursor/agents/`, and `.claude/agents/` for
compatibility, so these two files load there as they are. Each one runs in its own context and
sends back a report, like here. Two differences. There's no `tools` field: a subagent gets every
tool the main agent has, MCP tools included. The closest is `readonly: true`, which blocks file
edits and shell commands that change things. And `model` takes `inherit` or a full model ID,
not `haiku`.

---

## Anti-patterns to avoid

- Reading big logs or long outputs in the main session: hand them to a subagent
- A specialist with every tool: give it only what its job needs
- A vague description: the main session won't know when to use it
- Trusting the report blindly: it's a summary. Check the key facts in the code
- A subagent for a two-line question: starting one has a cost. Use it for noisy or specialist work
