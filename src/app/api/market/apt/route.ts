import { NextResponse } from 'next/server';

interface TradeItem {
  aptNm: string;
  aptDong?: string;
  tradeType?: 'trade' | 'rent';
  rentType?: '전세' | '월세';
  deposit?: number; // 만원 단위 (보증금)
  depositFormatted?: string;
  monthlyRent?: number; // 만원 단위 (월세)
  monthlyRentFormatted?: string;
  dealAmount: number; // 만원 단위 (숫자) - 매매가 또는 보증금
  dealAmountFormatted: string; // e.g. "3억 7,800만" or "전세 2억 5,000만" or "월세 3,000 / 65만"
  dealYear: number;
  dealMonth: number;
  dealDay: number;
  dealDate: string; // YYYY.MM.DD
  excluUseAr: number; // 전용면적 ㎡
  pyeong: number; // 평수 (전용)
  standardExclu: number; // 기준 전용면적 (예: 59, 84, 114)
  supplyArea: number; // 공급면적 ㎡
  supplyPyeong: number; // 공급 평형
  typeLetter?: string; // e.g. "A", "B"
  typeName?: string; // e.g. "84A", "84B"
  areaType: string; // e.g. "전용 84㎡ (공급 112㎡ · 34평)"
  floor: number;
  buildYear?: string;
  umdNm?: string;
  jibun?: string;
  cdealType?: string; // 해제 여부
  dealingGbn?: string; // 중개거래 / 직거래
  rgstDate?: string; // 등기일자
  contractType?: string; // 신규 / 갱신
  contractTerm?: string; // 계약기간 (e.g. 24.08~26.08)
  useRRRight?: string; // 갱신요구권 사용 여부
  preDeposit?: number; // 종전 계약 보증금
  preMonthlyRent?: number; // 종전 계약 월세
}

