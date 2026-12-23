import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ root: import.meta.dirname, plugins: [react()], build: { emptyOutDir: true, assetsInlineLimit: 0 }, ssr: { noExternal: ['react-router'] } });
