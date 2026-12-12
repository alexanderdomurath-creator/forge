# Forge
Backlog-PWA für ember/Stash (Zero-Build, Vanilla JS + Tailwind CDN). Hosting: GitHub Pages.
- `schema.sql` einmalig im Supabase-SQL-Editor ausführen, dann URL/Anon-Key/Sync-Key in den Einstellungen eintragen.
- Drive: OAuth-Client-ID (Web, Origin = Pages-URL) eintragen → „Mit Google Drive verbinden“.
- MCP: `cd mcp-server; npm i; ` Env `SUPABASE_URL`, `SUPABASE_KEY`, `SYNC_KEY` oder `FORGE_FILE`.
- Syntaxcheck: `node --check app.js; node --check drive-sync.js; node --check gemini-coach.js`
