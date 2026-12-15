#!/usr/bin/env node
// Forge MCP-Server: Supabase (SUPABASE_URL, SUPABASE_KEY, SYNC_KEY) oder lokale Datei (FORGE_FILE).
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import fs from 'node:fs';

const { SUPABASE_URL, SUPABASE_KEY, SYNC_KEY, FORGE_FILE } = process.env;
const useDb = !!(SUPABASE_URL && SUPABASE_KEY && SYNC_KEY);
const APP = ['ember', 'Stash', 'Forge', 'Shared'], ST = ['OPEN', 'IN_PROGRESS', 'DONE'], PR = ['HIGH', 'MEDIUM', 'LOW'], TYPE = ['FEATURE', 'BUG', 'EPIC'];

async function db(path, opt = {}) {
  const r = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/' + path, { ...opt, headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'x-sync-key': SYNC_KEY, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  if (!r.ok) throw new Error(await r.text());
  return r.status === 204 ? null : r.json().catch(() => null);
}
const readFile = () => { try { const j = JSON.parse(fs.readFileSync(FORGE_FILE || 'forge-backlog.json', 'utf8')); return Array.isArray(j) ? j : j.items || []; } catch { return []; } };
const writeFile = items => fs.writeFileSync(FORGE_FILE || 'forge-backlog.json', JSON.stringify({ app: 'forge', exported_at: new Date().toISOString(), items }, null, 2));
const all = async () => (useDb ? (await db('backlog_items?select=*&deleted_at=is.null')).map(({ sync_key, ...x }) => x) : readFile().filter(i => !i.deleted_at));
const nextId = (items, prefix = 'BL') => `${prefix}-` + String(Math.max(0, ...items.map(i => +(new RegExp(`^${prefix}-(\\d+)$`).exec(i.id) || [0, 0])[1])) + 1).padStart(2, '0');
const out = o => ({ content: [{ type: 'text', text: JSON.stringify(o, null, 2) }] });

const server = new McpServer({ name: 'forge', version: '1.0.0' });
server.tool('get_open_tasks', 'Tickets filtern (Standard: nicht erledigt)', { app_tag: z.enum(APP).optional(), issue_type: z.enum(TYPE).optional(), priority: z.enum(PR).optional(), status: z.enum(ST).optional() },
  async ({ app_tag, issue_type, priority, status }) => out((await all()).filter(i => (status ? i.status === status : i.status !== 'DONE') && (!app_tag || i.app_tag === app_tag) && (!issue_type || (i.issue_type || 'FEATURE') === issue_type) && (!priority || i.priority === priority))));
server.tool('add_backlog_item', 'Neues Ticket anlegen', { app_tag: z.enum(APP), issue_type: z.enum(TYPE).default('FEATURE'), area: z.string().default(''), title: z.string(), description: z.string().default(''), priority: z.enum(PR), handover_spec: z.string().default(''), user_guide: z.string().default('') },
  async a => {
    const items = useDb ? await all() : readFile(), t = new Date().toISOString();
    const it = { ...a, id: nextId(items, a.issue_type === 'EPIC' ? 'EP' : 'BL'), status: 'OPEN', acceptance_criteria: [], created_at: t, updated_at: t };
    if (useDb) await db('backlog_items', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ...it, sync_key: SYNC_KEY }) });
    else writeFile([...items, it]);
    return out(it);
  });
server.tool('update_status', 'Status/Priorität/Typ ändern', { id: z.string(), status: z.enum(ST).optional(), priority: z.enum(PR).optional(), issue_type: z.enum(TYPE).optional() },
  async ({ id, status, priority, issue_type }) => {
    const patch = { updated_at: new Date().toISOString(), ...(status && { status }), ...(priority && { priority }), ...(issue_type && { issue_type }) };
    if (useDb) { const r = await db(`backlog_items?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch) }); return out(r && r[0] ? r[0] : { error: 'nicht gefunden' }); }
    const items = readFile(), it = items.find(i => i.id === id);
    if (!it) return out({ error: 'nicht gefunden' });
    Object.assign(it, patch); writeFile(items); return out(it);
  });
await server.connect(new StdioServerTransport());
