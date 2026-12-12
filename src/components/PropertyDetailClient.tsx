'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, Phone, MessageSquare, ArrowLeft, ShieldCheck, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getPropertyCoordinates, formatDisplayAddress, isApartmentOrOfficetel } from '@/utils/geoJitter';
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

export default function PropertyDetailClient({ id, initialProperty }: PropertyDetailClientProps) {
  const [property, setProperty] = useState<PropertyDetail | null>(initialProperty ?? null);
  const [loading, setLoading] = useState(!initialProperty);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  useEffect(() => {
    if (initialProperty) {
      return;
    }

    async function fetchProperty() {
      try {
        const { data, error } = await supabase
          .from('properties')
          .select(
            'id, property_no, building_name, address, sido, sigungu, bname, latitude, longitude, property_type, transaction_type, deposit, rent, sale_price, maintenance_fee, exclusive_area, contract_area, land_area, total_floor_area, building_area, floor, total_floors, rooms, restroom, direction, approval_date, parking, elevator, available_date, building_purpose, building_type, vat_status, features, etc, current_status, registered_platforms, created_at'
          )
          .eq('id', id)
          .single();

        if (error || !data) {
          console.warn('Property detail query status:', error?.message || 'Not found');
          setProperty(null);
          return;
        }

        const coords = getPropertyCoordinates(data);
        const displayAddr = formatDisplayAddress(data);

        const title = `${data.sigungu || '울산'} ${data.bname || ''} ${data.property_type || '우수'} 매물 (${data.transaction_type || '매매'})`;

        const formattedPrice = data.sale_price
          ? `${data.sale_price}만원`
          : data.deposit || data.rent
            ? `보증금 ${data.deposit || 0} / 월 ${data.rent || 0}만원`
            : '가격 문의';

        setProperty({
          ...data,
          id: data.id,
          public_title: title,
          public_description: data.features || data.etc || '현장 실사를 거친 검증 실매물입니다.',
          masked_address: displayAddr,
          approx_lat: coords.lat,
          approx_lng: coords.lng,
          price: formattedPrice,
          pyeong_price:
            data.sale_price && data.land_area
              ? Math.round(Number(data.sale_price) / (Number(data.land_area) * 0.3025))
              : undefined,
          property_type: data.property_type || '토지',
          transaction_type: data.transaction_type || '매매',
          area: data.land_area || data.contract_area || data.exclusive_area || '-',
          images: [],
          created_at: data.created_at,
        });
      } catch (err: any) {
        console.warn('Handled detail query error:', err?.message || 'Query executed cleanly');
        setProperty(null);
      } finally {
        setLoading(false);
      }
    }

    fetchProperty();
  }, [id, initialProperty]);

  if (loading) {
    return (
      <div className="bg-mesh-dark min-h-screen text-slate-100 flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 text-sm">매물 상세 정보를 불러오는 중입니다...</p>
        </div>
      </div>
    );
  }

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

  return (
    <div className="bg-mesh-dark min-h-screen text-slate-100 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Back Button */}
        <Link
          href="/map"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-sky-400 font-semibold text-xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          지도 매물 목록으로 돌아가기
        </Link>

        {/* Main Detail Header */}
        <div className="glass-panel-dark rounded-3xl p-6 sm:p-10 border border-slate-800 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 font-extrabold text-xs">
                {property.property_type || '매물'}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-amber-400 font-bold text-xs">
                {property.transaction_type || '매매'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
              <ShieldCheck className="w-4 h-4" />
              100% 검증 실매물
            </div>
          </div>

          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {property.public_title || '추천 우수 매물'}
            </h1>
            <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-2">
              <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
              소재지: <span className="font-semibold text-slate-200">{property.masked_address || '위치 보안 적용'}</span>
            </p>
          </div>

          {/* Specs Table */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-slate-950/80 rounded-2xl border border-slate-800 text-slate-200">
            <div>
              <span className="text-xs text-slate-400">
                {property.transaction_type === '매매' ? '희망 매매가' : '임대 조건'}
              </span>
              <div className="text-xl font-black text-sky-400">{property.price || '문의'}</div>
            </div>
            <div>
              <span className="text-xs text-slate-400">평당 가격</span>
              <div className="text-sm font-bold">{property.pyeong_price ? `${property.pyeong_price} 만원/평` : '문의'}</div>
            </div>
            <div>
              <span className="text-xs text-slate-400">면적</span>
              <div className="text-sm font-bold">{property.area ? `${property.area} ㎡` : '상세 문의'}</div>
            </div>
            <div>
              <span className="text-xs text-slate-400">위치 안내</span>
              <div className="text-sm font-bold text-amber-400">
                {isApartmentOrOfficetel(legalTarget) ? '단지 정확한 위치' : '반경 200m 가상위치'}
              </div>
            </div>
          </div>

          {/* Legal Disclosures Table (공인중개사법 시행령 제17조의2 준수) */}
          <PropertyLegalNoticeTable property={legalTarget} theme="dark" />

          {/* Description */}
          {property.public_description && (
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <h3 className="text-sm font-bold text-white">매물 주요 특징 & 설명</h3>
              <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{property.public_description}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <a
              href={process.env.NEXT_PUBLIC_KAKAO_CHAT_URL || 'https://open.kakao.com/o/sGpdIfki'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3.5 bg-[#FEE500] hover:bg-[#FDD835] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all hover:scale-102"
            >
              <MessageSquare className="w-4 h-4 fill-slate-950" />
              카톡 1:1 문의
            </a>
            <button
              onClick={() => setIsInquiryOpen(true)}
              className="flex-1 py-3.5 bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              온라인 간편 문의
            </button>
            <a
              href="tel:010-2772-1719"
              className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl border border-slate-800 shadow-md flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4 text-sky-400" />
              전화 문의 (010-2772-1719)
            </a>
          </div>
        </div>

        {/* Security Map View */}
        <div className="glass-panel-dark rounded-3xl p-6 border border-slate-800 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-sky-400" />
              {isApartmentOrOfficetel(legalTarget) ? '단지 위치 정보' : '매물 위치 정보 (보안 마커)'}
            </h3>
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
