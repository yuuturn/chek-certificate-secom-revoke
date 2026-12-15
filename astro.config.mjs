import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';

// Astro builds the static page and the Cloudflare adapter produces the Build
// Output that `cf` deploys together with the API Worker.
export default defineConfig({
  output: 'server',
  session: false,
  adapter: cloudflare({
    imageService: 'passthrough'
  }),
  integrations: [react()],
  devToolbar: {
    enabled: false
  }
});
