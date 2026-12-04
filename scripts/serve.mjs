import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDirectory = await realpath(resolve(projectDirectory, 'dist'));
const port = Number(process.env.PORT || 8080);
const host = '127.0.0.1';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be an integer between 1 and 65535.');
  process.exit(1);
}

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function sendText(response, method, status, message) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(method === 'HEAD' ? undefined : message);
}

const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    sendText(response, request.method, 405, 'Method not allowed.');
    return;
  }

  let filePath;
  try {
    const pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
    filePath = resolve(publicDirectory, `.${pathname}`);
    if (filePath !== publicDirectory && !filePath.startsWith(publicDirectory + sep)) {
      sendText(response, request.method, 403, 'Path outside the public directory.');
      return;
    }
    if ((await stat(filePath)).isDirectory()) filePath = resolve(filePath, 'index.html');
    filePath = await realpath(filePath);
    if (!filePath.startsWith(publicDirectory + sep)) {
      sendText(response, request.method, 403, 'Path outside the public directory.');
      return;
    }
    const details = await stat(filePath);
    if (!details.isFile()) {
      sendText(response, request.method, 404, 'File not found.');
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': details.size
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    const stream = createReadStream(filePath);
    stream.on('error', () => response.destroy());
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  } catch (error) {
    if (error instanceof URIError || error.code === 'ERR_INVALID_URL' || error.code === 'ERR_INVALID_ARG_VALUE') {
      sendText(response, request.method, 400, 'Invalid request path.');
      return;
    }
    const status = ['ENOENT', 'ENOTDIR'].includes(error.code) ? 404 : 500;
    sendText(response, request.method, status, status === 404 ? 'File not found.' : 'Unable to read the file.');
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE'
    ? `Port ${port} is already in use. Stop the other server or choose a different PORT.`
    : error.message);
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`Game Theory Village is running at http://${host}:${port}/`);
  console.log('Edit files in dist, then refresh your browser. Press Ctrl+C to stop.');
});

process.on('SIGINT', () => server.close());
process.on('SIGTERM', () => server.close());
