export interface GeoPoint {
  lat: number;
  lng: number;
}

/**
 * 아파트 및 오피스텔 여부 확인
 */
export function isApartmentOrOfficetel(item: any): boolean {
  if (!item) return false;
  const pType = (item.property_type || '').trim();
  const bType = (item.building_type || '').trim();

  if (
    pType.includes('아파트') ||
    pType.includes('오피스텔') ||
    pType.includes('도시형')
  ) {
    return true;
  }

  if (
    (bType.includes('아파트') || bType.includes('오피스텔')) &&
    !pType.includes('상가') &&
    !pType.includes('점포')
  ) {
    return true;
  }

  return false;
}

/**
 * 아파트/오피스텔 건물명에서 동/호수 제거하여 단지명만 정제
 */
export function cleanApartmentBuildingName(name?: string): string {
  if (!name) return '';
  return name
    .split('_')[0]
    .replace(/\s*\d+동.*$/, '')
    .replace(/\s*\d+호.*$/, '')
    .trim();
}

/**
 * 아파트/오피스텔 주소에서 동·호수 등 상세 호실 정보 제거
 */
export function cleanApartmentAddress(address?: string): string {
  if (!address) return '';
  return address
    .replace(/\s+\d+동(\s*\d+호)?\b/g, '')
    .replace(/\s+\d+호\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashSeed(input: string): [number, number] {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 3);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  // Final avalanche mix
  h1 ^= h1 >>> 16;
  h1 = Math.imul(h1, 0x85ebca6b);
  h1 ^= h1 >>> 13;
  h2 ^= h2 >>> 16;
  h2 = Math.imul(h2, 0xc2b2ae35);
  h2 ^= h2 >>> 15;
  return [(h1 >>> 0) / 0xffffffff, (h2 >>> 0) / 0xffffffff];
}

export function getApproximateCoordinates(
  lat: number,
  lng: number,
  minRadiusMeters = 180,
  maxRadiusMeters = 300,
  seedId?: string
): GeoPoint {
  if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
    return { lat: 35.5383, lng: 129.3114 };
  }

  const earthRadius = 6378137; // in meters
  let rUnit: number;
  let aUnit: number;

  if (seedId) {
    const serverSecret =
      typeof window === 'undefined'
        ? process.env.GEO_JITTER_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'irunda-geo-salt'
        : 'irunda-geo-client';
    [rUnit, aUnit] = hashSeed(`${serverSecret}:${seedId}:${lat.toFixed(4)}:${lng.toFixed(4)}`);
  } else {
    rUnit = Math.random();
    aUnit = Math.random();
  }

  const radius = minRadiusMeters + rUnit * (maxRadiusMeters - minRadiusMeters);
  const angle = aUnit * 2 * Math.PI;

  const dx = radius * Math.cos(angle);
  const dy = radius * Math.sin(angle);

  const deltaLat = (dy / earthRadius) * (180 / Math.PI);
  const deltaLng = (dx / (earthRadius * Math.cos((lat * Math.PI) / 180))) * (180 / Math.PI);

  return {
    lat: Number((lat + deltaLat).toFixed(6)),
    lng: Number((lng + deltaLng).toFixed(6)),
  };
}

/**
 * 매물 좌표 반환 (아파트/오피스텔은 정확한 위치, 상가/토지는 보안 가상위치)
 */
export function getPropertyCoordinates(item: any): GeoPoint {
  const lat = item?.latitude ? Number(item.latitude) : 35.5383;
  const lng = item?.longitude ? Number(item.longitude) : 129.3114;

  if (isNaN(lat) || isNaN(lng) || !lat || !lng) {
    return { lat: 35.5383, lng: 129.3114 };
  }

  // 아파트 및 오피스텔은 단지 정확한 위치 노출
  if (isApartmentOrOfficetel(item)) {
    return { lat, lng };
  }

  // 그 외 매물은 보안 반경 180~300m 결정적 가상좌표 적용
  const seed = item?.id ? String(item.id) : item?.property_no ? String(item.property_no) : undefined;
  return getApproximateCoordinates(lat, lng, 180, 300, seed);
}

