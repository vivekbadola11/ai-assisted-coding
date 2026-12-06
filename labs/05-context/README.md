# Lab 5 · Token optimisation and context management

**Tools:** Claude Code (Cursor notes below) · **Time:** about 25 minutes · **Starts at:** `t5-start`

```bash
git switch -c lab5/<your-name> t5-start   # cloned from GitHub? run `git fetch --tags --force` first
npm install && npm run setup && npm test
```

Everything the agent reads stays in its context: files, command output, tool results and the
whole conversation. More context costs more and takes longer, and the important part gets
lost in the rest. This lab measures that, then keeps a working session lean.

| Command | What it does |
|---|---|
| `/context` | Shows what fills the context window, by category |
| `/compact <focus>` | Replaces the conversation with a summary; the focus says what to keep |
| `/clear` | Starts an empty conversation. Use it when you switch task |
| `/usage` | Shows what you've used of your plan |

---

## Part A · Point, don't paste: SHOP-106

SHOP-106: typing in the search box re-renders the whole cart panel on every key. Ask the same
question twice, and measure each one.

### A1. Read everything

1. Start `claude` in `shoplite/`. Run `/context` and note **Messages**.
2. Paste **prompt 5.1**. It reads every file in `web/src`.
3. `/context` again. Note **Messages** now.

### A2. Point at the file

1. `/clear`.
2. Paste **prompt 5.2**. It reads one file.
3. `/context` again.

**What good looks like:**
- Both answers find the same cause: `selectCartView` in `cartSlice.ts` builds a new object on
  every call, and `searchQuery` lives in the cart slice.
- Prompt 5.2 uses a fraction of the context and time.

**What we saw in rehearsal:**

| | Prompt 5.1: read everything | Prompt 5.2: one file |
|---|---|---|
| Messages in `/context` | about 41k tokens | about 15k tokens |
| Time | about 60 seconds | about 8 seconds |
| Cost | about $0.60 | about $0.18 |

Your numbers will differ. The gap is the point.

---

## Part B · Fix it, then keep the session lean

Stay in the same session as A2: it already knows the cause.

### B1. Fix SHOP-106

1. Paste **prompt 5.3**. When it asks to run `npm run test:web`, say **Yes**.
2. `/context`: Messages has grown. Edits and test output are in the conversation now.

### B2. Compact, then clear

1. Compact with a focus:
   `/compact Keep only the SHOP-106 fix: which files changed, why, and the test result.`
2. `/context`: Messages is smaller, and the agent still knows what it changed.
3. `/diff` and read it. Commit it.
4. `/clear`, then `/context`: back to an empty conversation, ready for the next task.

**What good looks like:**
- `selectCartView` is memoized with `createSelector` and no longer reads `searchQuery`.
- The search highlight still works, usually from a small line component with its own selector.
- New tests in `cartSlice.test.ts`; `npm run test:web` passes.
- After `/compact`, Messages is smaller. After `/clear`, it's back near the start.

**What we saw in rehearsal:** Messages went from about 44k to about 34k after `/compact`.
`/compact` keeps the files you were working on, so it doesn't drop to zero. `/clear` does.

**See it in the app (optional):** `npm run dev`, open http://localhost:5173, add a product, and
type in the search box. The "renders: N" counter in the cart header should stay still.

**In Cursor:** the context indicator in the chat shows how full the window is. `/summarize` compresses the conversation, and Cursor also does it on its own when the
window is nearly full. Start a new chat when you switch task. Reference files with `@`.

---

## Anti-patterns to avoid

- Pasting whole files, folders or logs "for context": point at the file, or filter first (`grep`)
- One endless session for every task: `/clear` when you switch
- Waiting for auto-compact: `/compact` with a focus while you still know what matters
- Plugins and MCP servers "in case": each one loads into every session
- Noisy commands: quieter test reporters, `| tail`, or a compressor like RTK
