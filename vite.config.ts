import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function loadLocalEnvOverrides(): Record<string, string> {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return {};
  try {
    return dotenv.parse(fs.readFileSync(envPath, 'utf-8'));
  } catch {
    return {};
  }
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
    plugins: [react(), tailwindcss()],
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
      proxy: {
        '/pb-api': {
          target: effectivePbUrl,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/pb-api/, ''),
        },
      },
    },
  };
});
