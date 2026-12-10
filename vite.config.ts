import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function loadLocalEnvOverrides(): Record<string, string> {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return {};
  try {
    return dotenv.parse(fs.readFileSync(envPath, 'utf-8'));
  } catch {
    return {};
  }
}

function pocketBaseDevProxyPlugin(targetBaseUrl: string): Plugin {
  const cleanBase = targetBaseUrl.replace(/\/+$/, '');
  return {
    name: 'pocketbase-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/pb-api', async (req, res, next) => {
        if (!cleanBase) return next();
        const incomingUrl = req.url || '/';
        const upstreamUrl = `${cleanBase}${incomingUrl.startsWith('/') ? incomingUrl : `/${incomingUrl}`}`;
        const method = (req.method || 'GET').toUpperCase();

        const headers = new Headers();
        for (const [key, val] of Object.entries(req.headers)) {
          const lower = key.toLowerCase();
          if (
            lower === 'host' ||
            lower === 'connection' ||
            lower === 'content-length' ||
            lower === 'origin' ||
            lower === 'referer' ||
            lower === 'accept-encoding'
          ) {
            continue;
          }
          if (Array.isArray(val)) {
            val.forEach((v) => headers.append(key, v));
          } else if (typeof val === 'string') {
            headers.set(key, val);
          }
        }

        let body: Buffer | undefined;
        if (method !== 'GET' && method !== 'HEAD') {
          const chunks: Buffer[] = [];
          await new Promise<void>((resolve, reject) => {
            req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
            req.on('end', () => resolve());
            req.on('error', reject);
          });
          if (chunks.length > 0) {
            body = Buffer.concat(chunks);
          }
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15_000);
        try {
          const upstream = await fetch(upstreamUrl, {
            method,
            headers,
            body: body ? new Uint8Array(body) : undefined,
            signal: controller.signal,
          });
          res.statusCode = upstream.status;
          upstream.headers.forEach((val, key) => {
            const lower = key.toLowerCase();
            if (
              lower === 'content-encoding' ||
              lower === 'transfer-encoding' ||
              lower === 'content-length' ||
              lower === 'connection'
            ) {
              return;
            }
            res.setHeader(key, val);
          });
          const buf = Buffer.from(await upstream.arrayBuffer());
          res.end(buf);
        } catch (err: any) {
          if (!res.headersSent) {
            res.statusCode = 503;
            res.setHeader('Content-Type', 'application/json');
          }
          res.end(
            JSON.stringify({
              code: 503,
              message: err?.name === 'AbortError'
                ? 'PocketBase upstream request timed out.'
                : 'PocketBase upstream is temporarily unreachable.',
            })
          );
        } finally {
          clearTimeout(timeout);
        }
      });
    },
  };
}

export default defineConfig(() => {
  const localEnv = loadLocalEnvOverrides();

  const DEFAULT_POCKETBASE_URL = 'https://truenas-scale.tail2ce6fa.ts.net:8443';

  const processPbUrl = (process.env.VITE_POCKETBASE_URL || '').trim();
  const isPlaceholderUrl = !processPbUrl || processPbUrl.includes('YOUR-POCKETBASE-URL');
  const localPbUrl = (localEnv.VITE_POCKETBASE_URL || '').trim();
  const isLocalPlaceholder = !localPbUrl || localPbUrl.includes('YOUR-POCKETBASE-URL');
  const effectivePbUrl = !isPlaceholderUrl
    ? processPbUrl
    : (!isLocalPlaceholder ? localPbUrl : DEFAULT_POCKETBASE_URL);

  const processMode = (process.env.VITE_BACKEND_MODE || '').trim().toLowerCase();
  const localMode = (localEnv.VITE_BACKEND_MODE || '').trim().toLowerCase();
  const effectiveBackendMode =
    isPlaceholderUrl && localMode
      ? localMode
      : (processMode || localMode || 'pocketbase');

  return {
    plugins: [react(), tailwindcss(), pocketBaseDevProxyPlugin(effectivePbUrl)],
    define: {
      'import.meta.env.VITE_BACKEND_MODE': JSON.stringify(effectiveBackendMode),
      'import.meta.env.VITE_POCKETBASE_URL': JSON.stringify(effectivePbUrl),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
        'react': path.resolve(process.cwd(), 'node_modules/react'),
        'react-dom': path.resolve(process.cwd(), 'node_modules/react-dom'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
