const http = require('http');
const querystring = require('querystring');

const PORT = process.env.PORT || 8080;
let isHealthy = true;

// In-memory storage for NoteDrop notes
let notes = [
  { id: 1, title: 'DevOps Architecture', content: 'Docker containerizes the app while Render monitors health checks.' },
  { id: 2, title: 'Self-Healing Pipeline', content: 'If the server crashes, Render automatically restarts the container.' }
];

// Shared HTML layout with navigation bar
function renderLayout(title, activeTab, contentHtml) {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title} | NoteDrop</title>
      <style>
        body { font-family: Arial, sans-serif; background: #eef5ff; margin: 0; color: #333; }
        nav { background: #174ea6; padding: 15px 30px; display: flex; justify-content: space-between; align-items: center; }
        nav .brand { color: white; font-size: 20px; font-weight: bold; text-decoration: none; }
        nav a { color: #dbeafe; text-decoration: none; margin-left: 20px; font-weight: bold; }
        nav a.active, nav a:hover { color: white; text-decoration: underline; }
        .container { max-width: 750px; margin: 40px auto; background: white; padding: 30px; border-radius: 12px; box-shadow: 0 4px 15px #ccd6e0; }
        h1 { color: #174ea6; margin-top: 0; }
        .note-card { background: #f8fafc; border-left: 4px solid #174ea6; padding: 15px; margin-bottom: 15px; border-radius: 6px; }
        input, textarea { width: 100%; padding: 10px; margin: 8px 0 16px; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; }
        .btn { display: inline-block; padding: 10px 20px; background: #174ea6; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: bold; text-decoration: none; }
        .btn-danger { background: #d93025; }
        .status-badge { display: inline-block; padding: 6px 12px; background: #dcfce7; color: #166534; border-radius: 20px; font-weight: bold; }
      </style>
    </head>
    <body>
      <nav>
        <a href="/" class="brand">NoteDrop</a>
        <div>
          <a href="/" class="${activeTab === 'home' ? 'active' : ''}">Notes</a>
          <a href="/add" class="${activeTab === 'add' ? 'active' : ''}">+ Add Note</a>
          <a href="/status" class="${activeTab === 'status' ? 'active' : ''}">Self-Healing Monitor</a>
        </div>
      </nav>
      <div class="container">
        ${contentHtml}
      </div>
    </body>
    </html>
  `;
}

const server = http.createServer((req, res) => {
  // 1. Health Check Endpoint (Used by Render & Docker)
  if (req.url === '/health') {
    res.writeHead(isHealthy ? 200 : 500, { 'Content-Type': 'text/plain' });
    res.end(isHealthy ? 'OK' : 'UNHEALTHY');
    return;
  }

  // 2. Crash Simulation Endpoint
  if (req.url === '/crash') {
    isHealthy = false;
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(renderLayout('Server Crashed', 'status', `
      <h1 style="color:#d93025;">Container Crashed!</h1>
      <p>The Node.js process was terminated intentionally.</p>
      <p>Render will detect the failed health check and automatically restart this container in ~15–30 seconds.</p>
      <a href="/status" class="btn">Return to Monitor</a>
    `));
    setTimeout(() => process.exit(1), 500);
    return;
  }

  // 3. Handle New Note Form Submission
  if (req.url === '/add' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      const parsed = querystring.parse(body);
      if (parsed.title && parsed.content) {
        notes.unshift({ id: Date.now(), title: parsed.title, content: parsed.content });
      }
      res.writeHead(302, { Location: '/' });
      res.end();
    });
    return;
  }

  // 4. Page 2: Add Note Page
  if (req.url === '/add') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(renderLayout('Add Note', 'add', `
      <h1>Create a New Note</h1>
      <form method="POST" action="/add">
        <label><strong>Note Title</strong></label>
        <input type="text" name="title" placeholder="Enter note title..." required />
        <label><strong>Note Content</strong></label>
        <textarea name="content" rows="4" placeholder="Write your note here..." required></textarea>
        <button type="submit" class="btn">Save Note</button>
      </form>
    `));
    return;
  }

  // 5. Page 3: Self-Healing Monitor Page
  if (req.url === '/status') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(renderLayout('System Health', 'status', `
      <h1>Self-Healing Deployment Monitor</h1>
      <p><span class="status-badge">Application Status: Running (PID: ${process.pid})</span></p>
      <p><strong>Container Uptime:</strong> ${Math.floor(process.uptime())} seconds</p>
      <p><strong>Health Check Endpoint:</strong> <code>/health</code> (Active)</p>
      <hr style="margin: 25px 0; border: 0; border-top: 1px solid #e2e8f0;" />
      <h3>Test Automated Recovery</h3>
      <p>Click below to simulate a fatal server crash. Render will automatically detect the failure and spin up a fresh container.</p>
      <a href="/crash" class="btn btn-danger">Simulate Server Crash</a>
    `));
    return;
  }

  // 6. Page 1 (Default): Home / Notes Feed
  const notesHtml = notes.map(n => `
    <div class="note-card">
      <h3 style="margin: 0 0 8px;">${n.title}</h3>
      <p style="margin: 0;">${n.content}</p>
    </div>
  `).join('');

  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(renderLayout('Home', 'home', `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h1>NoteDrop Dashboard</h1>
      <a href="/add" class="btn">+ Add Note</a>
    </div>
    <p>Smart containerized note-sharing app with automated self-healing.</p>
    ${notesHtml}
  `));
});

server.listen(PORT, () => console.log(`NoteDrop running on port ${PORT}`));
