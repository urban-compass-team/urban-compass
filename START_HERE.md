# Urban Compass — Start with Claude Code

This is a **starter bundle**, not a finished runnable app. Claude Code will scaffold `web/` as TASK-001.

## On macOS
1. Ensure Git, Node.js 20.9+ and npm are installed. Check with: `git --version`, `node --version`, `npm --version`.
2. Install Claude Code if needed, following Anthropic's current official instructions: https://docs.anthropic.com/en/docs/claude-code/getting-started
3. Extract this bundle to your preferred projects folder. Rename the extracted directory to `urban-compass` if desired.
4. From Terminal, enter the folder and initialize Git:

```bash
cd /path/to/urban-compass
git init
claude
```

5. Paste the following message into Claude Code:

> Read `CLAUDE.md`, `docs/tasks/TASK-001.md`, and the source references in `docs/references/`. Give me a short implementation plan, then implement TASK-001 only. Apply TDD where feasible, run the actual checks, and do not invent official parcel data or regulatory requirements. Stop after you show me how to launch and verify the interactive Riyadh map locally.

6. After Claude finishes: `cd web && npm run dev`, then visit http://localhost:3000.
7. Review the result before committing or opening a pull request.

## Team handoff
Keep this bundle's documents under version control if your team agrees on copyright and visibility. Do not commit keys, tokens, or private documents. The challenge brief is user-provided; check sharing permissions before using a public repository.
