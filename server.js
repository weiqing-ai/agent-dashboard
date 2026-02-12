const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const chokidar = require('chokidar');
const fs = require('fs');
const path = require('path');

const PORT = 3847;
const TEAMS_DIR = process.env.TEAMS_DIR || path.join(process.env.HOME, '.claude', 'teams');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static(path.join(__dirname, 'public')));

// ── Data Reading ──

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch { return null; }
}

function getTeams() {
  if (!fs.existsSync(TEAMS_DIR)) return [];
  return fs.readdirSync(TEAMS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);
}

function getTeamData(teamName) {
  const teamDir = path.join(TEAMS_DIR, teamName);
  const config = readJsonSafe(path.join(teamDir, 'config.json')) || {};
  
  // Read inboxes
  const inboxDir = path.join(teamDir, 'inboxes');
  const inboxes = {};
  if (fs.existsSync(inboxDir)) {
    for (const f of fs.readdirSync(inboxDir).filter(f => f.endsWith('.json'))) {
      const agent = f.replace('.json', '');
      inboxes[agent] = readJsonSafe(path.join(inboxDir, f)) || [];
    }
  }

  // Read tasks
  const tasksDir = path.join(teamDir, 'tasks');
  const tasks = [];
  if (fs.existsSync(tasksDir)) {
    for (const f of fs.readdirSync(tasksDir).filter(f => f.endsWith('.json'))) {
      const task = readJsonSafe(path.join(tasksDir, f));
      if (task) tasks.push({ ...task, _file: f });
    }
  }

  return { name: teamName, config, inboxes, tasks };
}

function getAllData() {
  const teams = getTeams();
  return { teams: teams.map(getTeamData), timestamp: Date.now() };
}

// ── API ──

app.get('/api/data', (req, res) => res.json(getAllData()));

// ── WebSocket ──

function broadcast(data) {
  const msg = JSON.stringify(data);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(msg);
  }
}

wss.on('connection', ws => {
  ws.send(JSON.stringify({ type: 'snapshot', data: getAllData() }));
});

// ── File Watching ──

const watchPaths = [TEAMS_DIR];
const watcher = chokidar.watch(watchPaths, {
  persistent: true,
  ignoreInitial: true,
  depth: 5,
  awaitWriteFinish: { stabilityThreshold: 300 }
});

watcher.on('all', (event, filePath) => {
  broadcast({ type: 'update', event, path: filePath, data: getAllData() });
});

// ── Start ──

server.listen(PORT, () => {
  console.log(`🔭 Agent Teams Dashboard: http://localhost:${PORT}`);
  console.log(`📁 Watching: ${TEAMS_DIR}`);
  if (!fs.existsSync(TEAMS_DIR)) {
    console.log(`⚠️  Teams directory not found. Run 'npm run demo' to create sample data.`);
  }
});
