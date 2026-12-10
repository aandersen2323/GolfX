import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/wall', ['wall.html', 'text/html']],
  ['/src/wall.js', ['src/wall.js', 'text/javascript']],
  ['/src/analytics.js', ['src/analytics.js', 'text/javascript']],
  ['/src/history.js', ['src/history.js', 'text/javascript']],
  ['/output', ['output.html', 'text/html']],
  ['/src/output.js', ['src/output.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
  ['/src/app.js', ['src/app.js', 'text/javascript']],
  ['/src/model.js', ['src/model.js', 'text/javascript']],
  ['/src/renderer.js', ['src/renderer.js', 'text/javascript']],
]);

createServer(async (request, response) => {
  const file = files.get(request.url?.split('?')[0]);
  if (!file) {
    response.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-cache' }).end(body);
  } catch {
    response.writeHead(500).end('Application file unavailable');
  }
}).listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1', () => {
  console.log('GolfFX simulation server is listening');
});
