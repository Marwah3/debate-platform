import { redirect } from 'next/navigation';

// Daftar bab sudah ditampilkan di dasbor (dengan status kunci per mahasiswa),
// jadi /modul cukup diarahkan ke sana.
export default function ModulPage() {
  redirect('/dashboard');
}
