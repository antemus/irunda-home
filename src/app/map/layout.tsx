import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '울산 부동산 지도 매물 탐색',
  description:
    '울산광역시 전지역 상가, 점포, 아파트, 오피스텔, 주택, 토지 실매물을 카카오맵 지도에서 한눈에 탐색하고 실시간 상담을 신청하세요.',
  alternates: {
    canonical: '/map',
  },
  openGraph: {
    title: '울산 부동산 지도 매물 탐색 | 이룬다부동산중개',
    description:
      '울산 남구·중구·북구·동구·울주군 상가, 아파트, 오피스텔, 토지 실매물 지도 검색 서비스.',
    url: 'https://irunda.co.kr/map',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: '울산 부동산 지도 매물 탐색 | 이룬다부동산중개',
    description:
      '울산 전지역 상가, 점포, 아파트, 오피스텔, 주택, 토지 실매물 지도 탐색.',
    images: ['/og-image.png'],
  },
};

export default function MapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
