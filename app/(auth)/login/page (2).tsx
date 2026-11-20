'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthShell from '../_components/AuthShell';
import { Alert, Button, inputClass } from '@/components/muna/ui';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const responseData = await res.json();
      if (!res.ok) throw new Error(responseData.error || 'Gagal masuk ke sistem.');

      const userRole = String(responseData.user.role || '').toLowerCase();
      login({
        id_user: responseData.user.id_user,
        username: responseData.user.nama,
        email: responseData.user.email,
        role: userRole,
      });

      router.push(userRole === 'admin' ? '/admin/dashboard' : '/dashboard');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="login">
      <form className="mt-8 space-y-4" onSubmit={handleLogin}>
        {errorMsg && <Alert>{errorMsg}</Alert>}

        <label className="block text-sm font-extrabold text-navy" htmlFor="login-username">
          Username
          <input
            id="login-username"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Masukkan username"
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-extrabold text-navy" htmlFor="login-password">
          Password
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={inputClass}
          />
        </label>

        <Button type="submit" className="mt-3 w-full" disabled={loading}>
          {loading ? 'Memproses...' : 'Masuk ke dasbor'} {!loading && <ArrowRight size={16} />}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm font-medium text-muted">
        Belum punya akun?{' '}
        <Link href="/register" className="font-extrabold text-primary hover:underline">
          Daftar sekarang
        </Link>
      </p>
    </AuthShell>
  );
}
