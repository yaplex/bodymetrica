// @ts-check
import { defineConfig } from 'astro/config';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://bodymetrica.com',
  integrations: [
    icon(),
    sitemap({
      // Keep noindex pages out of the sitemap, e.g. !page.endsWith('/style-guide/')
      filter: () => true,
    }),
  ],
  build: {
    format: 'directory',
  },
  vite: { plugins: [tailwindcss()] },
  server: {
    host: 'bodymetrica.localhost',
    port: 4321,
  },
});
