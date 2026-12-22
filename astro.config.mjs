// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightOpenAPI, { createOpenAPISidebarGroup } from 'starlight-openapi';
import xynthexTables from './src/plugins/tables.mjs';

const section = (label, directory) => ({ label, items: [{ autogenerate: { directory } }] });

// The OpenAPI documents generated from the Xynthex code (utoipa), copied into
// public/openapi/ by `npm run sync-openapi` from the ref in openapi-source.json.
// Each one renders as a group under REST API > OpenAPI.
const restOpenAPI = createOpenAPISidebarGroup();
const accountOpenAPI = createOpenAPISidebarGroup();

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
      routeMiddleware: './src/routeData.ts',
      components: {
        Footer: './src/components/Footer.astro',
        Header: './src/components/Header.astro',
        Hero: './src/components/Hero.astro',
        MobileMenuFooter: './src/components/MobileMenuFooter.astro',
        PageTitle: './src/components/PageTitle.astro',
        SiteTitle: './src/components/SiteTitle.astro',
      },
      plugins: [
        starlightOpenAPI([
          {
            base: 'rest/openapi',
            schema: './public/openapi/xynthex.json',
            sidebar: { label: 'REST API (/api/v1)', group: restOpenAPI, operations: { badges: true } },
          },
          {
            base: 'rest/openapi-account',
            schema: './public/openapi/xynthex-auth.json',
            sidebar: { label: 'Account API (/auth)', group: accountOpenAPI, operations: { badges: true } },
          },
        ]),
      ],
      sidebar: [
        section('Introduction', 'introduction'),
        section('Concepts', 'concepts'),
        {
          label: 'REST API',
          items: [
            'rest/overview',
            {
              label: 'Run',
              collapsed: true,
              items: [{ autogenerate: { directory: 'rest/run' } }],
            },
            {
              label: 'Instruments',
              collapsed: true,
              items: [{ autogenerate: { directory: 'rest/instruments' } }],
            },
            {
              label: 'Reference data',
              collapsed: true,
              items: [{ autogenerate: { directory: 'rest/reference' } }],
            },
            {
              label: 'Market data',
              collapsed: true,
              items: [{ autogenerate: { directory: 'rest/market-data' } }],
            },
            {
              label: 'Orders',
              collapsed: true,
              items: [{ autogenerate: { directory: 'rest/orders' } }],
            },
            {
              label: 'Triggers',
              collapsed: true,
              items: [{ autogenerate: { directory: 'rest/triggers' } }],
            },
            {
              label: 'Session',
              collapsed: true,
              items: [{ autogenerate: { directory: 'rest/session' } }],
            },
            {
              label: 'Account',
              collapsed: true,
              items: [{ autogenerate: { directory: 'rest/account' } }],
            },
            {
              label: 'OpenAPI',
              collapsed: true,
              items: [
                restOpenAPI,
                accountOpenAPI,
                { label: 'xynthex.json (download)', link: '/openapi/xynthex.json', attrs: { download: 'xynthex.json' } },
                { label: 'xynthex-auth.json (download)', link: '/openapi/xynthex-auth.json', attrs: { download: 'xynthex-auth.json' } },
              ],
            },
          ],
        },
        section('WebSocket API', 'websocket'),
        section('FIX 4.4', 'fix'),
        section('SBE', 'sbe'),
        section('Guides', 'guides'),
      ],
    }),
    xynthexTables(),
  ],
});
