-- CreateTable
CREATE TABLE `argumens` (
    `id_argumen` INTEGER NOT NULL AUTO_INCREMENT,
    `id_user` INTEGER NULL,
    `teks_argumen` TEXT NOT NULL,
    `skor_AREL` INTEGER NULL DEFAULT 0,
    `feedback_ai` TEXT NULL,
    `xp_diperoleh` INTEGER NULL DEFAULT 0,
    `timestamp` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `id_user`(`id_user`),
    PRIMARY KEY (`id_argumen`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `badges` (
    `id_log` INTEGER NOT NULL AUTO_INCREMENT,
    `id_user` INTEGER NULL,
    `nama_badge` VARCHAR(100) NOT NULL,
    `deskripsi` TEXT NULL,
    `tanggal_dapat` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `id_user`(`id_user`),
    PRIMARY KEY (`id_log`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `moduls` (
    `id_modul` INTEGER NOT NULL AUTO_INCREMENT,
    `judul` VARCHAR(150) NOT NULL,
    `konten_materi` TEXT NULL,
    `status_lock` BOOLEAN NULL DEFAULT true,
    `urutan` INTEGER NULL,
    `bahasa` VARCHAR(191) NOT NULL DEFAULT 'id',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id_modul`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quizzes` (
    `id_quiz` INTEGER NOT NULL AUTO_INCREMENT,
    `id_modul` INTEGER NULL,
    `pertanyaan` TEXT NOT NULL,
    `kunci_jawaban` VARCHAR(255) NOT NULL,
    `bobot_xp` INTEGER NULL DEFAULT 30,

    INDEX `id_modul`(`id_modul`),
    PRIMARY KEY (`id_quiz`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id_user` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `email` VARCHAR(100) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    `total_xp` INTEGER NULL DEFAULT 0,
    `current_level` INTEGER NULL DEFAULT 1,
    `tanggal_daftar` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `email`(`email`),
    PRIMARY KEY (`id_user`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `motions` (
    `id_motion` INTEGER NOT NULL AUTO_INCREMENT,
    `teks` TEXT NOT NULL,
    `jenis` VARCHAR(191) NOT NULL,
    `bahasa` VARCHAR(191) NOT NULL DEFAULT 'id',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id_motion`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notes` (
    `id_note` INTEGER NOT NULL AUTO_INCREMENT,
    `id_user` INTEGER NOT NULL,
    `judul_catatan` VARCHAR(191) NOT NULL,
    `isi_catatan` TEXT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `id_user`(`id_user`),
    PRIMARY KEY (`id_note`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `landing_stats` (
    `id_stats` INTEGER NOT NULL AUTO_INCREMENT,
    `total_anggota` VARCHAR(50) NOT NULL DEFAULT '48+',
    `total_prestasi` VARCHAR(50) NOT NULL DEFAULT '12',
    `total_lomba` VARCHAR(50) NOT NULL DEFAULT '20+',
    `hero_img` TEXT NULL,
    `about_img` TEXT NULL,
    `group_img` TEXT NULL,
    `cta_img` TEXT NULL,
    `about_content` TEXT NULL,

    PRIMARY KEY (`id_stats`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `anggota` (
    `id_anggota` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(150) NOT NULL,
    `posisi` VARCHAR(100) NOT NULL,
    `inisial` VARCHAR(10) NOT NULL,
    `created_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id_anggota`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prestasi` (
    `id_prestasi` INTEGER NOT NULL AUTO_INCREMENT,
    `juara` VARCHAR(100) NOT NULL,
    `lomba` VARCHAR(200) NOT NULL,
    `tahun` VARCHAR(20) NOT NULL,
    `penyelenggara` VARCHAR(200) NOT NULL,
    `img_url` TEXT NULL,
    `created_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id_prestasi`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `berita_acara` (
    `id_berita` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(200) NOT NULL,
    `date` VARCHAR(100) NOT NULL,
    `tag` VARCHAR(50) NOT NULL,
    `desc` TEXT NULL,
    `img_url` TEXT NULL,
    `created_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id_berita`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `lomba` (
    `id_lomba` INTEGER NOT NULL AUTO_INCREMENT,
    `nama_lomba` VARCHAR(191) NOT NULL,
    `kategori` VARCHAR(191) NULL,
    `lokasi` VARCHAR(191) NOT NULL,
    `image_url` VARCHAR(191) NULL,

    PRIMARY KEY (`id_lomba`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `log_kuis` (
    `id_log` INTEGER NOT NULL AUTO_INCREMENT,
    `id_user` INTEGER NOT NULL,
    `id_modul` INTEGER NOT NULL,
    `nilai` INTEGER NOT NULL DEFAULT 0,
    `is_lulus` BOOLEAN NOT NULL DEFAULT false,
    `xp_diperoleh` INTEGER NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `id_user`(`id_user`),
    INDEX `id_modul`(`id_modul`),
    PRIMARY KEY (`id_log`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `argumens` ADD CONSTRAINT `argumens_ibfk_1` FOREIGN KEY (`id_user`) REFERENCES `users`(`id_user`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `badges` ADD CONSTRAINT `badges_ibfk_1` FOREIGN KEY (`id_user`) REFERENCES `users`(`id_user`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `quizzes` ADD CONSTRAINT `quizzes_ibfk_1` FOREIGN KEY (`id_modul`) REFERENCES `moduls`(`id_modul`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notes` ADD CONSTRAINT `notes_ibfk_1` FOREIGN KEY (`id_user`) REFERENCES `users`(`id_user`) ON DELETE CASCADE ON UPDATE NO ACTION;
