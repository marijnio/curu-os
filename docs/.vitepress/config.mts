import { defineConfig } from 'vitepress';

export default defineConfig({
  base: '/curu-os/',
  title: 'Curu-OS',
  description:
    'A browser-based narrative simulation engine disguised as an everyday workplace desktop environment.',
  cleanUrls: true,
  ignoreDeadLinks: [/^\/demo(\/.*)?$/],
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/curu-os/favicon.svg' }],
  ],
  themeConfig: {
    logo: '/curu-tan.png',
    siteTitle: 'Curu-OS',
    search: {
      provider: 'local',
    },
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '/guide/' },
      { text: 'Reference', link: '/reference/ink-tags', activeMatch: '/reference/' },
      {
        text: 'Live Demo',
        link: '/demo/',
        target: '_blank',
      },
    ],
    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: 'Authoring Scenarios', link: '/guide/authoring-scenarios' },
            { text: 'Voice Notes & Google AI Studio', link: '/guide/voice-notes' },
            { text: 'Multilingual Packs', link: '/guide/multilingual' },
            { text: 'Deployment & Auth', link: '/guide/deployment' },
          ],
        },
        {
          text: 'Reference',
          items: [
            { text: 'Ink # TAG Bridge', link: '/reference/ink-tags' },
            { text: 'scenario.json Schema', link: '/reference/scenario-schema' },
            { text: 'CLI Reference', link: '/reference/cli' },
          ],
        },
      ],
      '/reference/': [
        {
          text: 'Reference',
          items: [
            { text: 'Ink # TAG Bridge', link: '/reference/ink-tags' },
            { text: 'scenario.json Schema', link: '/reference/scenario-schema' },
            { text: 'CLI Reference', link: '/reference/cli' },
          ],
        },
        {
          text: 'Guide',
          items: [
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: 'Authoring Scenarios', link: '/guide/authoring-scenarios' },
            { text: 'Voice Notes & Google AI Studio', link: '/guide/voice-notes' },
            { text: 'Multilingual Packs', link: '/guide/multilingual' },
            { text: 'Deployment & Auth', link: '/guide/deployment' },
          ],
        },
      ],
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/q-marijn/curu-os' },
    ],
    editLink: {
      pattern: 'https://github.com/q-marijn/curu-os/edit/main/docs/:path',
      text: 'Edit this page on GitHub',
    },
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Curu-OS Narrative Simulation Engine',
    },
  },
});
