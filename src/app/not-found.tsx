import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-4">
      <p className="text-6xl sm:text-7xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#2962FF] to-[#00C087]">
        404
      </p>
      <h1 className="mt-4 text-2xl sm:text-3xl font-black text-[var(--foreground)] tracking-tight">
        Aradığınız Sayfa Bulunamadı
      </h1>
      <p className="mt-3 max-w-md text-sm sm:text-base text-[var(--card-muted)] leading-relaxed">
        Bu adres taşınmış, kaldırılmış olabileceği gibi adresin yazımında da bir hata olabilir.
        Canlı piyasa verilerine ana terminal üzerinden devam edebilirsiniz.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="px-5 py-2.5 rounded-lg bg-[#2962FF] text-white text-sm font-bold hover:bg-[#1e4fd6] transition-colors"
        >
          Ana Terminal'e Dön
        </Link>
        <Link
          href="/market-isi-semasi/"
          className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-sm font-bold text-[var(--foreground)] hover:bg-[var(--card)] transition-colors"
        >
          Piyasa Isı Şeması
        </Link>
        <Link
          href="/kac-tl/"
          className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-sm font-bold text-[var(--foreground)] hover:bg-[var(--card)] transition-colors"
        >
          Kaç TL?
        </Link>
      </div>
    </div>
  );
}
