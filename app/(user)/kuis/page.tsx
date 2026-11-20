import { redirect } from 'next/navigation';

// Kuis dikerjakan per bab di /kuis/[id_modul] (nilai, XP, dan unlock tersimpan di database).
// Halaman /kuis lama berisi soal statis tanpa penyimpanan, jadi diarahkan ke dasbor.
export default function KuisPage() {
  redirect('/dashboard');
}
