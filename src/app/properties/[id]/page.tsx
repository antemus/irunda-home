import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PropertyDetailClient from '@/components/PropertyDetailClient';
import { fetchPublicPropertyByIdServer } from '@/lib/publicListings';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const result = await fetchPublicPropertyByIdServer(id);

  if (!result || !result.isPublic) {
    return {
      title: '매물 상세 정보',
      description: '요청하신 매물 정보를 찾을 수 없거나 노출이 종료되었습니다.',
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const p = result.property;
  const title = p.public_title || '울산 추천 실매물';
  const cleanSnippet = (p.public_description || '').replace(/\s+/g, ' ').trim();
  const rawDesc = `${p.masked_address || '울산'} · ${p.price || '가격 문의'}${cleanSnippet ? ` · ${cleanSnippet}` : ''}`.trim();
  const description = rawDesc.length > 78 ? `${rawDesc.slice(0, 75).trimEnd()}...` : rawDesc;

  return {
    title,
    description,
    alternates: {
      canonical: `/properties/${id}`,
    },
    openGraph: {
      title: `${title} | 이룬다부동산중개`,
      description,
      url: `https://irunda.co.kr/properties/${id}`,
      images: ['/og-image.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | 이룬다부동산중개`,
      description,
      images: ['/og-image.png'],
    },
  };
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await fetchPublicPropertyByIdServer(id);
  if (!result || !result.isPublic || !result.property) {
    notFound();
  }
  const initialProperty = result.property;

  const jsonLd = initialProperty
    ? {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'RealEstateListing',
            name: initialProperty.public_title,
            description: initialProperty.public_description,
            url: `https://irunda.co.kr/properties/${id}`,
            datePosted: initialProperty.created_at,
            address: {
              '@type': 'PostalAddress',
              addressLocality: initialProperty.sigungu || '울산광역시 남구',
              addressRegion: initialProperty.sido || '울산광역시',
              streetAddress: initialProperty.masked_address,
              addressCountry: 'KR',
            },
            provider: {
              '@id': 'https://irunda.co.kr/#organization',
            },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: '홈',
                item: 'https://irunda.co.kr',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: '지도 매물 탐색',
                item: 'https://irunda.co.kr/map',
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: initialProperty.public_title || '매물 상세',
                item: `https://irunda.co.kr/properties/${id}`,
              },
            ],
          },
        ],
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
      <PropertyDetailClient id={id} initialProperty={initialProperty} />
    </>
  );
}
