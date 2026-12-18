import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` genera la carpeta dist/ para publicar.
// `npm run build:claude` genera dist-claude/index.html: la versión que se publica como página de Claude.
// `npm run build:html` genera un único archivo HTML (dist-html/index.html) para verlo sin servidor.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode !== 'production' && mode !== 'development' ? [viteSingleFile()] : [])],
  build: { outDir: { html: 'dist-html', claude: 'dist-claude' }[mode] || 'dist', assetsInlineLimit: mode === 'html' || mode === 'claude' ? 1e8 : 4096 }
}));
