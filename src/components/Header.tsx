'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MapPin, Phone, MessageSquare, Menu, X, Building2, UserCheck, FileText, TrendingUp } from 'lucide-react';
import QuickInquiryModal from './QuickInquiryModal';

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);

  const kakaoChatUrl = process.env.NEXT_PUBLIC_KAKAO_CHAT_URL || 'https://open.kakao.com/o/sGpdIfki';

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center gap-3.5 group">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-600 via-sky-700 to-indigo-800 flex items-center justify-center text-white shadow-md shadow-sky-600/20 group-hover:scale-105 transition-transform">
                <Building2 className="w-6 h-6" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 group-hover:text-sky-700 transition-colors">
                    이룬다 부동산
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-bold border border-sky-200">
                    irunda.co.kr
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-500 tracking-wide whitespace-nowrap">
                  울산 상가 전문 · 아파트 · 오피스텔 부동산중개
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1 lg:gap-1.5 xl:gap-2.5">
              <Link
                href="/map"
                className="px-3 xl:px-4 py-2 rounded-xl text-xs xl:text-sm font-extrabold text-sky-700 bg-sky-50 hover:bg-sky-100/80 transition-all flex items-center gap-1.5 border border-sky-200/80 shadow-sm whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                지도 매물 탐색
              </Link>
              <Link
                href="/market/apt"
                className="px-3 xl:px-4 py-2 rounded-xl text-xs xl:text-sm font-extrabold text-slate-700 hover:text-slate-950 hover:bg-slate-100/80 transition-all flex items-center gap-1.5 whitespace-nowrap"
              >
                <TrendingUp className="w-4 h-4 text-indigo-500 shrink-0" />
                <span><span className="hidden xl:inline">아파트 </span>실거래가</span>
              </Link>
              <Link
                href="/submit"
                className="px-3 xl:px-4 py-2 rounded-xl text-xs xl:text-sm font-extrabold text-slate-700 hover:text-slate-950 hover:bg-slate-100/80 transition-all flex items-center gap-1.5 whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-amber-500 shrink-0" />
                매물 내놓기/구하기
              </Link>
              <Link
                href="/about"
                className="px-3 xl:px-4 py-2 rounded-xl text-xs xl:text-sm font-extrabold text-slate-700 hover:text-slate-950 hover:bg-slate-100/80 transition-all flex items-center gap-1.5 whitespace-nowrap"
              >
                <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                소장 소개
              </Link>
            </nav>

            {/* CTA Buttons */}
            <div className="hidden lg:flex items-center gap-2 xl:gap-2.5">
              <a
                href={kakaoChatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 xl:px-3.5 py-2.5 rounded-xl bg-[#FEE500] hover:bg-[#FDD835] text-slate-950 font-extrabold text-xs xl:text-sm shadow-sm transition-all flex items-center gap-1.5 hover:scale-105 whitespace-nowrap"
                title="카카오톡 1:1 오픈채팅 문의"
              >
                <MessageSquare className="w-4 h-4 fill-slate-950 text-slate-950 shrink-0" />
                카톡 1:1 문의
              </a>
              <button
                onClick={() => setIsInquiryModalOpen(true)}
                className="px-3 xl:px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs xl:text-sm transition-all flex items-center gap-1.5 border border-slate-200 whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 text-sky-600 shrink-0" />
                빠른 문의
              </button>
              <a
                href="tel:010-2772-1719"
                className="px-3.5 xl:px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-extrabold text-xs xl:text-sm shadow-md shadow-sky-600/25 transition-all flex items-center gap-1.5 hover:scale-105 whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" />
                전화 상담
              </a>
            </div>

            {/* Mobile Menu Toggle (3-line menu icon only) */}
            <div className="flex md:hidden items-center">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2.5 rounded-xl text-slate-800 hover:bg-slate-100 transition-colors"
                aria-label="메뉴 열기"
              >
                {isMobileMenuOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
            <Link
              href="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-slate-800 font-bold hover:bg-slate-50"
            >
              홈 메인
            </Link>
            <Link
              href="/map"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sky-700 font-bold bg-sky-50"
            >
              <MapPin className="w-4 h-4" />
              지도 매물 탐색
            </Link>
            <Link
              href="/market/apt"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-slate-800 font-bold hover:bg-slate-50"
            >
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              울산 아파트 실거래가
            </Link>
            <Link
              href="/submit"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-slate-800 font-bold hover:bg-slate-50"
            >
              <FileText className="w-4 h-4 text-amber-600" />
              매물 내놓기/구하기
            </Link>
            <Link
              href="/about"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-slate-800 font-bold hover:bg-slate-50"
            >
              <UserCheck className="w-4 h-4 text-emerald-600" />
              장혜경 소장 소개
            </Link>
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <a
                href={kakaoChatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-xl bg-[#FEE500] hover:bg-[#FDD835] text-slate-950 font-extrabold text-center text-sm flex items-center justify-center gap-2 shadow-md shadow-amber-400/20"
              >
                <MessageSquare className="w-4 h-4 fill-slate-950" />
                카카오톡 1:1 채팅 문의
              </a>
              <a
                href="tel:010-2772-1719"
                className="w-full py-3 rounded-xl bg-sky-600 text-white font-extrabold text-center text-sm flex items-center justify-center gap-2 shadow-md shadow-sky-600/20"
              >
                <Phone className="w-4 h-4" />
                전화 연결 (010-2772-1719)
              </a>
            </div>
          </div>
        )}
      </header>

      <QuickInquiryModal isOpen={isInquiryModalOpen} onClose={() => setIsInquiryModalOpen(false)} />
    </>
  );
}
