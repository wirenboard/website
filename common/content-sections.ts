// Sections of content/<locale>/ and the Nuxt Content collections they are stored in
// (content.config.ts). The key is the first segment of a path inside a locale.
export const CONTENT_SECTIONS = {
  articles: 'articles',
  catalog: 'catalog',
  integrators: 'integrators',
  jobs: 'jobs',
  pages: 'pages',
  partners: 'partners',
  solutions: 'solutions',
  video: 'video',
  'video-education': 'videoEducation',
} as const;

export type ContentSection = keyof typeof CONTENT_SECTIONS;
export type ContentSectionCollection = typeof CONTENT_SECTIONS[ContentSection];
