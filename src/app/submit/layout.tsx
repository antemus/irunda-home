import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '울산 매물 내놓기 · 구하기 간편 접수',
  description:
    '울산 전지역 상가·점포 매도/임대 의뢰 및 아파트·오피스텔·주택·토지 매수/임차 맞춤 매물 구하기 온라인 1:1 접수 센터.',
  alternates: {
    canonical: '/submit',
  },
  openGraph: {
    title: '울산 매물 내놓기 · 구하기 간편 접수 | 이룬다부동산중개',
    description:
      '울산 부동산 매도·임대 의뢰 및 맞춤 매물 찾기 간편 접수. 장혜경 대표 공인중개사가 직접 확인 후 안내합니다.',
    url: 'https://irunda.co.kr/submit',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: '울산 매물 내놓기 · 구하기 간편 접수 | 이룬다부동산중개',
    description:
      '울산 상가·아파트·오피스텔 매물 내놓기 및 구하기 24시간 온라인 간편 접수.',
    images: ['/og-image.png'],
  },
};

export default function SubmitLayout({ children }: { children: React.ReactNode }) {
  return children;
}