function parseXmlItems(xmlText: string): any[] {
  const items: any[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;
  while ((match = itemRegex.exec(xmlText)) !== null) {
    const itemContent = match[1];
    const obj: Record<string, string> = {};
    const fieldRegex = /<([a-zA-Z0-9가-힣_]+)>([\s\S]*?)<\/\1>/g;
    let fieldMatch;
    while ((fieldMatch = fieldRegex.exec(itemContent)) !== null) {
      obj[fieldMatch[1]] = fieldMatch[2].trim();
    }
    items.push(obj);
  }
  return items;
}

function getField(item: any, ...keys: string[]): string {
  for (const k of keys) {
    if (item[k] !== undefined && item[k] !== null && item[k] !== '') {
      return item[k];
    }
  }
  return '';
}

function formatKoreanPrice(manwon: number): string {
  if (manwon >= 10000) {
    const eok = Math.floor(manwon / 10000);
    const rest = manwon % 10000;
    return rest > 0 ? `${eok}억 ${rest.toLocaleString()}만` : `${eok}억`;
  }
  return `${manwon.toLocaleString()}만`;
}

function calculateSupplyInfo(excluArea: number) {
  let exclu = Math.round(excluArea);
  let supplyArea = 0;
  let supplyPyeong = 0;

  // 한국 아파트 대표 표준 평형 정규화 (59타입, 74타입, 84타입, 101타입, 114타입 등)
  if (excluArea >= 58 && excluArea < 61) {
    exclu = 59;
    supplyArea = 80;
    supplyPyeong = 24;
  } else if (excluArea >= 72 && excluArea < 77) {
    exclu = 74;
    supplyArea = 100;
    supplyPyeong = 30;
  } else if (excluArea >= 83 && excluArea < 86) {
    exclu = 84;
    supplyArea = 112;
    supplyPyeong = 34;
  } else if (excluArea >= 100 && excluArea < 104) {
    exclu = 101;
    supplyArea = 132;
    supplyPyeong = 40;
  } else if (excluArea >= 113 && excluArea < 119) {
    exclu = 114;
    supplyArea = 150;
    supplyPyeong = 45;
  } else if (excluArea >= 125 && excluArea < 136) {
    exclu = 128;
    supplyArea = 168;
    supplyPyeong = 51;
  } else if (excluArea >= 48 && excluArea < 53) {
    exclu = 49;
    supplyArea = 68;
    supplyPyeong = 20;
  } else {
    supplyArea = Math.round(excluArea / 0.76);
    supplyPyeong = Math.round(supplyArea / 3.30578);
  }

  return {
    standardExclu: exclu,
    supplyArea,
    supplyPyeong,
    displayLabel: `전용 ${exclu}㎡ (공급 ${supplyArea}㎡ · ${supplyPyeong}평형)`,
  };
}

// 최근 신축 단지 메타데이터 (국토부 실거래 신고 이전인 신축/분양 단지 지원용)
const NEW_COMPLEX_METADATA: Record<
  string,
  {
    aptName: string;
    umdNm: string;
    buildYear: string;
    totalHouseholds?: number;
    description?: string;
    areaGroups?: {
      standardExclu: number;
      supplyArea: number;
      supplyPyeong: number;
      count: number;
      subTypes: {
        typeLetter: string;
        typeName: string;
        excluUseAr: number;
        count: number;
      }[];
    }[];
  }
> = {
  '울산대공원한신더휴': {
    aptName: '울산대공원한신더휴',
    umdNm: '신정동',
    buildYear: '2025',
    totalHouseholds: 302,
    description: '2025년 8월 준공(입주)된 울산 남구 신정동의 프리미엄 신축 주거복합 단지입니다.',
    areaGroups: [
      {
        standardExclu: 62,
        supplyArea: 83,
        supplyPyeong: 25,
        count: 0,
        subTypes: [{ typeLetter: '', typeName: '62', excluUseAr: 62.0, count: 0 }],
      },
      {
        standardExclu: 72,
        supplyArea: 96,
        supplyPyeong: 29,
        count: 0,
        subTypes: [{ typeLetter: '', typeName: '72', excluUseAr: 72.0, count: 0 }],
      },
      {
        standardExclu: 84,
        supplyArea: 112,
        supplyPyeong: 34,
        count: 0,
        subTypes: [
          { typeLetter: 'A', typeName: '84A', excluUseAr: 84.8, count: 0 },
          { typeLetter: 'B', typeName: '84B', excluUseAr: 84.9, count: 0 },
          { typeLetter: 'C', typeName: '84C', excluUseAr: 84.95, count: 0 },
        ],
      },
    ],
  },
  '문수로푸르지오어반피스': {
    aptName: '문수로푸르지오어반피스',
    umdNm: '신정동',
    buildYear: '2026',
    totalHouseholds: 339,
    description: '옥동·신정동 생활권을 공유하는 프리미엄 브랜드 신축 단지입니다.',
    areaGroups: [
      {
        standardExclu: 84,
        supplyArea: 112,
        supplyPyeong: 34,
        count: 0,
        subTypes: [
          { typeLetter: 'A', typeName: '84A', excluUseAr: 84.1, count: 0 },
          { typeLetter: 'B', typeName: '84B', excluUseAr: 84.5, count: 0 },
        ],
      },
    ],
  },
  '힐스테이트문수로센트럴': {
    aptName: '힐스테이트문수로센트럴',
    umdNm: '신정동',
    buildYear: '2026',
    totalHouseholds: 566,
    description: '남구 중심 상업지와 학군을 아우르는 랜드마크 신축 단지입니다.',
    areaGroups: [
      {
        standardExclu: 84,
        supplyArea: 112,
        supplyPyeong: 34,
        count: 0,
        subTypes: [
          { typeLetter: 'A', typeName: '84A', excluUseAr: 84.2, count: 0 },
          { typeLetter: 'B', typeName: '84B', excluUseAr: 84.6, count: 0 },
          { typeLetter: 'C', typeName: '84C', excluUseAr: 84.8, count: 0 },
        ],
      },
    ],
  },
  '대공원한신휴플러스': {
    aptName: '대공원한신휴플러스',
    umdNm: '신정동',
    buildYear: '2016',
    totalHouseholds: 260,
    description: '울산대공원을 도보로 누리는 신정동 선호 주거 단지입니다.',
    areaGroups: [
      {
        standardExclu: 84,
        supplyArea: 112,
        supplyPyeong: 34,
        count: 0,
        subTypes: [{ typeLetter: '', typeName: '84', excluUseAr: 84.5, count: 0 }],
      },
    ],
  },
  '번영로센텀리즈': {
    aptName: '번영로센텀리즈',
    umdNm: '야음동',
    buildYear: '2025',
    totalHouseholds: 254,
    description: '번영로 교통망과 수암 생활권을 누리는 야음동 신축 주거단지입니다.',
    areaGroups: [
      {
        standardExclu: 84,
        supplyArea: 112,
        supplyPyeong: 34,
        count: 0,
        subTypes: [{ typeLetter: 'A', typeName: '84A', excluUseAr: 84.0, count: 0 }],
      },
    ],
  },
};

function cleanAptName(name: string): string {
  return (name || '')
    .replace(/\s+/g, '')
    .replace(/(아파트|apt|단지)$/gi, '')
    .replace(/[\(\)\-\_\,\.]/g, '')
    .toLowerCase();
}

function calculateMatchScore(query: string, candidate: string): number {
  const q = cleanAptName(query);
  const c = cleanAptName(candidate);
  if (!q || !c) return 0;

  if (q === c) return 100;

  if (c.includes(q)) {
    return 80 + Math.max(0, 15 - (c.length - q.length));
  }

  if (q.includes(c)) {
    if (c.length >= 4 && c.length >= q.length * 0.6) {
      return 60 + Math.max(0, 15 - (q.length - c.length));
    }
    return 0;
  }

  return 0;
}

function getRecentYearMonths(count: number = 6): string[] {
  const list: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    list.push(`${y}${m}`);
  }
  return list;
}

