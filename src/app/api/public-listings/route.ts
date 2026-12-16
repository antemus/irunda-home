import { NextResponse } from 'next/server';
import { fetchPublicListingsServer } from '@/lib/publicListings';

export const revalidate = 120;

export async function GET() {
  try {
    const { items } = await fetchPublicListingsServer();
    return NextResponse.json(items, {
      headers: {
        'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    console.error('Public listings route error:', err);
    return NextResponse.json(
      { error: '매물 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
