import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '울산 아파트 실거래가 시세 리포트',
  description:
    '국토교통부 실거래가 공개시스템 기반 울산광역시 아파트 단지별 매매·전세·월세 실거래가 추이 및 평형별 시세 분석 리포트.',
  alternates: {
    canonical: '/market/apt',
  },
  openGraph: {
    title: '울산 아파트 실거래가 시세 리포트 | 이룬다부동산중개',
    description:
      '울산 남구·중구·북구·동구·울주군 아파트 매매 및 전·월세 국토교통부 실거래가 시세 조회.',
    url: 'https://irunda.co.kr/market/apt',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: '울산 아파트 실거래가 시세 리포트 | 이룬다부동산중개',
    description:
      '울산 아파트 단지별 매매·전세·월세 실거래가 및 월별 평균가 추이 리포트.',
    images: ['/og-image.png'],
  },
};

export default function MarketAptLayout({ children }: { children: React.ReactNode }) {
  return children;
}
