'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import AuthShell from '../_components/AuthShell';
import { Alert, Button, inputClass } from '@/components/muna/ui';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'user' as 'user' | 'admin',
    adminRegistrationCode: '',
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (formData.password !== formData.confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          adminRegistrationCode: formData.adminRegistrationCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || 'Gagal mendaftarkan akun.');

      setSuccessMsg('Registrasi berhasil! Mengalihkan ke halaman masuk...');
      setTimeout(() => router.push('/login'), 1500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan sistem.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="register">
      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        {errorMsg && <Alert>{errorMsg}</Alert>}
        {successMsg && <Alert tone="success">{successMsg}</Alert>}

        <label className="block text-sm font-extrabold text-navy" htmlFor="register-role">
          Daftar sebagai
          <select
            id="register-role"
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value as 'user' | 'admin', adminRegistrationCode: '' })}
            className={inputClass}
          >
            <option value="user">Mahasiswa</option>
            <option value="admin">Pengurus/Admin</option>
          </select>
        </label>

        {formData.role === 'admin' && (
          <label className="block text-sm font-extrabold text-navy" htmlFor="admin-registration-code">
            Kode token admin
            <input
              id="admin-registration-code"
              type="password"
              autoComplete="off"
              required
              value={formData.adminRegistrationCode}
              onChange={(e) => setFormData({ ...formData, adminRegistrationCode: e.target.value })}
              className={inputClass}
            />
          </label>
        )}

        <label className="block text-sm font-extrabold text-navy" htmlFor="register-username">
          Username
          <input id="register-username" type="text" name="username" autoComplete="username" required value={formData.username} onChange={handleChange} placeholder="Buat username unik" className={inputClass} />
        </label>

        <label className="block text-sm font-extrabold text-navy" htmlFor="register-email">
          Email
          <input id="register-email" type="email" name="email" autoComplete="email" required value={formData.email} onChange={handleChange} placeholder="nama@email.com" className={inputClass} />
        </label>

        <label className="block text-sm font-extrabold text-navy" htmlFor="register-password">
          Password
          <input id="register-password" type="password" name="password" autoComplete="new-password" required value={formData.password} onChange={handleChange} placeholder="••••••••" className={inputClass} />
        </label>

        <label className="block text-sm font-extrabold text-navy" htmlFor="register-confirm-password">
          Konfirmasi password
          <input id="register-confirm-password" type="password" name="confirmPassword" autoComplete="new-password" required value={formData.confirmPassword} onChange={handleChange} placeholder="Ulangi password" className={inputClass} />
        </label>

        <Button type="submit" className="mt-3 w-full" disabled={loading}>
          {loading ? 'Memproses...' : 'Buat akun'} {!loading && <ArrowRight size={16} />}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm font-medium text-muted">
        Sudah punya akun?{' '}
        <Link href="/login" className="font-extrabold text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </AuthShell>
  );
}
