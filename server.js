const http = require('http');

const PORT = process.env.PORT || 8080;
let isHealthy = true;

const server = http.createServer((req, res) => {
  // 1. Health Check Endpoint for Render & Docker
  if (req.url === '/health') {
    if (isHealthy) {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('OK');
    } else {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('UNHEALTHY');
    }
    return;
  }

  // 2. Crash Simulation Endpoint
  if (req.url === '/crash') {
    isHealthy = false;
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h1>Container Crashed!</h1><p>Render will detect the failure and automatically restart this container in ~15-30 seconds. Refresh shortly.</p>');
    setTimeout(() => process.exit(1), 500);
    return;
  }

  // 3. Main Webpage UI
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Self-Healing Deployment</title>
      <style>
        body { font-family: Arial, sans-serif; text-align: center; background: #eef5ff; padding: 60px 20px; }
        .card { background: white; max-width: 550px; margin: auto; padding: 30px; border-radius: 15px; box-shadow: 0 4px 15px #ccd6e0; }
        h1 { color: #174ea6; }
        .status { color: #16803c; font-weight: bold; }
        .btn { display: inline-block; margin-top: 20px; padding: 12px 24px; background: #d93025; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>Self-Healing Deployment</h1>
        <p>Welcome to my DevOps project!</p>
        <p class="status">Application Status: Running (PID: ${process.pid})</p>
        <p>Monitored via Docker & Render Health Checks.</p>
        <a href="/crash" class="btn">Simulate Server Crash</a>
      </div>
    </body>
    </html>
  `);
});

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
