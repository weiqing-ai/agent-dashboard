// ── State ──
let data = { teams: [] };
let history = [];
let ws;

// ── Tabs ──
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// ── WebSocket ──
function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}`);
  const status = document.getElementById('conn-status');

  ws.onopen = () => { status.textContent = '● 已连接'; status.className = 'status connected'; };
  ws.onclose = () => { status.textContent = '● 已断开'; status.className = 'status disconnected'; setTimeout(connect, 2000); };
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.type === 'snapshot' || msg.type === 'update') {
      data = msg.data;
      render();
    }
  };
}
connect();

// ── Render ──
function render() {
  renderDashboard();
  renderMessages();
  renderTasks();
  updateFilters();
}

function renderDashboard() {
  const container = document.getElementById('teams-container');
  const empty = document.getElementById('empty-state');
  if (!data.teams.length) { container.innerHTML = ''; empty.style.display = ''; return; }
  empty.style.display = 'none';

  container.innerHTML = data.teams.map(team => {
    const members = team.config?.members || inferMembers(team);
    return `
      <div class="team-section">
        <div class="team-header">🏠 ${team.name}</div>
        <div class="agents-grid">
          ${members.map(m => {
            const inboxCount = (team.inboxes[m.id] || []).length;
            const color = m.color || '#6366f1';
            return `
              <div class="agent-card">
                <div class="color-bar" style="background:${color}"></div>
                <div class="agent-id">${m.id}</div>
                <div class="agent-role">${m.role || 'agent'}</div>
                <span class="agent-status ${m.status || 'active'}">${m.status || 'active'}</span>
                ${inboxCount ? `<div class="inbox-count">${inboxCount}</div>` : ''}
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }).join('');
}

function inferMembers(team) {
  const agents = new Set();
  for (const [agent, msgs] of Object.entries(team.inboxes)) {
    agents.add(agent);
    for (const m of msgs) { if (m.from) agents.add(m.from); }
  }
  return [...agents].map(id => ({ id, role: 'agent', status: 'active', color: '#6366f1' }));
}

function renderMessages() {
  const stream = document.getElementById('message-stream');
  const teamFilter = document.getElementById('team-filter').value;
  const agentFilter = document.getElementById('agent-filter').value;

  const allMsgs = [];
  for (const team of data.teams) {
    if (teamFilter && team.name !== teamFilter) continue;
    for (const [agent, msgs] of Object.entries(team.inboxes)) {
      for (const m of msgs) {
        if (agentFilter && m.from !== agentFilter && m.to !== agentFilter && agent !== agentFilter) continue;
        allMsgs.push({ ...m, _team: team.name, _inbox: agent });
      }
    }
  }
  allMsgs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Track for history
  for (const m of allMsgs) {
    if (!history.find(h => h.timestamp === m.timestamp && h.from === m.from && h.text === m.text)) {
      history.push(m);
    }
  }
  renderHistory();

  stream.innerHTML = allMsgs.length ? allMsgs.map(m => `
    <div class="msg">
      <div class="msg-meta">
        <span class="from">${m.from || '?'}</span> → <span class="to">${m.to || m._inbox}</span>
        <span style="margin-left:auto">${timeAgo(m.timestamp)}</span>
      </div>
      <div class="msg-text">${esc(m.text || JSON.stringify(m))}</div>
    </div>
  `).join('') : '<p class="muted" style="text-align:center;padding:2rem">No messages yet</p>';
}

function renderTasks() {
  const buckets = { pending: [], 'in-progress': [], completed: [] };
  for (const team of data.teams) {
    for (const t of team.tasks) {
      const s = (t.status || 'pending').toLowerCase();
      (buckets[s] || buckets.pending).push({ ...t, _team: team.name });
    }
  }
  for (const [status, el] of [['pending','tasks-pending'],['in-progress','tasks-in-progress'],['completed','tasks-completed']]) {
    document.getElementById(el).innerHTML = buckets[status].length ? buckets[status].map(t => `
      <div class="task-card">
        <div class="task-title">${esc(t.title || t.id)}</div>
        <div class="task-desc">${esc(t.description || '')}</div>
        <div class="task-assignee">👤 ${t.assignee || 'unassigned'} · ${t._team}</div>
      </div>
    `).join('') : '<p class="muted" style="padding:.5rem">None</p>';
  }
}

function renderHistory() {
  const list = document.getElementById('history-list');
  const sorted = [...history].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  list.innerHTML = sorted.length ? sorted.slice(0, 100).map(m => `
    <div class="msg">
      <div class="msg-meta">
        <span class="from">${m.from || '?'}</span> → <span class="to">${m.to || m._inbox}</span>
        <span style="margin-left:auto">${new Date(m.timestamp).toLocaleString()}</span>
      </div>
      <div class="msg-text">${esc(m.text || '')}</div>
    </div>
  `).join('') : '<p class="muted">Message history is recorded as data flows in.</p>';
}

function updateFilters() {
  const tf = document.getElementById('team-filter');
  const af = document.getElementById('agent-filter');
  const tv = tf.value, av = af.value;
  const teams = data.teams.map(t => t.name);
  const agents = new Set();
  for (const t of data.teams) { for (const a of Object.keys(t.inboxes)) agents.add(a); if (t.config?.members) t.config.members.forEach(m => agents.add(m.id)); }
  tf.innerHTML = '<option value="">All Teams</option>' + teams.map(t => `<option ${t===tv?'selected':''}>${t}</option>`).join('');
  af.innerHTML = '<option value="">All Agents</option>' + [...agents].sort().map(a => `<option ${a===av?'selected':''}>${a}</option>`).join('');
}
document.getElementById('team-filter').addEventListener('change', renderMessages);
document.getElementById('agent-filter').addEventListener('change', renderMessages);

// ── Helpers ──
function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
function timeAgo(ts) {
  const s = Math.floor((Date.now() - new Date(ts)) / 1000);
  if (s < 60) return s + 's ago';
  if (s < 3600) return Math.floor(s/60) + 'm ago';
  if (s < 86400) return Math.floor(s/3600) + 'h ago';
  return Math.floor(s/86400) + 'd ago';
}
