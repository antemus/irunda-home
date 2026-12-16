'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MapPin, Phone, MessageSquare, ArrowLeft, ShieldCheck, Send } from 'lucide-react';
import { isApartmentOrOfficetel } from '@/utils/geoJitter';
import KakaoMap, { MapProperty } from '@/components/KakaoMap';
import QuickInquiryModal from '@/components/QuickInquiryModal';
import PropertyLegalNoticeTable from '@/components/PropertyLegalNoticeTable';

export interface PropertyDetail {
  id: string;
  public_title?: string;
  public_description?: string;
  masked_address?: string;
  approx_lat?: number;
  approx_lng?: number;
  price?: string | number;
  pyeong_price?: string | number;
  area?: string | number;
  property_type?: string;
  transaction_type?: string;
  images?: string[];
  created_at?: string;
  raw_data?: any;
  [key: string]: any;
}

interface PropertyDetailClientProps {
  id: string;
  initialProperty?: PropertyDetail | null;
}

export default function PropertyDetailClient({ initialProperty }: PropertyDetailClientProps) {
  const [property] = useState<PropertyDetail | null>(initialProperty ?? null);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  if (!property) {
    return (
      <div className="bg-mesh-dark min-h-screen text-slate-100 flex items-center justify-center p-8">
        <div className="glass-panel-dark p-8 rounded-3xl border border-slate-800 text-center space-y-4 max-w-md">
          <h1 className="text-xl font-bold text-white">매물 정보를 찾을 수 없거나 노출이 종료되었습니다.</h1>
          <Link
            href="/map"
            className="inline-block px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-sky-500/25"
          >
            지도 매물 목록으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const mapProperties: MapProperty[] = property.approx_lat && property.approx_lng ? [property] : [];
  const legalTarget = property.raw_data || property;
  const kakaoChatUrl = process.env.NEXT_PUBLIC_KAKAO_CHAT_URL || 'https://open.kakao.com/o/sGpdIfki';

  return (
    <div className="bg-mesh-dark min-h-screen text-slate-100 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Back Button */}
        <Link
          href="/map"
          className="inline-flex items-center gap-2 text-slate-300 hover:text-sky-400 font-semibold text-xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          지도 매물 목록으로 돌아가기
        </Link>

        {/* Main Detail Header */}
        <div className="glass-panel-dark rounded-3xl p-6 sm:p-10 border border-slate-800 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-300 font-extrabold text-xs">
                {property.property_type || '매물'}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-amber-300 font-bold text-xs">
                {property.transaction_type || '매매'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
              <ShieldCheck className="w-4 h-4" />
              100% 검증 실매물
            </div>
          </div>

          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {property.public_title || '추천 우수 매물'}
            </h1>
            <p className="text-sm text-slate-300 flex items-center gap-1.5 mt-2">
              <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
              소재지: <span className="font-semibold text-slate-100">{property.masked_address || '위치 보안 적용'}</span>
            </p>
          </div>

          {/* Specs Table */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-slate-950/80 rounded-2xl border border-slate-800 text-slate-200">
            <div>
              <span className="text-xs text-slate-300">
                {property.transaction_type === '매매' ? '희망 매매가' : '임대 조건'}
              </span>
              <div className="text-xl font-black text-sky-400">{property.price || '문의'}</div>
            </div>
            <div>
              <span className="text-xs text-slate-300">평당 가격</span>
              <div className="text-sm font-bold">
                {property.pyeong_price ? `${Number(property.pyeong_price).toLocaleString()} 만원/평` : '문의'}
              </div>
            </div>
            <div>
              <span className="text-xs text-slate-300">면적</span>
              <div className="text-sm font-bold">{property.area ? `${property.area} ㎡` : '상세 문의'}</div>
            </div>
            <div>
              <span className="text-xs text-slate-300">위치 안내</span>
              <div className="text-sm font-bold text-amber-300">
                {isApartmentOrOfficetel(legalTarget) ? '단지 정확한 위치' : '반경 200m 가상위치'}
              </div>
            </div>
          </div>

          {/* Legal Disclosures Table (공인중개사법 시행령 제17조의2 준수) */}
          <PropertyLegalNoticeTable property={legalTarget} theme="dark" />

          {/* Description */}
          {property.public_description && (
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <h2 className="text-sm font-bold text-white">매물 주요 특징 &amp; 설명</h2>
              <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">{property.public_description}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <a
              href={kakaoChatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3.5 bg-[#FEE500] hover:bg-[#FDD835] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
            >
              <MessageSquare className="w-4 h-4 fill-slate-950" />
              카톡 1:1 문의
            </a>
            <button
              type="button"
              onClick={() => setIsInquiryOpen(true)}
              className="flex-1 py-3.5 bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              온라인 간편 문의
            </button>
            <a
              href="tel:010-2772-1719"
              className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl border border-slate-700 shadow-md flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4 text-sky-400" />
              전화 문의 (010-2772-1719)
            </a>
          </div>
        </div>

        {/* Security Map View */}
        <div className="glass-panel-dark rounded-3xl p-6 border border-slate-800 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-sky-400" />
              {isApartmentOrOfficetel(legalTarget) ? '단지 위치 정보' : '매물 위치 정보 (보안 마커)'}
            </h2>
            <span className="text-xs text-amber-300 font-semibold bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
              {isApartmentOrOfficetel(legalTarget)
                ? '단지 정확한 위치 노출 (동·호수 비공개)'
                : '실제 지번 비공개 / 반경 200~300m 부근 노출'}
            </span>
          </div>
          <div className="h-96 rounded-2xl overflow-hidden border border-slate-800">
            <KakaoMap properties={mapProperties} />
          </div>
        </div>

        <QuickInquiryModal
          isOpen={isInquiryOpen}
          onClose={() => setIsInquiryOpen(false)}
          propertyTitle={property.public_title}
          propertyId={property.id}
        />
      </div>
    </div>
  );
}
