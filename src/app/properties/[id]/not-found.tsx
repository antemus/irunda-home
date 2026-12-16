import Link from 'next/link';

export default function PropertyNotFound() {
  return (
    <div className="bg-mesh-dark min-h-[75vh] text-slate-100 flex items-center justify-center p-6">
      <div className="glass-panel-dark p-8 rounded-3xl border border-slate-800 text-center space-y-5 max-w-md w-full">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-400">404 Not Found</p>
        <h1 className="text-xl font-extrabold text-white">
          매물 정보를 찾을 수 없거나 노출이 종료되었습니다.
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          이미 계약이 완료되었거나 비공개로 전환된 매물일 수 있습니다. 다른 추천 매물을 확인해 보세요.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            href="/map"
            className="px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-sky-500/25 transition-colors"
          >
            지도 매물 탐색
          </Link>
          <Link
            href="/"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl font-bold text-xs border border-slate-700 transition-colors"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
