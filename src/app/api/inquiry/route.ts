import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { validateInquiry } from '@/utils/inquiryValidation';

export const dynamic = 'force-dynamic';

const ALLOWED_INQUIRY_TYPES = new Set([
  'general',
  'property',
  'rent_in',
  'buy',
  'lease_out',
  'sell',
  '매수/임차 문의',
  '매도/임대 접수',
  '일반상담',
]);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return '***';
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

async function sendMobileNotification(inquiryData: {
  name: string;
  phone: string;
  message?: string | null;
  inquiry_type?: string;
  property_title?: string | null;
}) {
  const text = `🔔 [이룬다부동산 홈페이지 문의 접수]
- 성함: ${inquiryData.name}
- 연락처: ${inquiryData.phone}
- 문의유형: ${inquiryData.inquiry_type || '일반상담'}
- 대상매물: ${inquiryData.property_title || '일반상담/선택없음'}
- 메모/요청: ${inquiryData.message || '없음'}
- 접수일시: ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`;

  const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
  const telegramChatId = process.env.TELEGRAM_CHAT_ID;
  if (telegramToken && telegramChatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        console.error('Telegram API error status:', res.status);
      }
    } catch (e) {
      console.error('Telegram notification error:', e);
    }
  }

  const aligoApiKey = process.env.ALIGO_API_KEY;
  const aligoUserId = process.env.ALIGO_USER_ID;
  const targetPhone = process.env.NEXT_PUBLIC_CONTACT_PHONE || '010-2772-1719';

  if (aligoApiKey && aligoUserId) {
    try {
      const formData = new URLSearchParams();
      formData.append('key', aligoApiKey);
      formData.append('user_id', aligoUserId);
      formData.append('sender', '01027721719');
      formData.append('receiver', targetPhone.replace(/-/g, ''));
      formData.append(
        'msg',
        `[이룬다부동산 홈페이지 문의]\n성함: ${inquiryData.name}\n연락처: ${inquiryData.phone}\n매물: ${inquiryData.property_title || '일반상담'}`
      );

      const res = await fetch('https://apis.aligo.in/send/', {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        console.error('Aligo API error status:', res.status);
      }
    } catch (e) {
      console.error('Aligo SMS notification error:', e);
    }
  }
}

// 빠른 중복 접수 방지를 위한 인메모리 캐시 (최근 5분) & IP 레이트 리미트
const recentSubmissions = new Map<string, number>();
const ipRateLimitMap = new Map<string, number[]>();

function isIpRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  for (const [key, timestamps] of ipRateLimitMap.entries()) {
    const valid = timestamps.filter((t) => now - t < windowMs);
    if (valid.length === 0) ipRateLimitMap.delete(key);
    else ipRateLimitMap.set(key, valid);
  }
  const history = ipRateLimitMap.get(ip) || [];
  if (history.length >= 6) {
    return true;
  }
  ipRateLimitMap.set(ip, [...history, now]);
  return false;
}

function isRecentDuplicate(phone: string): boolean {
  const now = Date.now();
  for (const [key, timestamp] of recentSubmissions.entries()) {
    if (now - timestamp > 5 * 60 * 1000) {
      recentSubmissions.delete(key);
    }
  }
  const lastSubmitted = recentSubmissions.get(phone);
  return Boolean(lastSubmitted && now - lastSubmitted < 5 * 60 * 1000);
}

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const supabaseKey = serviceRoleKey || anonKey;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: '서버 설정이 올바르지 않습니다.' }, { status: 503 });
    }

    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    if (clientIp !== 'unknown' && isIpRateLimited(clientIp)) {
      return NextResponse.json(
        { error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 });
    }

    // 허니팟 필드 (봇 차단용, 정상 사용자에게는 비어 있음)
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({ success: true }, { status: 201 });
    }

    const { name, phone, message, inquiry_type, property_id, property_title } = body;

    if (message !== undefined && message !== null && typeof message !== 'string') {
      return NextResponse.json({ error: '문의 내용 형식이 올바르지 않습니다.' }, { status: 400 });
    }
    if (property_title !== undefined && property_title !== null && typeof property_title !== 'string') {
      return NextResponse.json({ error: '매물명 형식이 올바르지 않습니다.' }, { status: 400 });
    }
    if (property_id !== undefined && property_id !== null && property_id !== '' && (typeof property_id !== 'string' || !UUID_REGEX.test(property_id))) {
      return NextResponse.json({ error: '유효하지 않은 매물 식별자입니다.' }, { status: 400 });
    }

    const safePropertyTitle = typeof property_title === 'string' ? property_title.trim().slice(0, 150) : null;
    const safeMessage = typeof message === 'string' ? message.trim() : null;
    const safeInquiryType =
      typeof inquiry_type === 'string' && ALLOWED_INQUIRY_TYPES.has(inquiry_type)
        ? inquiry_type
        : 'general';

    const validation = validateInquiry(name, phone, safeMessage || undefined, safePropertyTitle || undefined);
    if (!validation.isValid) {
      return NextResponse.json({ error: validation.errorMessage || '입력값이 올바르지 않습니다.' }, { status: 400 });
    }

    const cleanName = validation.cleanName || String(name).trim();
    const cleanPhone = validation.cleanPhone || String(phone).trim();

    if (isRecentDuplicate(cleanPhone)) {
      console.log(`[중복 문의 차단] 연락처(${maskPhone(cleanPhone)}) 최근 접수 감지`);
      return NextResponse.json(
        {
          success: true,
          message: '이미 접수된 문의입니다. 담당자가 순차적으로 신속히 안내해 드리겠습니다.',
          duplicate: true,
        },
        { status: 200 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // DB 중복 검사는 service role key가 있을 때만 수행 (anon에는 SELECT 권한이 없음)
    if (serviceRoleKey) {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data: recentInquiries } = await supabase
        .from('public_inquiries')
        .select('id, created_at')
        .eq('phone', cleanPhone)
        .gte('created_at', fiveMinutesAgo)
        .limit(1);

      if (recentInquiries && recentInquiries.length > 0) {
        recentSubmissions.set(cleanPhone, Date.now());
        console.log(`[중복 문의 차단] 연락처(${maskPhone(cleanPhone)}) DB 중복 접수`);
        return NextResponse.json(
          {
            success: true,
            message: '이미 접수된 문의입니다. 담당자가 순차적으로 신속히 안내해 드리겠습니다.',
            duplicate: true,
          },
          { status: 200 }
        );
      }
    }

    const insertPayload = {
      name: cleanName,
      phone: cleanPhone,
      message: safeMessage || null,
      inquiry_type: safeInquiryType,
      property_id: property_id || null,
      property_title: safePropertyTitle || null,
      status: 'pending',
    };

    const { error } = await supabase.from('public_inquiries').insert([insertPayload]);

    if (error) {
      console.error('Supabase Inquiry Insert Error:', error);
      return NextResponse.json({ error: '문의 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });
    }

    // DB 저장 성공 후에만 중복 방지 캐시 기록
    recentSubmissions.set(cleanPhone, Date.now());

    await sendMobileNotification({
      name: cleanName,
      phone: cleanPhone,
      message: safeMessage,
      inquiry_type: safeInquiryType,
      property_title: safePropertyTitle,
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err) {
    console.error('API Inquiry Route Error:', err);
    return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
