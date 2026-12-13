import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '..');

let serverPromise;

export async function getViteTestServer() {
  if (!serverPromise) {
    serverPromise = createServer({
      root: frontendRoot,
      logLevel: 'silent',
      server: { middlewareMode: true },
      appType: 'custom',
    });
  }
  return serverPromise;
}

export async function loadTsModule(relativePath) {
  const server = await getViteTestServer();
  return server.ssrLoadModule(relativePath);
}

export async function closeViteTestServer() {
  if (serverPromise) {
    const server = await serverPromise;
    await server.close();
    serverPromise = undefined;
  }
}
