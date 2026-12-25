import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import { defineConfig } from 'vite';

/** Serves the gallery: every component in every scene. Run `pnpm dev:ui`. */
export default defineConfig({ root: 'gallery', plugins: [react(), tailwindcss()] });
