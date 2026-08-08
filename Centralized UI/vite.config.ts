import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  css: {
    preprocessorOptions: {
      scss: {
        // Bootstrap 5.3.x was authored against the old Dart Sass 1.x API and
        // triggers hundreds of deprecation warnings ([@import], [global-builtin],
        // [color-functions], [if-function]) that are entirely inside Bootstrap's
        // own source — not your code. Silence them here so collaborators don't
        // see the noise. Remove this block once Bootstrap ships a Sass 3-compatible
        // release.
        silenceDeprecations: [
          'import',
          'global-builtin',
          'color-functions',
          'if-function',
        ],
      },
    },
  },
})
