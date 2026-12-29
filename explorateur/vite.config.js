/** La librairie d'explorateur, compilée en deux fichiers dans vendor/explorateur/. */
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte({ compilerOptions: { css: 'external' } })],
  build: {
    outDir: '../vendor/explorateur', emptyOutDir: true,
    lib: { entry: 'src/index.js', formats: ['es'], fileName: () => 'explorateur.js', cssFileName: 'explorateur' },
  },
  define: { 'process.env.NODE_ENV': '"production"' },
});
