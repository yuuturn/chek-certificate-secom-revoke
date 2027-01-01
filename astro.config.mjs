import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';

// Astro builds the static page and the Cloudflare adapter produces the Build
// Output that `cf` deploys together with the API Worker.
export default defineConfig({
  site: 'https://secom-cert-reissue-checker.yuuturn5.workers.dev',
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
