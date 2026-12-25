import http from 'node:http';

const port = Number(process.env.PORT ?? 8787);

/** Placeholder: proves the package runs. The real API comes after 2.0 has been tested with real people. */
http
  .createServer((request, response) => {
    const isHealthCheck = request.method === 'GET' && request.url === '/health';
    response.writeHead(isHealthCheck ? 200 : 404, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ ok: isHealthCheck }));
  })
  .listen(port, () => console.log(`API on http://localhost:${port}/health`));
