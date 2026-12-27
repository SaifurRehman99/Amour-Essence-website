import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

function cleanUrl(raw?: string) {
  if (!raw || typeof raw !== 'string') return 'https://placeholder.supabase.co';
  let url = raw.trim();
  const match = url.match(/https?:\/\/[^\s\)\"\'\]]+/);
  if (match) url = match[0];
  url = url.replace(/^[\[\("']+|[\]\)"']+$/g, '');
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.origin;
  } catch {}
  return 'https://placeholder.supabase.co';
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify(cleanUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)),
      'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': JSON.stringify(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'),
      'process.env.NEXT_PUBLIC_SITE_URL': JSON.stringify(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.amouressence.com'),
    },
    resolve: {
      alias: {
        'next/link': path.resolve(__dirname, 'lib/shims/next-link.tsx'),
        'next/navigation': path.resolve(__dirname, 'lib/shims/next-navigation.tsx'),
        'next/font/google': path.resolve(__dirname, 'lib/shims/next-font.ts'),
        'next/image': path.resolve(__dirname, 'lib/shims/next-image.tsx'),
        'next/server': path.resolve(__dirname, 'lib/shims/next-server.ts'),
        'next': path.resolve(__dirname, 'lib/shims/next-types.ts'),
        'ai/react': path.resolve(__dirname, 'lib/shims/ai-react.ts'),
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
