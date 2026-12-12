import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '이룬다부동산중개',
    short_name: '이룬다부동산',
    description: '울산 상가·점포·아파트·오피스텔 100% 실매물 전문 중개 및 실거래가 리포트',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#0284c7',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
