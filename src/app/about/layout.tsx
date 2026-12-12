import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '장혜경 대표 소장 소개 및 사무소 안내',
  description:
    '울산 남구 이룬다부동산중개 장혜경 대표 공인중개사 소개. 개설등록번호 31140202500096, 한국공인중개사협회 손해배상책임보증 2억원 가입, 영업시간 외 전화 및 카카오톡 상담 가능.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: '장혜경 대표 소장 소개 및 사무소 안내 | 이룬다부동산중개',
    description:
      '울산 상가·점포 정밀 상권분석 및 아파트·오피스텔 100% 실매물 책임 중개. 손해배상책임보증 2억원 가입 업소.',
    url: 'https://irunda.co.kr/about',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: '장혜경 대표 소장 소개 및 사무소 안내 | 이룬다부동산중개',
    description:
      '개설등록번호 31140202500096 · 손해배상책임보증 2억원 가입 · 이룬다부동산중개 장혜경 소장.',
    images: ['/og-image.png'],
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