export function maskAddress(fullAddress: string): string {
  if (!fullAddress) return '위치 정보 미공개';

  const cleanAddr = fullAddress.trim();
  const tokens = cleanAddr.split(/\s+/);

  if (tokens.length === 0) return '위치 정보 미공개';

  const maskedTokens: string[] = [];

  for (const token of tokens) {
    if (/^\d+(-\d+)?(번지|동|호|층)?$/.test(token)) break;
    if (/^산\d+(-\d+)?$/.test(token)) break;
    if (token.endsWith('빌딩') || token.endsWith('아파트') || token.endsWith('타워') || token.endsWith('상가')) break;

    if (token === '경상북도' || token === '경북') continue;
    if (token === '경상남도' || token === '경남') continue;
    if (token === '울산광역시' || token === '울산시') {
      maskedTokens.push('울산');
      continue;
    }

    maskedTokens.push(token);

    if (token.endsWith('동') || token.endsWith('리') || token.endsWith('가') || token.endsWith('구')) {
      if (token.endsWith('동') || token.endsWith('리') || token.endsWith('가')) break;
    }
  }

  if (maskedTokens.length === 0) {
    return '울산 주요 상권 부근';
  }

  return `${maskedTokens.join(' ')} 부근`;
}

/**
 * 매물 주소 포맷터 (아파트/오피스텔은 동·호를 제외한 정확한 주소 및 단지명 표시, 그 외 매물은 마스킹 주소)
 */
export function formatDisplayAddress(item: any): string {
  if (!item) return '위치 정보 미공개';

  // 아파트 및 오피스텔: 동호를 제외한 정확한 주소 표시
  if (isApartmentOrOfficetel(item)) {
    const sido = (item.sido || '울산광역시').replace('울산광역시', '울산');
    const sigungu = item.sigungu || '';
    const bname = item.bname || '';
    const addr = cleanApartmentAddress(item.address || '');
    const cleanBName = cleanApartmentBuildingName(item.building_name);

    const parts = [sido, sigungu, bname, addr, cleanBName].filter(Boolean);
    const full = parts.join(' ').replace(/\s+/g, ' ').trim();
    if (full) return full;
  }

  // 상가, 토지 등: 보안 마스킹 주소
  if (item.masked_address) return item.masked_address;
  return maskAddress(`${item.sido || ''} ${item.sigungu || ''} ${item.bname || ''} ${item.address || ''}`);
}

/**
 * 부동산 매매가 포맷터 (억/만원 정밀 변환, 0원 처리)
 */
export function formatSalePrice(val: any): string {
  if (val === undefined || val === null || val === '') return '매매가 문의';
  const num = Number(val);
  if (isNaN(num) || num <= 0) return '매매가 문의';

  if (num < 100) {
    const uk = Math.floor(num);
    const remainderMan = Math.round((num - uk) * 10000);
    if (uk > 0 && remainderMan > 0) {
      return `매매가 ${uk}억 ${remainderMan.toLocaleString()}만원`;
    } else if (uk > 0) {
      return `매매가 ${uk}억원`;
    } else {
      return `매매가 ${remainderMan.toLocaleString()}만원`;
    }
  }

  if (num >= 10000) {
    const uk = Math.floor(num / 10000);
    const man = num % 10000;
    if (man > 0) {
      return `매매가 ${uk}억 ${man.toLocaleString()}만원`;
    }
    return `매매가 ${uk}억원`;
  }

  return `매매가 ${num.toLocaleString()}만원`;
}

function formatManwonAmount(man: number): string {
  if (man >= 10000) {
    const uk = Math.floor(man / 10000);
    const rem = Math.round(man % 10000);
    return rem > 0 ? `${uk}억 ${rem.toLocaleString()}만원` : `${uk}억원`;
  }
  return `${Math.round(man).toLocaleString()}만원`;
}

/**
 * 전체 매물 가격 종합 포맷터 (권리금 표기 완전 제외)
 */
export function formatPropertyPrice(item: any): string {
  if (item.transaction_type === '매매') {
    return formatSalePrice(item.sale_price);
  }

  const depNum = Number(item.deposit);
  const rntNum = Number(item.rent);

  const hasDep = !isNaN(depNum) && depNum > 0;
  const hasRnt = !isNaN(rntNum) && rntNum > 0;

  if (!hasDep && !hasRnt) {
    return '임대료 문의';
  }

  if (hasDep && !hasRnt) {
    return `전세 ${formatManwonAmount(depNum)}`;
  }

  if (!hasDep && hasRnt) {
    return `보증금 문의 / 월 ${rntNum.toLocaleString()}만원`;
  }

  const depLabel = depNum >= 10000 ? formatManwonAmount(depNum).replace(/원$/, '') : `${depNum.toLocaleString()}만`;
  return `보증금 ${depLabel} / 월 ${rntNum.toLocaleString()}만원`;
}

