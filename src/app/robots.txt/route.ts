import { NextRequest } from 'next/server';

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

export async function GET(req: NextRequest) {
  const baseUrl = resolveBaseUrl(req);
  const body = `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': String(Buffer.byteLength(body, 'utf8')),
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
