import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/'],
    },
    sitemap: 'https://irunda.co.kr/sitemap.xml',
    host: 'https://irunda.co.kr',
  };
}
