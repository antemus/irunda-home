'use client';

import { useEffect, useId, useState } from 'react';
import { X, Send, Phone, User, MessageSquare, Lock, AlertCircle } from 'lucide-react';
import InquirySuccessModal from './InquirySuccessModal';
import { validateInquiry, formatPhoneNumber } from '@/utils/inquiryValidation';

interface QuickInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyTitle?: string;
  propertyId?: string;
}

export default function QuickInquiryModal({ isOpen, onClose, propertyTitle, propertyId }: QuickInquiryModalProps) {
  const titleId = useId();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [inquiryType, setInquiryType] = useState('general');
  const [website, setWebsite] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [submittedName, setSubmittedName] = useState('고객');

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen && !isSuccessOpen) return null;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhone(formatPhoneNumber(e.target.value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const validation = validateInquiry(name, phone, message);
    if (!validation.isValid) {
      setFormError(validation.errorMessage || '입력값을 확인해 주세요.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: validation.cleanName,
          phone: validation.cleanPhone,
          message: message.trim(),
          inquiry_type: propertyTitle ? 'property' : inquiryType,
          property_id: propertyId || null,
          property_title: propertyTitle || null,
          website,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || '문의 등록 실패');
      }

      setSubmittedName(validation.cleanName || '고객');
      setName('');
      setPhone('');
      setMessage('');
      setInquiryType('general');
      setWebsite('');
      onClose();
      setIsSuccessOpen(true);
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || '문의 등록 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={onClose}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100"
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-sky-700 to-sky-600 px-6 py-5 text-white flex items-center justify-between shrink-0">
              <div className="min-w-0 pr-3">
                <h2 id={titleId} className="text-lg font-bold">
                  {propertyTitle ? '매물 상세 문의하기' : '간편 3초 상담 문의'}
                </h2>
                <p className="text-xs text-sky-100 mt-0.5 truncate">
                  {propertyTitle ? propertyTitle : '이룬다부동산중개가 정성껏 답변해 드립니다.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                className="p-2 rounded-full text-sky-100 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Honeypot */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="hidden"
              />

              <div>
                <label htmlFor="quick-inquiry-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  성함 *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    id="quick-inquiry-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="홍길동 (2자 이상)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="quick-inquiry-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  연락처 *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    id="quick-inquiry-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="010-1234-5678"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm font-semibold text-slate-900"
                  />
                </div>
              </div>

              {!propertyTitle && (
                <div>
                  <label htmlFor="quick-inquiry-type" className="block text-xs font-semibold text-slate-700 mb-1">
                    문의 유형
                  </label>
                  <select
                    id="quick-inquiry-type"
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm bg-white font-semibold text-slate-900"
                  >
                    <option value="general">일반 상담 / 매물 찾기</option>
                    <option value="lease_out">매물 내놓기 (매도/임대)</option>
                    <option value="buy">토지/임야 구매 상담</option>
                    <option value="rent_in">상가/공장 매매 및 임대</option>
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="quick-inquiry-message" className="block text-xs font-semibold text-slate-700 mb-1">
                  문의 내용 (선택)
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <textarea
                    id="quick-inquiry-message"
                    rows={3}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="희망 지역, 예산, 지목 또는 요구사항을 남겨주시면 더욱 빠른 안내가 가능합니다."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 font-medium">
                <Lock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>고객님의 개인정보는 상담 목적으로만 안전하게 보호됩니다.</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-bold text-sm shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? '접수 처리 중...' : '문의 접수하기'}
              </button>
            </form>
          </div>
        </div>
      )}

      <InquirySuccessModal
        isOpen={isSuccessOpen}
        onClose={() => setIsSuccessOpen(false)}
        customerName={submittedName}
      />
    </>
  );
}
