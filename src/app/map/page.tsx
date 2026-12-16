'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MapPin, Search, Filter, Building2, Phone, MessageSquare, ShieldAlert, Lock, FileText, Maximize, Columns, AlertCircle, RefreshCw } from 'lucide-react';

import { getPropertyCoordinates, formatDisplayAddress, generateSecureTitle, getPublicDescription, formatPropertyPrice, matchPropertyType } from '@/utils/geoJitter';
import KakaoMap, { MapProperty } from '@/components/KakaoMap';
import QuickInquiryModal from '@/components/QuickInquiryModal';
import PropertyDetailModal from '@/components/PropertyDetailModal';

function MapSearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || searchParams.get('search') || '';

  const [properties, setProperties] = useState<MapProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<MapProperty | null>(null);
  const [propertyTypeFilter, setPropertyTypeFilter] = useState('전체');
  const [transactionTypeFilter, setTransactionTypeFilter] = useState('전체');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const [selectedPropertyForDetail, setSelectedPropertyForDetail] = useState<MapProperty | null>(null);
  const [isWideMap, setIsWideMap] = useState(false);
  const [isListDrawerOpen, setIsListDrawerOpen] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
    }
  }, [initialQuery]);

  const fetchProperties = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/public-listings', { signal });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const displayData = Array.isArray(data) ? data : [];

      const mapped: MapProperty[] = displayData.map((item: any) => {
        const coords =
          item.approx_lat && item.approx_lng
            ? { lat: item.approx_lat, lng: item.approx_lng }
            : getPropertyCoordinates(item);
        const displayAddr = item.masked_address || formatDisplayAddress(item);
        const title = item.public_title || generateSecureTitle(item);
        const formattedPrice = item.price || formatPropertyPrice(item);

        return {
          ...item,
          id: item.id,
          property_no: item.property_no,
          public_title: title,
          public_description: item.public_description || getPublicDescription(item),
          masked_address: displayAddr,
          approx_lat: coords.lat,
          approx_lng: coords.lng,
          price: formattedPrice,
          pyeong_price: item.pyeong_price,
          property_type: item.property_type || '상가점포',
          transaction_type: item.transaction_type || '임대',
          raw_data: item,
        };
      });

      setProperties(mapped);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.warn('Handled map query error:', err?.message || 'Query failed');
      setFetchError('매물 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchProperties(controller.signal);
    return () => controller.abort();
  }, [fetchProperties]);

  const filteredProperties = properties.filter((item) => {
    if (propertyTypeFilter !== '전체') {
      if (!matchPropertyType(propertyTypeFilter, item.property_type)) {
        return false;
      }
    }

    if (transactionTypeFilter !== '전체') {
      const trans = item.transaction_type || '';
      if (transactionTypeFilter === '임대') {
        if (trans === '매매') return false;
      } else if (transactionTypeFilter === '월세') {
        if (!trans.includes('월세') && trans !== '임대') return false;
      } else if (transactionTypeFilter === '전세') {
        if (!trans.includes('전세')) return false;
      } else if (transactionTypeFilter === '매매') {
        if (!trans.includes('매매')) return false;
      } else if (trans !== transactionTypeFilter) {
        return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const title = (item.public_title || '').toLowerCase();
      const addr = (item.masked_address || '').toLowerCase();
      const propNo = (item.property_no || '').toLowerCase();
      const bName = (item.building_name || '').toLowerCase();
      const desc = (item.public_description || '').toLowerCase();
      if (
        !title.includes(q) &&
        !addr.includes(q) &&
        !propNo.includes(q) &&
        !bName.includes(q) &&
        !desc.includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="bg-mesh-light min-h-screen text-slate-900 py-4 sm:py-6">
      <h1 className="sr-only">울산 상가·아파트·오피스텔·토지 지도 매물 탐색 - 이룬다부동산중개</h1>
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 space-y-4">
        {/* Top Filter & View Mode Bar */}
        <div className="bg-white p-3 sm:p-4 rounded-3xl border border-slate-200 shadow-md flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <label htmlFor="map-search-input" className="sr-only">
                매물 검색어
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                id="map-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="지역명, 매물번호(예: C1415), 단지명 검색"
                className="w-full pl-10 pr-3 py-2.5 text-xs rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-sky-600" />
              <select
                aria-label="매물 종류 필터"
                value={propertyTypeFilter}
                onChange={(e) => setPropertyTypeFilter(e.target.value)}
                className="px-3 py-2.5 text-xs rounded-2xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
              >
                <option value="전체">종류: 전체</option>
                <option value="상가/점포">상가 / 점포</option>
                <option value="아파트/오피스텔">아파트 / 오피스텔</option>
                <option value="주택">주택 / 원룸</option>
                <option value="토지">토지 / 기타</option>
              </select>

              <select
                aria-label="거래 구분 필터"
                value={transactionTypeFilter}
                onChange={(e) => setTransactionTypeFilter(e.target.value)}
                className="px-3 py-2.5 text-xs rounded-2xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
              >
                <option value="전체">구분: 전체</option>
                <option value="임대">임대 (월세/전세)</option>
                <option value="월세">월세만</option>
                <option value="전세">전세만</option>
                <option value="매매">매매만</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
            <div className="hidden lg:flex items-center gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold">
              <button
                onClick={() => setIsWideMap(false)}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
                  !isWideMap
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>분할 보기</span>
              </button>
              <button
                onClick={() => setIsWideMap(true)}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
                  isWideMap
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Maximize className="w-3.5 h-3.5" />
                <span>지도 넓게보기</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 px-3.5 py-2 rounded-2xl border border-amber-200 font-bold">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
              <span className="hidden sm:inline">🛡️ 아파트·오피스텔은 단지 정확한 위치, 상가·토지는 보안 가상위치(반경 200m)로 표시됩니다.</span>
              <span className="sm:hidden">🛡️ 단지 정확위치 / 상가 보안위치</span>
            </div>
          </div>
        </div>

        {/* Main Map & Side Panel Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 h-auto lg:h-[calc(100vh-170px)] lg:min-h-[680px] relative">
          {/* Kakao Map Container */}
          <div className={`${isWideMap ? 'lg:col-span-12' : 'lg:col-span-8'} h-[420px] sm:h-[500px] lg:h-full rounded-3xl overflow-hidden shadow-lg border border-slate-200 relative`}>
            <KakaoMap
              properties={filteredProperties}
              selectedPropertyId={selectedProperty?.id}
              onSelectProperty={(prop) => {
                setSelectedProperty(prop);
                if (isWideMap) setIsListDrawerOpen(true);
              }}
              onOpenDetail={(prop) => setSelectedPropertyForDetail(prop)}
              onOpenInquiry={(prop) => {
                setSelectedProperty(prop);
                setIsInquiryModalOpen(true);
              }}
              isExpanded={isWideMap}
            />

            {/* Floating Drawer Toggle Button in Wide Map Mode */}
            {isWideMap && (
              <button
                type="button"
                onClick={() => setIsListDrawerOpen(!isListDrawerOpen)}
                className="hidden lg:flex absolute bottom-6 right-6 z-20 px-4 py-3 bg-slate-900/95 hover:bg-slate-900 text-white rounded-2xl font-black text-xs shadow-2xl items-center gap-2 border border-slate-700 backdrop-blur-md transition-all hover:scale-105 active:scale-95"
              >
                <Building2 className="w-4 h-4 text-amber-400" />
                <span>매물 목록 ({filteredProperties.length}건)</span>
              </button>
            )}
          </div>

          {/* Side Panel Listing (Standard Split Mode OR Floating Overlay in Wide Mode on lg+) */}
          <div
            className={`${
              isWideMap
                ? `lg:absolute lg:top-0 lg:right-0 lg:bottom-0 lg:z-30 lg:w-96 shadow-2xl transition-transform duration-300 ${
                    isListDrawerOpen ? 'lg:translate-x-0' : 'lg:translate-x-full lg:pointer-events-none'
                  }`
                : 'lg:col-span-4'
            } h-[540px] lg:h-full bg-white rounded-3xl border border-slate-200 shadow-lg flex flex-col overflow-hidden`}
          >
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-black text-slate-900">
                울산 매물 목록 ({filteredProperties.length}건)
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-sky-700 font-extrabold">100% 실매물</span>
                {isWideMap && (
                  <button
                    onClick={() => setIsListDrawerOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 text-xs font-bold"
                  >
                    닫기 ✕
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* Secret Listings Alluring Callout Banner */}
              <div className="p-3.5 bg-gradient-to-r from-amber-500/10 via-amber-50 to-sky-50 rounded-2xl border border-amber-200 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-black text-slate-900">
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>웹사이트 미공개 비밀 매물 다량 보유 🤫</span>
                </div>
                <p className="text-slate-600 text-[11px] leading-snug">
                  온라인 미공개 울산 A급 상가 및 급매 아파트 매물이 준비되어 있습니다. 전화 1:1 상담으로 조건 맞춤 비밀 매물을 확인하세요.
                </p>
                <a
                  href="tel:010-2772-1719"
                  className="block text-center py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-extrabold rounded-xl text-[11px] transition-all"
                >
                  📞 비밀 매물 전화 문의 (010-2772-1719)
                </a>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-28 bg-slate-100 border border-slate-200 animate-pulse rounded-2xl" />
                  ))}
                </div>
              ) : fetchError ? (
                <div role="alert" className="text-center py-10 px-4 space-y-3 bg-rose-50 rounded-2xl border border-rose-200">
                  <AlertCircle className="w-9 h-9 mx-auto text-rose-500" />
                  <p className="text-xs font-bold text-rose-700">{fetchError}</p>
                  <button
                    type="button"
                    onClick={() => fetchProperties()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    다시 불러오기
                  </button>
                </div>
              ) : filteredProperties.length === 0 ? (
                <div className="text-center py-12 space-y-3 text-slate-600">
                  <Building2 className="w-10 h-10 mx-auto text-slate-400" />
                  <p className="text-xs font-bold">조건에 맞는 검색 매물이 없습니다.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProperty(null);
                      setIsInquiryModalOpen(true);
                    }}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-md"
                  >
                    1:1 맞춤 매물 구하기 문의
                  </button>
                </div>
              ) : (
                filteredProperties.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-all space-y-2 ${
                      selectedProperty?.id === item.id
                        ? 'border-sky-600 bg-sky-50 shadow-md ring-2 ring-sky-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProperty(item)}
                      className="w-full text-left space-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-extrabold">
                          {item.property_type || '상가점포'} · {item.transaction_type || '임대'}
                        </span>
                        {item.property_no && (
                          <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                            매물번호 {item.property_no}
                          </span>
                        )}
                      </div>

                      <div>
                        <h2 className="text-sm font-black text-slate-900 line-clamp-1">
                          {item.public_title || '울산 추천 우수 매물'}
                        </h2>
                        {item.public_description && (
                          <p className="text-[11px] text-slate-600 font-normal line-clamp-2 mt-1 leading-snug">
                            {item.public_description}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 font-semibold flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          {item.masked_address || '위치 정보 미공개'}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 gap-2">
                      <span className="font-black text-sky-700 text-base">
                        {item.price ? `${item.price}` : '가격 문의'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedPropertyForDetail(item)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-[11px] transition-all flex items-center gap-1"
                          title="법정 명시사항 및 상세설명"
                        >
                          <FileText className="w-3.5 h-3.5 text-sky-600" />
                          상세정보
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProperty(item);
                            setIsInquiryModalOpen(true);
                          }}
                          className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-extrabold text-[11px] shadow-sm transition-all"
                        >
                          상세 문의
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {selectedProperty && (
              <div className="p-4 bg-slate-900 border-t border-slate-800 text-white space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-400 font-bold">선택된 매물</span>
                  <span className="text-xs text-slate-300">{selectedProperty.property_type}</span>
                </div>
                <h4 className="text-sm font-extrabold truncate">{selectedProperty.public_title}</h4>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedPropertyForDetail(selectedProperty)}
                    className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    상세정보
                  </button>
                  <button
                    onClick={() => setIsInquiryModalOpen(true)}
                    className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 shadow-md shadow-sky-600/20"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    1:1 문의하기
                  </button>
                  <a
                    href="tel:010-2772-1719"
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-extrabold flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    전화
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <QuickInquiryModal
        isOpen={isInquiryModalOpen}
        onClose={() => setIsInquiryModalOpen(false)}
        propertyTitle={selectedProperty?.public_title}
        propertyId={selectedProperty?.id}
      />

      <PropertyDetailModal
        isOpen={!!selectedPropertyForDetail}
        onClose={() => setSelectedPropertyForDetail(null)}
        property={selectedPropertyForDetail}
        onOpenInquiry={() => {
          if (selectedPropertyForDetail) {
            setSelectedProperty(selectedPropertyForDetail);
            setIsInquiryModalOpen(true);
          }
        }}
      />
    </div>
  );
}

export default function MapSearchPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm font-bold text-slate-500">지도 매물을 불러오는 중...</div>}>
      <MapSearchContent />
    </Suspense>
  );
}
