#!/usr/bin/env node
// PreToolUse hook: blocks any tool call that touches .env or the database files.
// Claude Code sends the tool call as JSON on stdin. Exit code 2 blocks the call,
// and what we print to stderr is shown to the agent as the reason.
import { readFileSync } from 'node:fs';

const { tool_name, tool_input = {} } = JSON.parse(readFileSync(0, 'utf8'));

// What to check: the command for Bash, the path for the file tools.
const target = [tool_input.command, tool_input.file_path, tool_input.path, tool_input.pattern]
  .filter(Boolean)
  .join(' ');

const blocked = [
  { pattern: /(^|[^\w.])\.env(?![\w.-])/, what: '.env' }, // .env, but not .env.example
  { pattern: /api\/data\/|\.db(?![\w.])/, what: 'the database files' },
];

for (const { pattern, what } of blocked) {
  if (pattern.test(target)) {
    console.error(`Blocked by .claude/hooks/protect-secrets.mjs: ${tool_name} touches ${what}. Secrets and customer data are off limits.`);
    process.exit(2);
  }
}
