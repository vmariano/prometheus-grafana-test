const express = require('express');
const client = require('prom-client');

const app = express();
const port = 3000;

// Create a Registry to register metrics
const register = new client.Registry();

// Add default metrics (CPU, memory, etc.)
client.collectDefaultMetrics({ register });

// Create custom metrics
const httpRequestCounter = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
  registers: [register]
});

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  registers: [register]
});

// Middleware to track metrics
app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestCounter.inc({ method: req.method, route: req.path, status: res.statusCode });
    httpRequestDuration.observe({ method: req.method, route: req.path, status: res.statusCode }, duration);
  });

  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Test endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Express app with Prometheus metrics', endpoints: ['/health', '/metrics'] });
});

// Another test endpoint to generate more metrics
app.get('/api/test', (req, res) => {
  res.json({ data: 'test data', timestamp: Date.now() });
});

// CPU peak generator - runs every 2 minutes
function generateCpuPeak() {
  console.log('Generating CPU peak...');
  const start = Date.now();
  const duration = 5000; // 5 seconds of high CPU usage

  while (Date.now() - start < duration) {
    // Intensive calculation to spike CPU
    Math.sqrt(Math.random() * 1000000);
    JSON.stringify({ data: new Array(1000).fill(Math.random()) });
  }

  console.log('CPU peak completed');
}

// Schedule CPU peaks every 2 minutes
setInterval(generateCpuPeak, 2 * 60 * 1000);

app.listen(port, () => {
  console.log(`Express app listening at http://localhost:${port}`);
  console.log(`Metrics available at http://localhost:${port}/metrics`);
  console.log('CPU peak job scheduled to run every 2 minutes');
});
