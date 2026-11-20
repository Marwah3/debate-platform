'use client';

// Navigasi atas untuk halaman mahasiswa (dasbor, modul, kuis, lab).
import Link from 'next/link';
import { Home, LogOut } from 'lucide-react';
import { BrandWord } from './ui';

export default function AppNav({ showHome = true }: { showHome?: boolean }) {
  const handleLogout = () => {
    if (!confirm('Apakah Anda yakin ingin keluar?')) return;
    void fetch('/api/auth/logout', { method: 'POST' }).finally(() => {
      window.location.href = '/';
    });
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 md:px-8">
        <BrandWord href="/dashboard" />
        <div className="flex items-center gap-2">
          {showHome && (
            <Link
              href="/dashboard"
              className="hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-muted hover:bg-ice sm:flex"
            >
              <Home size={15} /> Dasbor
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-full border border-input bg-white px-4 py-2 text-sm font-extrabold text-navy hover:border-primary"
          >
            <LogOut size={15} /> Keluar
          </button>
        </div>
      </div>
    </nav>
  );
}
