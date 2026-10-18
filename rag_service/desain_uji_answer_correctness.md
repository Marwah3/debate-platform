# Rancangan Evaluasi Retrieval dan Answer Correctness

## Tujuan dan status

Evaluasi terdiri dari dua tahap yang terpisah. Tahap retrieval membandingkan BM25 dengan Chroma multilingual untuk mengambil **pedoman penulisan dan penilaian struktur AREL**. Korpus saat ini adalah panduan metodologis, bukan matter bank yang berisi bukti faktual untuk tiap mosi. Karena itu, relevansi tidak dinilai dari apakah chunk membuktikan substansi mosi.

Hasil lama di `hasil_uji_retrieval.csv` dan `hasil_hit_rate.csv` adalah eksplorasi dengan definisi relevansi faktual yang tidak cocok untuk korpus ini (semua 180 baris berlabel `0`). Jangan laporkan angka tersebut sebagai bukti bahwa retrieval AREL gagal atau salah satu model unggul. Jalankan ulang protokol di bawah dan simpan hasil ke artefak versi baru.

Untuk label retrieval, beri `1` bila chunk memberikan aturan, definisi, rubrik, contoh struktur AREL, atau teknik penalaran yang dapat diterapkan langsung untuk mengevaluasi unsur argumen yang diminta. Beri `0` bila chunk tidak membantu evaluasi unsur tersebut, hanya berbagi kata/topik, atau membahas substansi mosi tanpa pedoman AREL yang relevan. Tulis alasan singkat untuk setiap label.

## Sampel dan kontrol

- Untuk retrieval, gunakan kueri berpasangan yang sama untuk BM25 dan Chroma. Runner mengambil dokumen/chunk BM25 dari koleksi Chroma yang sama; satu-satunya variabel yang dibandingkan adalah metode ranking. Kueri saat ini berjumlah 10 tetapi hanya mencakup 7 mosi unik, sehingga analisis harus memperhitungkan pengelompokan mosi atau sampel perlu diperluas.
- Tetapkan `k=2,3,4` untuk kedua metode. BM25 memakai tokenisasi lowercase berbasis kata; Chroma memakai koleksi `pedoman_debat_arel_multi` dengan model `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`.
- Bekukan corpus/chunking dan catat hash/sumber dokumen, jumlah chunk, versi model, konfigurasi, tanggal, serta versi kode. Jangan ingest ulang atau mengubah koleksi survei saat pengambilan hasil.
- Simpan setiap run ke `rag_service/hasil_uji_retrieval_v2.csv` (atau set `RETRIEVAL_CSV_FILE` ke nama baru). Runner membiarkan `manual_relevance` kosong; dua penilai perlu mengisi label secara independen dan menyelesaikan perbedaan sebelum hit rate dihitung.

## Penilaian

Untuk tahap retrieval, dua penilai independen memberi label relevansi chunk tanpa mengetahui retriever. Laporkan kesepakatan antarpenilai dan proses adjudikasi. Hit@k dihitung sebagai proporsi kueri yang memiliki setidaknya satu chunk relevan pada top-k; tambahkan MRR dan nDCG@k bila label relevansi bertingkat tersedia.

Untuk tahap answer correctness, dua penilai independen memeriksa jawaban terhadap materi sumber dan klaim dalam argumen, tanpa mengetahui jalur retrieval:

- `0`: salah secara substantif, bertentangan dengan sumber, atau mengarang klaim penting.
- `1`: sebagian benar, tetapi ada kekeliruan atau informasi penting yang hilang.
- `2`: benar secara substantif dan didukung sumber.

Catat juga klaim faktual tanpa dukungan (ya/tidak) dan alasan singkat. Adjudikasikan skor yang berbeda sebelum analisis.

## Pelaporan

Laporkan retrieval Hit@k/MRR/nDCG serta answer correctness: jumlah dan persentase skor 0/1/2, persentase jawaban benar penuh, klaim tanpa dukungan, dan selisih skor berpasangan. Tampilkan win/tie/loss Chroma terhadap BM25. Perlakukan `n=20` sebagai pilot; jangan menggeneralisasi hasil tanpa sampel lanjutan. Simpan seluruh input, keluaran, label, dan skor di artefak baru, terpisah dari data survei.

## Keputusan sementara

Belum ada hasil baru yang dapat digunakan untuk memilih retriever. Putuskan apakah Chroma layak diteruskan berdasarkan label relevansi yang sesuai dengan tujuan korpus dan hasil answer correctness berpasangan, bukan distance mentah.