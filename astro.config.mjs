import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// The site is fully static and is deployed together with the API Worker.
// `wrangler.jsonc` serves the generated `dist/` files through the ASSETS binding.
export default defineConfig({
  output: 'static',
  integrations: [react()],
  devToolbar: {
    enabled: false
  }
});
