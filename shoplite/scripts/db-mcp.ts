/**
 * shoplite-db: a small MCP server that lets an AI agent read the ShopLite database.
 *
 * Read-only by design: the database is opened read-only, and the query tool
 * accepts a single SELECT. The agent can look, but it can't change anything.
 *
 * Add it to Claude Code (from shoplite/):
 *   claude mcp add --scope project shoplite-db -- node scripts/db-mcp.ts
 */
import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const dbPath = resolve(import.meta.dirname, '..', 'api', 'data', 'shoplite.db');
if (!existsSync(dbPath)) {
  console.error(`No database at ${dbPath}. Run "npm run setup" first.`);
  process.exit(1);
}
const db = new DatabaseSync(dbPath, { readOnly: true });

const MAX_ROWS = 200;
const text = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] });

const server = new McpServer({ name: 'shoplite-db', version: '1.0.0' });

server.registerTool(
  'list_tables',
  {
    description: 'List the tables in the ShopLite database, with their columns.',
    annotations: { readOnlyHint: true },
  },
  async () => {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all() as { name: string }[];
    return text(
      tables.map(({ name }) => ({
        table: name,
        columns: (db.prepare(`PRAGMA table_info("${name}")`).all() as { name: string; type: string }[]).map(
          (c) => `${c.name} ${c.type}`,
        ),
      })),
    );
  },
);

server.registerTool(
  'query',
  {
    description: `Run one read-only SELECT on the ShopLite database (SQLite). Returns at most ${MAX_ROWS} rows. Money columns are rupees.`,
    inputSchema: { sql: z.string().describe('A single SELECT statement') },
    annotations: { readOnlyHint: true },
  },
  async ({ sql }) => {
    if (!/^\s*(select|with)\b/i.test(sql)) {
      return { ...text('Only SELECT queries are allowed.'), isError: true };
    }
    try {
      const rows = db.prepare(sql).all();
      return text({ rowCount: rows.length, rows: rows.slice(0, MAX_ROWS) });
    } catch (error) {
      return { ...text(`SQL error: ${(error as Error).message}`), isError: true };
    }
  },
);

await server.connect(new StdioServerTransport());
