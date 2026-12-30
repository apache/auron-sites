import { NavbarOptions, defaultTheme } from '@vuepress/theme-default'
import { defineUserConfig } from '@vuepress/cli'
import { registerComponentsPlugin } from '@vuepress/plugin-register-components'
import { viteBundler } from '@vuepress/bundler-vite'
import { path } from '@vuepress/utils'
import { SidebarOptions } from '@vuepress/theme-default'

const sidebar: SidebarOptions = [
  {
    text: 'Introduction',
    link: '/introduction',
    children: [
      {
        text: 'Overview',
        link: '/introduction#overview',
      },
      {
        text: 'Introduction',
        link: '/introduction#introduction',
      },
      {
        text: 'Architecture',
        link: '/introduction#architecture',
      },
      {
        text: 'Join the Community',
        link: '/introduction#join-the-community',
      },
    ]
  },
  {
    text: 'Documents',
    prefix: 'documents',
    children: [
      '/documents/getting-started',
      '/documents/flink-getting-started',
      '/documents/configuration',
      '/documents/spark-memory-management',
      '/documents/benchmarks'
    ]
  },
  {
    text: 'Community',
    prefix: 'community',
    children: [
      '/community/committer',
      '/community/pmc',
      '/community/release-guide',
    ]
  },
  {
    text: 'Archives',
    children: [
      { text: 'v9.0.0', link: '/archives/v9.0.0' },
      { text: 'v8.0.0-incubating', link: '/archives/v8.0.0-incubating' },
      { text: 'v7.0.0-incubating', link: '/archives/v7.0.0-incubating' },
      { text: 'v6.0.0-incubating', link: '/archives/v6.0.0-incubating' },
      {
        text: 'Pre-ASF Releases',
        collapsible: true,
        children: [
          { text: 'v5.0.0', link: '/archives/v5.0.0' },
          { text: 'v4.0.1', link: '/archives/v4.0.1' },
          { text: 'v4.0.0', link: '/archives/v4.0.0' },
        ],
      },
      { text: 'All Archived Releases', link: '/archives/all-releases' },
    ]
  },
];

const navbar: NavbarOptions = [
  { text: 'Introduction', link: '/introduction' },
  { text: 'Documentations', children: [
    { text: 'Getting Started', link: '/documents/getting-started' },
    { text: 'Getting Started with Flink', link: '/documents/flink-getting-started' },
    { text: 'Configuration', link: '/documents/configuration' },
    { text: 'Spark Memory Management', link: '/documents/spark-memory-management' },
    { text: 'Benchmarks', link: '/documents/benchmarks' },
  ]},
  { text: 'Community', children: [
    { text: 'Become a Committer', link: '/community/committer' },
    { text: 'Become a PMC Member', link: '/community/pmc' },
    { text: 'Release Guide', link: '/community/release-guide' },
  ]},
  { text: 'Archives', children: [
    { text: 'v9.0.0', link: '/archives/v9.0.0' },
    { text: 'v8.0.0-incubating', link: '/archives/v8.0.0-incubating' },
    { text: 'v7.0.0-incubating', link: '/archives/v7.0.0-incubating' },
    { text: 'v6.0.0-incubating', link: '/archives/v6.0.0-incubating' },
    { text: 'Pre-ASF Releases', children: [
      { text: 'v5.0.0', link: '/archives/v5.0.0' },
      { text: 'v4.0.1', link: '/archives/v4.0.1' },
      { text: 'v4.0.0', link: '/archives/v4.0.0' },
    ]},
    { text: 'All Archived Releases', link: '/archives/all-releases' },
  ]},
  {
    text: 'ASF',
    children: [
      { text: 'License', link: 'https://www.apache.org/licenses/', target: '_blank', rel: 'noopener noreferrer' },
      { text: 'Security', link: 'https://www.apache.org/security/', target: '_blank', rel: 'noopener noreferrer' },
      { text: 'Privacy', link: 'https://privacy.apache.org/policies/privacy-policy-public.html', target: '_blank', rel: 'noopener noreferrer' },
      { text: 'Thanks', link: 'https://www.apache.org/foundation/thanks.html', target: '_blank', rel: 'noopener noreferrer' },
      { text: 'Sponsorship', link: 'https://www.apache.org/foundation/sponsorship.html', target: '_blank', rel: 'noopener noreferrer' },
      { text: 'Events', link: 'https://events.apache.org/', target: '_blank', rel: 'noopener noreferrer' },
      { text: 'Foundation', link: 'https://www.apache.org/', target: '_blank', rel: 'noopener noreferrer' },
    ],
  },
];

export default defineUserConfig({
  base: '/',
  head: [
    ['link', { rel: 'icon', href: '/logo-mini.png' }]
  ],
  title: 'Apache Auron™',
  theme: defaultTheme({
    logo: '/logo-mini.png',
    home: '/',
    colorMode: 'light',
    colorModeSwitch: false,
    repo: 'apache/auron',
    sidebarDepth: 1,
    lastUpdated: false,
    contributors: false,
    editLink: false,
    sidebar,
    navbar,
  }),
  plugins: [
    registerComponentsPlugin({
      componentsDir: path.resolve(__dirname, './components'),
    }),
  ],
  bundler: viteBundler(),
})
