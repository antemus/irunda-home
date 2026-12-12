import { NextRequest } from 'next/server';
import { fetchPublicListingIdsServer } from '@/lib/publicListings';

export const dynamic = 'force-dynamic';

function resolveBaseUrl(req: NextRequest): string {
  const rawHost =
    req.headers.get('x-forwarded-host') ||
    req.headers.get('host') ||
    'irunda.co.kr';
  const host = rawHost.split(',')[0].trim().split(':')[0].toLowerCase();

  if (host === 'www.irunda.co.kr') {
    return 'https://www.irunda.co.kr';
  }
  return 'https://irunda.co.kr';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatDateYmd(value?: string | Date | null, fallbackYmd?: string): string {
  const today = fallbackYmd || new Date().toISOString().slice(0, 10);
  if (!value) return today;
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return today;
  return date.toISOString().slice(0, 10);
}

async function fetchPublicIdsWithTimeout(timeoutMs = 2500) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<Array<{ id: string; created_at?: string }>>((resolve) => {
      timer = setTimeout(() => resolve([]), timeoutMs);
    });
    return await Promise.race([fetchPublicListingIdsServer(), timeoutPromise]);
  } catch {
    return [];
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const baseUrl = resolveBaseUrl(req);
  const todayYmd = new Date().toISOString().slice(0, 10);

  const staticEntries = [
    { loc: `${baseUrl}/`, lastmod: todayYmd, changefreq: 'daily', priority: '1.0' },
    { loc: `${baseUrl}/map`, lastmod: todayYmd, changefreq: 'daily', priority: '0.9' },
    { loc: `${baseUrl}/market/apt`, lastmod: todayYmd, changefreq: 'daily', priority: '0.9' },
    { loc: `${baseUrl}/submit`, lastmod: todayYmd, changefreq: 'monthly', priority: '0.7' },
    { loc: `${baseUrl}/about`, lastmod: todayYmd, changefreq: 'monthly', priority: '0.6' },
  ];

  const publicIds = await fetchPublicIdsWithTimeout(2500);
  const propertyEntries = publicIds.map((item) => ({
    loc: `${baseUrl}/properties/${item.id}`,
    lastmod: formatDateYmd(item.created_at, todayYmd),
    changefreq: 'weekly',
    priority: '0.8',
  }));

  const allEntries = [...staticEntries, ...propertyEntries];

  const urlBlocks = allEntries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${escapeXml(entry.changefreq)}</changefreq>
    <priority>${escapeXml(entry.priority)}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlBlocks}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Content-Length': String(Buffer.byteLength(xml, 'utf8')),
      'Cache-Control': 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
