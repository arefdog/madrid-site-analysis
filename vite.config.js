import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  // Relative base so the build works on GitHub Pages project subpaths
  // (username.github.io/<repo>/) without hardcoding the repo name.
  base: './',
  server: { port: 4601, host: '127.0.0.1' },
  build: {
    outDir: 'dist', sourcemap: false,
    // /icon and /agent are real directory entries so the demo routes
    // works on GitHub Pages static hosting with no rewrite rules.
    rollupOptions: { input: { main: 'index.html', icon: 'icon/index.html', agent: 'agent/index.html' } },
  },
});
