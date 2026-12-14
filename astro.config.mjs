// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import xynthexTables from './src/plugins/tables.mjs';

const section = (label, directory) => ({ label, items: [{ autogenerate: { directory } }] });

export default defineConfig({
  site: 'https://xynthex-docs.quantstratum.com',
  integrations: [
    starlight({
      title: 'Xynthex API',
      description:
        'API and protocol documentation for Xynthex, the deterministic exchange by QuantStratum: REST, WebSocket, FIX 4.4 and SBE.',
      logo: { src: './src/assets/logo.svg', replacesTitle: false },
      favicon: '/favicon.svg',
      customCss: ['./src/styles/theme.css', './src/styles/chrome.css', './src/styles/content.css'],
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/quantstratum/xynthex' }],
      editLink: { baseUrl: 'https://github.com/quantstratum/xynthex-docs/edit/main/' },
      lastUpdated: true,
      head: [
        { tag: 'meta', attrs: { property: 'og:image', content: 'https://xynthex-docs.quantstratum.com/og.png' } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
      ],
      components: {
        Footer: './src/components/Footer.astro',
        Header: './src/components/Header.astro',
        Hero: './src/components/Hero.astro',
        MobileMenuFooter: './src/components/MobileMenuFooter.astro',
        PageTitle: './src/components/PageTitle.astro',
        SiteTitle: './src/components/SiteTitle.astro',
      },
      sidebar: [
        section('Introduction', 'introduction'),
        section('Concepts', 'concepts'),
        section('REST API', 'rest'),
        section('WebSocket API', 'websocket'),
        section('FIX 4.4', 'fix'),
        section('SBE', 'sbe'),
        section('Guides', 'guides'),
      ],
    }),
    xynthexTables(),
  ],
});