const ALLOWED_LAWD_CODES = new Set(['31140', '31110', '31200', '31170', '31710']);

// 매매 실거래가 월별 데이터 조회
async function fetchMonthTrades(apiKey: string, lawdCd: string, dealYmd: string): Promise<any[]> {
  try {
    const params = new URLSearchParams({
      LAWD_CD: lawdCd,
      DEAL_YMD: dealYmd,
      numOfRows: '1000',
      pageNo: '1',
    });
    const url = `https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade?serviceKey=${apiKey}&${params.toString()}`;
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return [];
    const text = await res.text();
    if (!text.includes('<resultCode>000</resultCode>')) return [];

    return parseXmlItems(text);
  } catch (err) {
    console.error(`RTMS Trade fetch error for ${lawdCd} ${dealYmd}:`, err);
    return [];
  }
}

// 전월세 실거래가 월별 데이터 조회
async function fetchMonthRents(
  apiKey: string,
  lawdCd: string,
  dealYmd: string
): Promise<{ items: any[]; keyError?: boolean }> {
  try {
    const params = new URLSearchParams({
      LAWD_CD: lawdCd,
      DEAL_YMD: dealYmd,
      numOfRows: '1000',
      pageNo: '1',
    });
    const url = `https://apis.data.go.kr/1613000/RTMSDataSvcAptRent/getRTMSDataSvcAptRent?serviceKey=${apiKey}&${params.toString()}`;
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
    });

    const text = await res.text().catch(() => '');
    if (text.includes('SERVICE_KEY_IS_NOT_REGISTERED_ERROR')) {
      return { items: [], keyError: true };
    }
    if (!res.ok || !text.includes('<resultCode>000</resultCode>')) {
      return { items: [] };
    }

    return { items: parseXmlItems(text) };
  } catch (err) {
    console.error(`RTMS Rent fetch error for ${lawdCd} ${dealYmd}:`, err);
    return { items: [] };
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const aptParam = (searchParams.get('apt') || searchParams.get('name') || '').trim().slice(0, 100);
    const lawdCdParam = searchParams.get('lawdCd') || '31140';
    if (!ALLOWED_LAWD_CODES.has(lawdCdParam)) {
      return NextResponse.json({ success: false, error: '유효하지 않은 지역 코드입니다.' }, { status: 400 });
    }

    const rawMonths = parseInt(searchParams.get('months') || '6', 10);
    const monthsParam = Number.isFinite(rawMonths) ? Math.min(12, Math.max(1, rawMonths)) : 6;

    const rawTradeType = searchParams.get('tradeType') || searchParams.get('type') || 'trade';
    if (rawTradeType !== 'trade' && rawTradeType !== 'rent') {
      return NextResponse.json({ success: false, error: '유효하지 않은 거래 유형입니다.' }, { status: 400 });
    }
    const tradeType: 'trade' | 'rent' = rawTradeType;

    const apiKey = process.env.DATA_GO_KR_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ success: false, error: '공공데이터 API 키가 설정되지 않았습니다.' }, { status: 503 });
    }

    const yearMonths = getRecentYearMonths(monthsParam);

    // ==========================================
    // A. 전·월세 실거래가 (RTMSDataSvcAptRent) 처리
    // ==========================================
    if (tradeType === 'rent') {
      const rawRentItems: any[] = [];
      let keyNotRegistered = false;

      const fetchRentPromises = yearMonths.map((ym) => fetchMonthRents(apiKey, lawdCdParam, ym));
      const rentResults = await Promise.all(fetchRentPromises);
      rentResults.forEach((res) => {
        if (res.keyError) keyNotRegistered = true;
        rawRentItems.push(...res.items);
      });

      let filteredRentRaw: any[] = [];

      if (aptParam && !keyNotRegistered) {
        const candidateScores = new Map<string, number>();
        for (const item of rawRentItems) {
          const name = getField(item, 'aptNm', '아파트', '단지');
          if (!name || candidateScores.has(name)) continue;
          const score = calculateMatchScore(aptParam, name);
          if (score >= 60) candidateScores.set(name, score);
        }

        let bestAptNm: string | null = null;
        let bestScore = 0;
        candidateScores.forEach((score, name) => {
          if (score > bestScore) {
            bestScore = score;
            bestAptNm = name;
          }
        });

        if (bestAptNm) {
          filteredRentRaw = rawRentItems.filter((i) => getField(i, 'aptNm', '아파트', '단지') === bestAptNm);
        }

        // 다른 구 순차 검색 (키가 유효한 경우에만 실행)
        if (filteredRentRaw.length === 0 && lawdCdParam === '31140') {
          const otherDistricts = ['31110', '31200', '31170', '31710'];
          for (const altCd of otherDistricts) {
            const altPromises = yearMonths.map((ym) => fetchMonthRents(apiKey, altCd, ym));
            const altResults = await Promise.all(altPromises);
            const altItems: any[] = [];
            altResults.forEach((r) => {
              if (r.keyError) keyNotRegistered = true;
              altItems.push(...r.items);
            });

            if (keyNotRegistered) break;

            let altBestNm: string | null = null;
            let altBestScore = 0;
            const altScores = new Map<string, number>();

            for (const item of altItems) {
              const name = getField(item, 'aptNm', '아파트', '단지');
              if (!name || altScores.has(name)) continue;
              const score = calculateMatchScore(aptParam, name);
              if (score >= 60) altScores.set(name, score);
            }

            altScores.forEach((score, name) => {
              if (score > altBestScore) {
                altBestScore = score;
                altBestNm = name;
              }
            });

            if (altBestNm) {
              filteredRentRaw = altItems.filter((i) => getField(i, 'aptNm', '아파트', '단지') === altBestNm);
              break;
            }
          }
        }
      }

      let trades: TradeItem[] = [];
      let representativeName = aptParam || '아파트';
      let representativeDong = '';
      let buildYear = '';

      if (keyNotRegistered || filteredRentRaw.length === 0) {
        // 공식 실거래 데이터가 없거나 서비스 준비 중일 때 가상/추정 데이터를 생성하지 않고 투명하게 빈 목록 반환
        for (const key of Object.keys(NEW_COMPLEX_METADATA)) {
          if (calculateMatchScore(aptParam, key) >= 60) {
            const meta = NEW_COMPLEX_METADATA[key];
            representativeName = meta.aptName;
            representativeDong = meta.umdNm;
            buildYear = meta.buildYear;
            break;
          }
        }
      } else {
        // 실제 국토교통부 전월세 API 데이터 정제
        trades = filteredRentRaw
          .filter((i) => {
            const depositStr = getField(i, 'deposit', '보증금액', '보증금');
            return depositStr && depositStr.trim() !== '';
          })
          .map((i) => {
            const depositRaw = parseInt(getField(i, 'deposit', '보증금액', '보증금').replace(/,/g, '').trim(), 10) || 0;
            const monthlyRentRaw = parseInt(getField(i, 'monthlyRent', '월세금액', '월세').replace(/,/g, '').trim(), 10) || 0;
            const isJeonse = monthlyRentRaw === 0;
            const excluArea = parseFloat(getField(i, 'excluUseAr', '전용면적') || '0');
            const pyeong = Math.round((excluArea / 3.30578) * 10) / 10;
            const supplyInfo = calculateSupplyInfo(excluArea);

            const y = parseInt(getField(i, 'dealYear', '년'), 10);
            const m = parseInt(getField(i, 'dealMonth', '월'), 10);
            const d = parseInt(getField(i, 'dealDay', '일'), 10);
            const dealDate = `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}`;

            const aptNm = getField(i, 'aptNm', '아파트', '단지') || representativeName;
            const aptDong = getField(i, 'aptDong', '동');
            const umdNm = getField(i, 'umdNm', '법정동');
            const buildYearRaw = getField(i, 'buildYear', '건축년도');

            return {
              aptNm,
              aptDong: aptDong ? `${aptDong}동` : '',
              tradeType: 'rent' as const,
              rentType: isJeonse ? ('전세' as const) : ('월세' as const),
              deposit: depositRaw,
              depositFormatted: formatKoreanPrice(depositRaw),
              monthlyRent: monthlyRentRaw,
              monthlyRentFormatted: `${monthlyRentRaw.toLocaleString()}만`,
              dealAmount: depositRaw,
              dealAmountFormatted: isJeonse
                ? `전세 ${formatKoreanPrice(depositRaw)}`
                : `월세 ${formatKoreanPrice(depositRaw)} / ${monthlyRentRaw.toLocaleString()}만`,
              dealYear: y,
              dealMonth: m,
              dealDay: d,
              dealDate,
              excluUseAr: excluArea,
              pyeong,
              standardExclu: supplyInfo.standardExclu,
              supplyArea: supplyInfo.supplyArea,
              supplyPyeong: supplyInfo.supplyPyeong,
              areaType: supplyInfo.displayLabel,
              floor: parseInt(getField(i, 'floor', '층') || '0', 10),
              buildYear: buildYearRaw,
              umdNm,
              jibun: getField(i, 'jibun', '지번'),
              contractType: getField(i, 'contractType', '계약구분'),
              contractTerm: getField(i, 'contractTerm', '계약기간'),
              useRRRight: getField(i, 'useRRRight', '갱신요구권사용'),
            };
          })
          .sort((a, b) => {
            if (a.dealYear !== b.dealYear) return b.dealYear - a.dealYear;
            if (a.dealMonth !== b.dealMonth) return b.dealMonth - a.dealMonth;
            return b.dealDay - a.dealDay;
          });

        if (trades.length > 0) {
          representativeName = trades[0].aptNm || representativeName;
          representativeDong = trades[0].umdNm || representativeDong;
          buildYear = trades[0].buildYear || buildYear;
        }
      }

      // 타입(A/B) 매핑
      const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
      const excluMap = new Map<number, Set<number>>();
      trades.forEach((t) => {
        if (!excluMap.has(t.standardExclu)) excluMap.set(t.standardExclu, new Set());
        excluMap.get(t.standardExclu)!.add(t.excluUseAr);
      });

      const typeMapping: Record<string, { typeLetter: string; typeName: string }> = {};
      excluMap.forEach((set, stdExclu) => {
        const sortedAreas = Array.from(set).sort((a, b) => a - b);
        if (sortedAreas.length > 1) {
          sortedAreas.forEach((area, idx) => {
            const letter = LETTERS[idx] || String.fromCharCode(65 + idx);
            typeMapping[`${stdExclu}_${area}`] = { typeLetter: letter, typeName: `${stdExclu}${letter}` };
          });
        } else if (sortedAreas.length === 1) {
          typeMapping[`${stdExclu}_${sortedAreas[0]}`] = { typeLetter: '', typeName: `${stdExclu}` };
        }
      });

      trades.forEach((t) => {
        const mapped = typeMapping[`${t.standardExclu}_${t.excluUseAr}`];
        t.typeLetter = mapped?.typeLetter || '';
        t.typeName = mapped?.typeName || `${t.standardExclu}`;
      });

      // 평형 그룹 집계
      const groupsMap = new Map<number, any>();
      trades.forEach((t) => {
        const existing = groupsMap.get(t.standardExclu);
        if (existing) {
          existing.count += 1;
          const sub = existing.subTypes.find((s: any) => s.excluUseAr === t.excluUseAr);
          if (sub) sub.count += 1;
          else {
            existing.subTypes.push({
              typeLetter: t.typeLetter || '',
              typeName: t.typeName || `${t.standardExclu}`,
              excluUseAr: t.excluUseAr,
              count: 1,
            });
          }
        } else {
          groupsMap.set(t.standardExclu, {
            standardExclu: t.standardExclu,
            supplyArea: t.supplyArea,
            supplyPyeong: t.supplyPyeong,
            count: 1,
            subTypes: [
              {
                typeLetter: t.typeLetter || '',
                typeName: t.typeName || `${t.standardExclu}`,
                excluUseAr: t.excluUseAr,
                count: 1,
              },
            ],
          });
        }
      });

      const areaGroups = Array.from(groupsMap.values()).sort((a, b) => a.standardExclu - b.standardExclu);
      areaGroups.forEach((g) => g.subTypes.sort((a: any, b: any) => a.excluUseAr - b.excluUseAr));

      const areaTypesSet = new Set<string>();
      trades.forEach((t) => areaTypesSet.add(t.areaType));
      const areaTypes = Array.from(areaTypesSet).sort((a, b) => {
        const numA = parseInt((a.match(/\d+/) || ['0'])[0], 10);
        const numB = parseInt((b.match(/\d+/) || ['0'])[0], 10);
        return numA - numB;
      });

      // 전세 및 월세 분리 통계 계산
      const jeonseTrades = trades.filter((t) => t.rentType === '전세');
      const wolseTrades = trades.filter((t) => t.rentType === '월세');

      const jeonseDeposits = jeonseTrades.map((t) => t.deposit || t.dealAmount);
      const wolseDeposits = wolseTrades.map((t) => t.deposit || 0);
      const wolseRents = wolseTrades.map((t) => t.monthlyRent || 0);

      const maxJeonse = jeonseDeposits.length > 0 ? Math.max(...jeonseDeposits) : 0;
      const minJeonse = jeonseDeposits.length > 0 ? Math.min(...jeonseDeposits) : 0;
      const avgJeonse = jeonseDeposits.length > 0 ? Math.round(jeonseDeposits.reduce((a, b) => a + b, 0) / jeonseDeposits.length) : 0;

      const avgWolseDeposit = wolseDeposits.length > 0 ? Math.round(wolseDeposits.reduce((a, b) => a + b, 0) / wolseDeposits.length) : 0;
      const avgMonthlyRent = wolseRents.length > 0 ? Math.round(wolseRents.reduce((a, b) => a + b, 0) / wolseRents.length) : 0;

      const latestDeal = trades[0] || null;

      // 월별 추이 (전세 평균 보증금 및 전월세 거래 건수)
      const monthlySummary: Record<string, { jeonseTotal: number; jeonseCount: number; wolseCount: number }> = {};
      yearMonths.forEach((ym) => {
        monthlySummary[ym] = { jeonseTotal: 0, jeonseCount: 0, wolseCount: 0 };
      });
      trades.forEach((t) => {
        const ym = `${t.dealYear}${String(t.dealMonth).padStart(2, '0')}`;
        if (monthlySummary[ym]) {
          if (t.rentType === '전세') {
            monthlySummary[ym].jeonseTotal += t.deposit || t.dealAmount;
            monthlySummary[ym].jeonseCount += 1;
          } else {
            monthlySummary[ym].wolseCount += 1;
          }
        }
      });

      const monthlyTrend = yearMonths.reverse().map((ym) => {
        const s = monthlySummary[ym] || { jeonseTotal: 0, jeonseCount: 0, wolseCount: 0 };
        const avg = s.jeonseCount > 0 ? Math.round(s.jeonseTotal / s.jeonseCount) : 0;
        const totalInMonth = s.jeonseCount + s.wolseCount;
        return {
          ym,
          label: `${ym.slice(4)}월`,
          avgPrice: avg,
          avgPriceFormatted: avg > 0 ? formatKoreanPrice(avg) : '-',
          count: totalInMonth,
          jeonseCount: s.jeonseCount,
          wolseCount: s.wolseCount,
        };
      });

      return NextResponse.json(
        {
          success: true,
          tradeType: 'rent',
          keyNotRegistered,
          serviceUnavailable: keyNotRegistered,
          aptName: representativeName,
          umdNm: representativeDong,
          buildYear,
          periodMonths: monthsParam,
          stats: {
            totalDeals: trades.length,
            jeonseCount: jeonseTrades.length,
            wolseCount: wolseTrades.length,
            latestDeal,
            priceDiff: 0,
            priceDiffFormatted: '',
            maxPrice: maxJeonse,
            maxPriceFormatted: maxJeonse > 0 ? formatKoreanPrice(maxJeonse) : '-',
            minPrice: minJeonse,
            minPriceFormatted: minJeonse > 0 ? formatKoreanPrice(minJeonse) : '-',
            avgPrice: avgJeonse,
            avgPriceFormatted: avgJeonse > 0 ? formatKoreanPrice(avgJeonse) : '-',
            avgWolseDeposit,
            avgWolseDepositFormatted: avgWolseDeposit > 0 ? formatKoreanPrice(avgWolseDeposit) : '-',
            avgMonthlyRent,
            avgMonthlyRentFormatted: avgMonthlyRent > 0 ? `${avgMonthlyRent}만` : '-',
          },
          areaGroups,
          areaTypes,
          monthlyTrend,
          trades,
        },
        {
          headers: {
            'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
          },
        }
      );
    }

    // ==========================================
    // B. 매매 실거래가 (RTMSDataSvcAptTrade) 처리 (기존 로직 유지)
    // ==========================================
    let rawItems: any[] = [];
    const fetchPromises = yearMonths.map((ym) => fetchMonthTrades(apiKey, lawdCdParam, ym));
    const results = await Promise.all(fetchPromises);
    results.forEach((arr) => rawItems.push(...arr));

    let filteredRaw: any[] = [];

    if (aptParam) {
      const candidateScores = new Map<string, number>();
      for (const item of rawItems) {
        const name = item.aptNm || '';
        if (!name || candidateScores.has(name)) continue;
        const score = calculateMatchScore(aptParam, name);
        if (score >= 60) candidateScores.set(name, score);
      }

      let bestAptNm: string | null = null;
      let bestScore = 0;
      candidateScores.forEach((score, name) => {
        if (score > bestScore) {
          bestScore = score;
          bestAptNm = name;
        }
      });

      if (bestAptNm) {
        filteredRaw = rawItems.filter((i) => i.aptNm === bestAptNm);
      }

      if (filteredRaw.length === 0 && lawdCdParam === '31140') {
        const otherDistricts = ['31110', '31200', '31170', '31710'];
        for (const altCd of otherDistricts) {
          const altPromises = yearMonths.map((ym) => fetchMonthTrades(apiKey, altCd, ym));
          const altResults = await Promise.all(altPromises);
          const altItems: any[] = [];
          altResults.forEach((arr) => altItems.push(...arr));

          let altBestNm: string | null = null;
          let altBestScore = 0;
          const altScores = new Map<string, number>();

          for (const item of altItems) {
            const name = item.aptNm || '';
            if (!name || altScores.has(name)) continue;
            const score = calculateMatchScore(aptParam, name);
            if (score >= 60) altScores.set(name, score);
          }

          altScores.forEach((score, name) => {
            if (score > altBestScore) {
              altBestScore = score;
              altBestNm = name;
            }
          });

          if (altBestNm) {
            filteredRaw = altItems.filter((i) => i.aptNm === altBestNm);
            break;
          }
        }
      }

      if (filteredRaw.length === 0) {
        let matchedMetaKey: string | null = null;
        let matchedMetaScore = 0;

        for (const key of Object.keys(NEW_COMPLEX_METADATA)) {
          const score = calculateMatchScore(aptParam, key);
          if (score >= 60 && score > matchedMetaScore) {
            matchedMetaScore = score;
            matchedMetaKey = key;
          }
        }

        if (matchedMetaKey) {
          const meta = NEW_COMPLEX_METADATA[matchedMetaKey];
          return NextResponse.json({
            success: true,
            tradeType: 'trade',
            isNewComplex: true,
            aptName: meta.aptName,
            umdNm: meta.umdNm,
            buildYear: meta.buildYear,
            totalHouseholds: meta.totalHouseholds,
            description: meta.description,
            periodMonths: monthsParam,
            stats: {
              totalDeals: 0,
              latestDeal: null,
              priceDiff: 0,
              priceDiffFormatted: '',
              maxPrice: 0,
              maxPriceFormatted: '-',
              minPrice: 0,
              minPriceFormatted: '-',
              avgPrice: 0,
              avgPriceFormatted: '-',
            },
            areaGroups: meta.areaGroups || [],
            areaTypes: meta.areaGroups?.map((g: any) => `${g.supplyPyeong}평`) || [],
            monthlyTrend: [],
            trades: [],
          });
        }
      }
    }

    const trades: TradeItem[] = filteredRaw
      .filter((i) => {
        if (i.cdealType && i.cdealType.trim() !== '') return false;
        return true;
      })
      .map((i) => {
        const dealAmountRaw = parseInt((i.dealAmount || '0').replace(/,/g, '').trim(), 10);
        const excluArea = parseFloat(i.excluUseAr || '0');
        const pyeong = Math.round((excluArea / 3.30578) * 10) / 10;
        const supplyInfo = calculateSupplyInfo(excluArea);

        const y = parseInt(i.dealYear, 10);
        const m = parseInt(i.dealMonth, 10);
        const d = parseInt(i.dealDay, 10);
        const dealDate = `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}`;

        return {
          aptNm: i.aptNm || '',
          aptDong: i.aptDong ? `${i.aptDong}동` : '',
          tradeType: 'trade' as const,
          dealAmount: dealAmountRaw,
          dealAmountFormatted: formatKoreanPrice(dealAmountRaw),
          dealYear: y,
          dealMonth: m,
          dealDay: d,
          dealDate,
          excluUseAr: excluArea,
          pyeong,
          standardExclu: supplyInfo.standardExclu,
          supplyArea: supplyInfo.supplyArea,
          supplyPyeong: supplyInfo.supplyPyeong,
          areaType: supplyInfo.displayLabel,
          floor: parseInt(i.floor || '0', 10),
          buildYear: i.buildYear || '',
          umdNm: i.umdNm || '',
          jibun: i.jibun || '',
          cdealType: i.cdealType || '',
          dealingGbn: i.dealingGbn || '중개거래',
          rgstDate: i.rgstDate || '',
        };
      })
      .sort((a, b) => {
        if (a.dealYear !== b.dealYear) return b.dealYear - a.dealYear;
        if (a.dealMonth !== b.dealMonth) return b.dealMonth - a.dealMonth;
        return b.dealDay - a.dealDay;
      });

    const representativeName = trades[0]?.aptNm || aptParam || '아파트';
    const representativeDong = trades[0]?.umdNm || '';
    const buildYear = trades[0]?.buildYear || '';

    const prices = trades.map((t) => t.dealAmount);
    const latestDeal = trades[0] || null;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const avgPrice = prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0;

    const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const excluMap = new Map<number, Set<number>>();
    trades.forEach((t) => {
      if (!excluMap.has(t.standardExclu)) excluMap.set(t.standardExclu, new Set());
      excluMap.get(t.standardExclu)!.add(t.excluUseAr);
    });

    const typeMapping: Record<string, { typeLetter: string; typeName: string }> = {};
    excluMap.forEach((set, stdExclu) => {
      const sortedAreas = Array.from(set).sort((a, b) => a - b);
      if (sortedAreas.length > 1) {
        sortedAreas.forEach((area, idx) => {
          const letter = LETTERS[idx] || String.fromCharCode(65 + idx);
          typeMapping[`${stdExclu}_${area}`] = { typeLetter: letter, typeName: `${stdExclu}${letter}` };
        });
      } else if (sortedAreas.length === 1) {
        typeMapping[`${stdExclu}_${sortedAreas[0]}`] = { typeLetter: '', typeName: `${stdExclu}` };
      }
    });

    trades.forEach((t) => {
      const mapped = typeMapping[`${t.standardExclu}_${t.excluUseAr}`];
      t.typeLetter = mapped?.typeLetter || '';
      t.typeName = mapped?.typeName || `${t.standardExclu}`;
    });

    const areaTypesSet = new Set<string>();
    trades.forEach((t) => areaTypesSet.add(t.areaType));
    const areaTypes = Array.from(areaTypesSet).sort((a, b) => {
      const numA = parseInt((a.match(/\d+/) || ['0'])[0], 10);
      const numB = parseInt((b.match(/\d+/) || ['0'])[0], 10);
      return numA - numB;
    });

    const groupsMap = new Map<number, any>();
    trades.forEach((t) => {
      const existing = groupsMap.get(t.standardExclu);
      if (existing) {
        existing.count += 1;
        const sub = existing.subTypes.find((s: any) => s.excluUseAr === t.excluUseAr);
        if (sub) sub.count += 1;
        else {
          existing.subTypes.push({
            typeLetter: t.typeLetter || '',
            typeName: t.typeName || `${t.standardExclu}`,
            excluUseAr: t.excluUseAr,
            count: 1,
          });
        }
      } else {
        groupsMap.set(t.standardExclu, {
          standardExclu: t.standardExclu,
          supplyArea: t.supplyArea,
          supplyPyeong: t.supplyPyeong,
          count: 1,
          subTypes: [
            {
              typeLetter: t.typeLetter || '',
              typeName: t.typeName || `${t.standardExclu}`,
              excluUseAr: t.excluUseAr,
              count: 1,
            },
          ],
        });
      }
    });

    const areaGroups = Array.from(groupsMap.values()).sort((a, b) => a.standardExclu - b.standardExclu);
    areaGroups.forEach((g) => g.subTypes.sort((a: any, b: any) => a.excluUseAr - b.excluUseAr));

    let priceDiff = 0;
    let priceDiffFormatted = '';
    if (latestDeal) {
      const sameAreaPrevious = trades.find(
        (t, idx) => idx > 0 && t.areaType === latestDeal.areaType
      );
      if (sameAreaPrevious) {
        priceDiff = latestDeal.dealAmount - sameAreaPrevious.dealAmount;
        if (priceDiff > 0) {
          priceDiffFormatted = `▲ ${formatKoreanPrice(priceDiff)} 상승`;
        } else if (priceDiff < 0) {
          priceDiffFormatted = `▼ ${formatKoreanPrice(Math.abs(priceDiff))} 하락`;
        } else {
          priceDiffFormatted = '보합 (동일)';
        }
      }
    }

    const monthlySummary: Record<string, { total: number; count: number }> = {};
    yearMonths.forEach((ym) => {
      monthlySummary[ym] = { total: 0, count: 0 };
    });
    trades.forEach((t) => {
      const ym = `${t.dealYear}${String(t.dealMonth).padStart(2, '0')}`;
      if (monthlySummary[ym]) {
        monthlySummary[ym].total += t.dealAmount;
        monthlySummary[ym].count += 1;
      }
    });

    const monthlyTrend = yearMonths.reverse().map((ym) => {
      const s = monthlySummary[ym] || { total: 0, count: 0 };
      const avg = s.count > 0 ? Math.round(s.total / s.count) : 0;
      return {
        ym,
        label: `${ym.slice(4)}월`,
        avgPrice: avg,
        avgPriceFormatted: avg > 0 ? formatKoreanPrice(avg) : '-',
        count: s.count,
      };
    });

    return NextResponse.json(
      {
        success: true,
        tradeType: 'trade',
        aptName: representativeName,
        umdNm: representativeDong,
        buildYear,
        periodMonths: monthsParam,
        stats: {
          totalDeals: trades.length,
          latestDeal,
          priceDiff,
          priceDiffFormatted,
          maxPrice,
          maxPriceFormatted: maxPrice > 0 ? formatKoreanPrice(maxPrice) : '-',
          minPrice,
          minPriceFormatted: minPrice > 0 ? formatKoreanPrice(minPrice) : '-',
          avgPrice,
          avgPriceFormatted: avgPrice > 0 ? formatKoreanPrice(avgPrice) : '-',
        },
        areaGroups,
        areaTypes,
        monthlyTrend,
        trades,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch (error) {
    console.error('Market API error:', error);
    return NextResponse.json(
      { success: false, error: '실거래가 정보를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
