const fs = require('fs');
const path = require('path');

const TEAMS_DIR = process.env.TEAMS_DIR || path.join(process.env.HOME, '.claude', 'teams');
const team = 'demo-team';
const base = path.join(TEAMS_DIR, team);

const mkdirp = d => fs.mkdirSync(d, { recursive: true });

mkdirp(path.join(base, 'inboxes'));
mkdirp(path.join(base, 'tasks'));

// Config
fs.writeFileSync(path.join(base, 'config.json'), JSON.stringify({
  name: 'demo-team',
  created: new Date().toISOString(),
  members: [
    { id: 'orchestrator', role: 'orchestrator', status: 'active', color: '#6366f1' },
    { id: 'frontend-dev', role: 'specialist', status: 'active', color: '#22d3ee' },
    { id: 'backend-dev', role: 'specialist', status: 'active', color: '#f59e0b' },
    { id: 'reviewer', role: 'reviewer', status: 'idle', color: '#10b981' }
  ]
}, null, 2));

const now = Date.now();
const msg = (from, to, text, ts) => ({ from, to, text, timestamp: new Date(ts).toISOString() });

// Inboxes
fs.writeFileSync(path.join(base, 'inboxes', 'orchestrator.json'), JSON.stringify([
  msg('frontend-dev', 'orchestrator', 'Dashboard layout complete, ready for review', now - 120000),
  msg('backend-dev', 'orchestrator', 'API endpoints implemented, 12 tests passing', now - 60000),
], null, 2));

fs.writeFileSync(path.join(base, 'inboxes', 'frontend-dev.json'), JSON.stringify([
  msg('orchestrator', 'frontend-dev', 'Start on the settings page next', now - 30000),
], null, 2));

fs.writeFileSync(path.join(base, 'inboxes', 'backend-dev.json'), JSON.stringify([
  msg('orchestrator', 'backend-dev', 'Add WebSocket support to the notifications endpoint', now - 45000),
], null, 2));

fs.writeFileSync(path.join(base, 'inboxes', 'reviewer.json'), JSON.stringify([
  msg('orchestrator', 'reviewer', 'Please review PR #42 — dashboard component', now - 90000),
], null, 2));

// Tasks
const task = (id, title, status, assignee, desc) => ({ id, title, status, assignee, description: desc, created: new Date(now - 300000).toISOString(), updated: new Date(now).toISOString() });

fs.writeFileSync(path.join(base, 'tasks', 'task-001.json'), JSON.stringify(task('task-001', 'Build dashboard layout', 'completed', 'frontend-dev', 'Create the main dashboard grid layout with responsive design'), null, 2));
fs.writeFileSync(path.join(base, 'tasks', 'task-002.json'), JSON.stringify(task('task-002', 'Implement REST API', 'in-progress', 'backend-dev', 'Create Express endpoints for team data'), null, 2));
fs.writeFileSync(path.join(base, 'tasks', 'task-003.json'), JSON.stringify(task('task-003', 'Review PR #42', 'pending', 'reviewer', 'Code review for dashboard component'), null, 2));
fs.writeFileSync(path.join(base, 'tasks', 'task-004.json'), JSON.stringify(task('task-004', 'Settings page', 'pending', 'frontend-dev', 'Build user settings and preferences page'), null, 2));
fs.writeFileSync(path.join(base, 'tasks', 'task-005.json'), JSON.stringify(task('task-005', 'WebSocket notifications', 'in-progress', 'backend-dev', 'Add real-time notification support'), null, 2));

console.log(`✅ Demo data created at ${base}`);