/**
 * 공개 설명문에서 전화번호 등 개인정보 마스킹
 */
export function sanitizePublicDescription(text?: string | null): string {
  if (!text || text === 'null') return '';
  return text
    .replace(/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, '[연락처 비공개]')
    .replace(/0(?:2|[3-6]\d|70)[-\s.]?\d{3,4}[-\s.]?\d{4}/g, '[연락처 비공개]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[이메일 비공개]')
    .trim();
}

/**
 * 매물설명 (Description) 전용 추출기
 */
export function getPublicDescription(item: any): string {
  if (item.current_status && item.current_status !== 'null' && item.current_status.trim()) {
    const cleaned = sanitizePublicDescription(item.current_status);
    if (cleaned) return cleaned;
  }
  if (item.etc && item.etc !== 'null' && item.etc.trim()) {
    const lines = item.etc
      .split('\n')
      .map((l: string) => l.trim())
      .filter((l: string) => l && !l.startsWith('===') && !l.startsWith('매물번호') && !l.startsWith('🏢') && !l.startsWith('이룬다부동산'));
    if (lines.length > 0) {
      const cleaned = sanitizePublicDescription(lines[0]);
      if (cleaned) return cleaned;
    }
  }
  return '울산 지역 현장 실사를 거친 검증 실매물입니다.';
}

/**
 * 건물명/상호명을 은폐하고 매물 보안 및 가시성을 높이는 보안 제목 생성기
 */
export function generateSecureTitle(item: any): string {
  const sigungu = item.sigungu || '울산';
  const bname = item.bname ? `${item.bname} ` : '';
  const trans = item.transaction_type || '임대';
  const pType = item.property_type || '상가점포';

  // 평수 계산
  const areaNum = item.exclusive_area || item.contract_area || item.land_area;
  const pyeongStr = areaNum && !isNaN(Number(areaNum)) ? `${Math.round(Number(areaNum) * 0.3025)}평 ` : '';

  if (pType.includes('상가') || pType.includes('점포')) {
    return `${sigungu} ${bname}${pyeongStr}추천 상가 (${trans})`;
  } else if (pType.includes('오피스텔') || pType.includes('아파트')) {
    return `${sigungu} ${bname}${pyeongStr}${pType} (${trans})`;
  } else if (pType.includes('원룸') || pType.includes('투룸') || pType.includes('쓰리룸') || pType.includes('주택') || pType.includes('단독') || pType.includes('다가구')) {
    return `${sigungu} ${bname}${pyeongStr}인기 주거 매물 (${trans})`;
  } else if (pType.includes('토지') || pType.includes('임야')) {
    return `${sigungu} ${bname}${pyeongStr}토지 매물 (${trans})`;
  }

  return `${sigungu} ${bname}${pyeongStr}${pType} (${trans})`;
}

/**
 * 매물 유형 필터 매칭 함수
 */
export function matchPropertyType(filterType: string, propertyType?: string): boolean {
  if (!filterType || filterType === '전체') return true;
  const p = (propertyType || '').trim();
  if (!p) return false;

  if (filterType === '상가/점포') {
    return (
      p.includes('상가') ||
      p.includes('점포') ||
      p.includes('건물') ||
      p.includes('빌딩') ||
      p.includes('숙박') ||
      p.includes('모텔') ||
      p.includes('펜션') ||
      p.includes('호텔') ||
      p.includes('사무실') ||
      p.includes('근생')
    );
  }

  if (filterType === '아파트/오피스텔') {
    return (
      p.includes('아파트') ||
      p.includes('오피스텔') ||
      p.includes('도시형')
    );
  }

  if (filterType === '주택') {
    return (
      p.includes('주택') ||
      p.includes('단독') ||
      p.includes('다가구') ||
      p.includes('다세대') ||
      p.includes('빌라') ||
      p.includes('원룸') ||
      p.includes('투룸') ||
      p.includes('쓰리룸') ||
      p.includes('연립') ||
      p.includes('한옥')
    );
  }

  if (filterType === '토지') {
    return (
      p.includes('토지') ||
      p.includes('임야') ||
      p.includes('공장') ||
      p.includes('창고') ||
      /(^|[\s,/·(])(전|답)($|[\s,/·)])/.test(p) ||
      p.includes('대지') ||
      p.includes('잡종지')
    );
  }

  return p.includes(filterType);
}

