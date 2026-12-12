import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingContactBar from '@/components/FloatingContactBar';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata: Metadata = {
  metadataBase: new URL('https://irunda.co.kr'),
  title: {
    default: '울산 상가·아파트 전문 | 이룬다부동산중개',
    template: '%s | 이룬다부동산중개',
  },
  description:
    '울산광역시 전지역 상가, 점포, 아파트, 오피스텔, 주택, 토지 100% 현장 검증 실매물 전문. 장혜경 대표 공인중개사의 정밀 상권분석과 실거래가 리포트로 안전한 거래를 이룹니다.',
  keywords: [
    '이룬다부동산중개',
    '이룬다부동산',
    '이룬다공인중개',
    '울산부동산',
    '울산남구부동산',
    '울산삼산동부동산',
    '울산상가임대',
    '울산상가매매',
    '울산점포임대',
    '울산아파트매매',
    '울산아파트실거래가',
    '울산오피스텔',
    '울산주택매매',
    '울산토지매매',
    '장혜경공인중개사',
    'irunda.co.kr',
  ],
  authors: [{ name: '이룬다부동산중개' }],
  creator: '이룬다부동산중개',
  publisher: '이룬다부동산중개',
  formatDetection: {
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: '울산 상가·아파트 전문 | 이룬다부동산중개',
    description:
      '100% 검증된 실매물과 안심 거래. 울산 상가·점포·아파트·오피스텔 지도 탐색, 실거래가 분석 및 1:1 간편 상담',
    url: 'https://irunda.co.kr',
    siteName: '이룬다부동산중개',
    locale: 'ko_KR',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: '이룬다부동산중개 - 울산 상가·아파트 전문',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '울산 상가·아파트 전문 | 이룬다부동산중개',
    description:
      '울산 전지역 상가, 점포, 아파트, 오피스텔 100% 현장 검증 실매물 및 실거래가 리포트',
    images: ['/og-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'RealEstateAgent',
      '@id': 'https://irunda.co.kr/#organization',
      name: '이룬다부동산중개',
      alternateName: ['이룬다 부동산', '이룬다공인중개', '이룬다공인중개사사무소'],
      url: 'https://irunda.co.kr',
      telephone: '+82-10-2772-1719',
      image: 'https://irunda.co.kr/og-image.png',
      logo: 'https://irunda.co.kr/icon.svg',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '화합로148번길 12 1층',
        addressLocality: '울산광역시 남구',
        addressRegion: '울산광역시',
        addressCountry: 'KR',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 35.5383,
        longitude: 129.3114,
      },
      areaServed: [
        { '@type': 'City', name: '울산광역시' },
        { '@type': 'AdministrativeArea', name: '남구' },
        { '@type': 'AdministrativeArea', name: '중구' },
        { '@type': 'AdministrativeArea', name: '북구' },
        { '@type': 'AdministrativeArea', name: '동구' },
        { '@type': 'AdministrativeArea', name: '울주군' },
      ],
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          opens: '09:00',
          closes: '19:00',
        },
      ],
      founder: {
        '@type': 'Person',
        name: '장혜경',
        jobTitle: '대표 공인중개사',
      },
      sameAs: ['https://open.kakao.com/o/sGpdIfki'],
    },
    {
      '@type': 'WebSite',
      '@id': 'https://irunda.co.kr/#website',
      url: 'https://irunda.co.kr',
      name: '이룬다부동산중개',
      inLanguage: 'ko-KR',
      publisher: {
        '@id': 'https://irunda.co.kr/#organization',
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: 'https://irunda.co.kr/map?q={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <Script src="https://cdn.tailwindcss.com" strategy="beforeInteractive" />
        <Script
          src={`https://dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_JS_KEY || '1b7e90b88ede13eb031b08a9b3071c60'}&autoload=false&libraries=services,clusterer`}
          strategy="beforeInteractive"
        />
      </head>
      <body className="flex flex-col min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-sky-500 selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Header />
        <main className="flex-grow">{children}</main>
        <Footer />
        <FloatingContactBar />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
