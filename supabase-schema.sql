-- ============================================================================
-- SUPABASE (POSTGRESQL + STORAGE) SCHEMA — PORTAL ID CARD & TWIBBON SRT 68
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tabel Pengaturan ID Card
CREATE TABLE IF NOT EXISTS public.idcard_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1,
  theme VARCHAR(40) NOT NULL DEFAULT 'navy-coral',
  primary_color VARCHAR(20) NOT NULL DEFAULT '#112447',
  accent_color_1 VARCHAR(20) NOT NULL DEFAULT '#e91e63',
  accent_color_2 VARCHAR(20) NOT NULL DEFAULT '#ff8a3d',
  school_name VARCHAR(160) NOT NULL DEFAULT 'SEKOLAH RAKYAT TERINTEGRASI 68 LUWU UTARA',
  event_title_1 VARCHAR(60) NOT NULL DEFAULT 'Class',
  event_title_2 VARCHAR(60) NOT NULL DEFAULT 'Meeting',
  badge_text VARCHAR(80) NOT NULL DEFAULT 'PESERTA LOMBA',
  event_date VARCHAR(80) NOT NULL DEFAULT '14–16 Desember 2026',
  event_location VARCHAR(100) NOT NULL DEFAULT 'Luwu Utara',
  committee_text VARCHAR(160) NOT NULL DEFAULT 'PANITIA PELAKSANA KEGIATAN PERLOMBAAN',
  footer_text VARCHAR(160) NOT NULL DEFAULT 'Sekolah Rakyat Terintegrasi 68 Luwu Utara',
  logo_path TEXT NOT NULL DEFAULT 'assets/logo-sekolah-rakyat.png',
  title_font VARCHAR(80) NOT NULL DEFAULT 'Great Vibes',
  custom_font_path TEXT NOT NULL DEFAULT '',
  custom_font_name VARCHAR(100) NOT NULL DEFAULT '',
  show_qr BOOLEAN NOT NULL DEFAULT TRUE,
  show_lanyard_hole BOOLEAN NOT NULL DEFAULT TRUE,
  show_crop_marks BOOLEAN NOT NULL DEFAULT TRUE,
  paper_size VARCHAR(10) NOT NULL DEFAULT 'F4' CHECK (paper_size IN ('F4', 'A4')),
  qr_prefix VARCHAR(60) NOT NULL DEFAULT 'SRT68-CM2026',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.idcard_settings (
  id, theme, primary_color, accent_color_1, accent_color_2, school_name,
  event_title_1, event_title_2, badge_text, event_date, event_location,
  committee_text, footer_text, logo_path, title_font, custom_font_path,
  custom_font_name, show_qr, show_lanyard_hole, show_crop_marks, paper_size, qr_prefix
) VALUES (
  1, 'navy-coral', '#112447', '#e91e63', '#ff8a3d', 'SEKOLAH RAKYAT TERINTEGRASI 68 LUWU UTARA',
  'Class', 'Meeting', 'PESERTA LOMBA', '14–16 Desember 2026', 'Luwu Utara',
  'PANITIA PELAKSANA KEGIATAN PERLOMBAAN', 'Sekolah Rakyat Terintegrasi 68 Luwu Utara',
  'assets/logo-sekolah-rakyat.png', 'Great Vibes', '', '', TRUE, TRUE, TRUE, 'F4', 'SRT68-CM2026'
) ON CONFLICT (id) DO NOTHING;

-- 2. Tabel Peserta ID Card (83 Siswa Bawaan)
CREATE TABLE IF NOT EXISTS public.idcard_peserta (
  id VARCHAR(40) PRIMARY KEY,
  no_peserta VARCHAR(40) NOT NULL,
  nama VARCHAR(150) NOT NULL,
  kelas VARCHAR(60) NOT NULL DEFAULT '-',
  lomba TEXT NOT NULL,
  urutan INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_idcard_peserta_kelas ON public.idcard_peserta (kelas);
CREATE INDEX IF NOT EXISTS idx_idcard_peserta_urutan ON public.idcard_peserta (urutan);

INSERT INTO public.idcard_peserta (id, no_peserta, nama, kelas, lomba, urutan) VALUES
  ('SR68-001', '2026-SR-001', 'MUHAMMAD DIRGA PAMPI', 'SD Kelas 2', 'Peserta Class Meeting', 1),
  ('SR68-002', '2026-SR-002', 'MUHAMMAD IRSYAD', 'SD Kelas 2', 'Peserta Class Meeting', 2),
  ('SR68-003', '2026-SR-003', 'NUR AZISAH', 'SD Kelas 2', 'Estafet Air Putri', 3),
  ('SR68-004', '2026-SR-004', 'M. FADIL RAMADAN', 'SD Kelas 4', 'Peserta Class Meeting', 4),
  ('SR68-005', '2026-SR-005', 'NAHDATUL SURAHMA', 'SD Kelas 4', 'Estafet Air Putri', 5),
  ('SR68-006', '2026-SR-006', 'NUR AFIFA TOBIRA', 'SD Kelas 4', 'Peserta Class Meeting', 6),
  ('SR68-007', '2026-SR-007', 'SAPUTRA SEPANG', 'SD Kelas 4', 'Peserta Class Meeting', 7),
  ('SR68-008', '2026-SR-008', 'AKBAR SANY', 'SD Kelas 5', 'Estafet Air Putri', 8),
  ('SR68-009', '2026-SR-009', 'AL FAJRIN', 'SD Kelas 5', 'Peserta Class Meeting', 9),
  ('SR68-010', '2026-SR-010', 'DINDA HERLINA', 'SD Kelas 5', 'Estafet Air Putri, Balap Karung Putri, Senam Kreasi', 10),
  ('SR68-011', '2026-SR-011', 'MISKA JOHANA LIDAN', 'SD Kelas 5', 'Estafet Air Putri, Senam Kreasi', 11),
  ('SR68-012', '2026-SR-012', 'MUH. AZZAM NUR WAHID S', 'SD Kelas 5', 'Peserta Class Meeting', 12),
  ('SR68-013', '2026-SR-013', 'MUKJIZAT', 'SD Kelas 5', 'Peserta Class Meeting', 13),
  ('SR68-014', '2026-SR-014', 'SAHRUL', 'SD Kelas 5', 'Peserta Class Meeting', 14),
  ('SR68-015', '2026-SR-015', 'SAVAR TURU SEPANG', 'SD Kelas 5', 'Peserta Class Meeting', 15),
  ('SR68-016', '2026-SR-016', 'SRI NABILA', 'SD Kelas 5', 'Bola Voli, Estafet Air Putri, Balap Karung Putri', 16),
  ('SR68-017', '2026-SR-017', 'AMIRA SIRAH', 'SD Kelas 6', 'Estafet Air Putri, Balap Karung Putri, Senam Kreasi', 17),
  ('SR68-018', '2026-SR-018', 'LISTI YANI', 'SD Kelas 6', 'Estafet Air Putri, Balap Karung Putri, Senam Kreasi', 18),
  ('SR68-019', '2026-SR-019', 'M. BASO LAMIR', 'SD Kelas 6', 'Peserta Class Meeting', 19),
  ('SR68-020', '2026-SR-020', 'RISWAN', 'SD Kelas 6', 'Peserta Class Meeting', 20),
  ('SR68-021', '2026-SR-021', 'ARDILLA NURAZIZAH', 'SMP Kelas 7', 'Karaoke', 21),
  ('SR68-022', '2026-SR-022', 'DELA NUR AS-ZAHRA', 'SMP Kelas 7', 'Balap Karung Putri', 22),
  ('SR68-023', '2026-SR-023', 'MUH. REFKY SAPUTRA', 'SMP Kelas 7', 'Sepak Bola Mini, Estafet Air Putra', 23),
  ('SR68-024', '2026-SR-024', 'MUHAMMAD DAVID', 'SMP Kelas 7', 'Peserta Class Meeting', 24),
  ('SR68-025', '2026-SR-025', 'FINI AULYANI', 'SMP Kelas 8A', 'Estafet Air Putri', 25),
  ('SR68-026', '2026-SR-026', 'GALANG', 'SMP Kelas 8A', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra, Balap Karung Putra', 26),
  ('SR68-027', '2026-SR-027', 'INDRA SAPUTRA', 'SMP Kelas 8A', 'Sepak Bola Mini, Estafet Air Putra, Balap Karung Putra', 27),
  ('SR68-028', '2026-SR-028', 'IRSYAD MUAYYAD', 'SMP Kelas 8A', 'Sepak Bola Mini, Estafet Air Putra', 28),
  ('SR68-029', '2026-SR-029', 'JIAN ANJAYANI', 'SMP Kelas 8A', 'Balap Karung Putri, Senam Kreasi, Desain Poster Digital', 29),
  ('SR68-030', '2026-SR-030', 'LATIPA AENI', 'SMP Kelas 8A', 'Bola Voli, Estafet Air Putri', 30),
  ('SR68-031', '2026-SR-031', 'MELGI RANTE PASANG', 'SMP Kelas 8A', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra', 31),
  ('SR68-032', '2026-SR-032', 'MUH. AYYUB', 'SMP Kelas 8A', 'Sepak Bola Mini, Estafet Air Putra, Balap Karung Putra', 32),
  ('SR68-033', '2026-SR-033', 'MUHAMMAD AFRIAN SHA', 'SMP Kelas 8A', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra', 33),
  ('SR68-034', '2026-SR-034', 'MUHAMMAD SAPRI', 'SMP Kelas 8A', 'Sepak Bola Mini, Estafet Air Putra, Balap Karung Putra', 34),
  ('SR68-035', '2026-SR-035', 'NABILA RAMADHANI', 'SMP Kelas 8A', 'Bola Voli, Estafet Air Putri', 35),
  ('SR68-036', '2026-SR-036', 'NAYVA VABYA', 'SMP Kelas 8A', 'Balap Karung Putri, Senam Kreasi', 36),
  ('SR68-037', '2026-SR-037', 'NUR SAQINA', 'SMP Kelas 8A', 'Estafet Air Putri, Karaoke', 37),
  ('SR68-038', '2026-SR-038', 'NUR SIFATULLAILI', 'SMP Kelas 8A', 'Estafet Air Putri', 38),
  ('SR68-039', '2026-SR-039', 'PADILA RAHMAWATI', 'SMP Kelas 8A', 'Bola Voli, Estafet Air Putri, Balap Karung Putri, Senam Kreasi', 39),
  ('SR68-040', '2026-SR-040', 'PITRI', 'SMP Kelas 8A', 'Estafet Air Putri, Desain Poster Digital', 40),
  ('SR68-041', '2026-SR-041', 'SINTA SEPANG', 'SMP Kelas 8A', 'Estafet Air Putri, Senam Kreasi', 41),
  ('SR68-042', '2026-SR-042', 'WILDAYANTI', 'SMP Kelas 8A', 'Estafet Air Putri, Senam Kreasi', 42),
  ('SR68-043', '2026-SR-043', 'AHMAD AKBAR', 'SMP Kelas 8B', 'Sepak Bola Mini, Estafet Air Putra, Tarik Tambang Putra', 43),
  ('SR68-044', '2026-SR-044', 'ANDI SYAPUTRA', 'SMP Kelas 8B', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra, Tarik Tambang Putra', 44),
  ('SR68-045', '2026-SR-045', 'ASMAWATI', 'SMP Kelas 8B', 'Bola Voli, Estafet Air Putri', 45),
  ('SR68-046', '2026-SR-046', 'AZKALILA YUSRA', 'SMP Kelas 8B', 'Estafet Air Putri, Tarik Tambang Putri, Senam Kreasi, Desain Poster Digital', 46),
  ('SR68-047', '2026-SR-047', 'FAISYA', 'SMP Kelas 8B', 'Estafet Air Putri, Balap Karung Putri, Tarik Tambang Putri', 47),
  ('SR68-048', '2026-SR-048', 'IRSAD', 'SMP Kelas 8B', 'Balap Karung Putra, Tarik Tambang Putra', 48),
  ('SR68-049', '2026-SR-049', 'LINDA', 'SMP Kelas 8B', 'Senam Kreasi', 49),
  ('SR68-050', '2026-SR-050', 'MUDMA INNA', 'SMP Kelas 8B', 'Bola Voli, Estafet Air Putri, Balap Karung Putri, Tarik Tambang Putri', 50),
  ('SR68-051', '2026-SR-051', 'MUH. DAFA PRATAMA', 'SMP Kelas 8B', 'Sepak Bola Mini, Estafet Air Putra, Tarik Tambang Putra', 51),
  ('SR68-052', '2026-SR-052', 'MUH. FAJAR', 'SMP Kelas 8B', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra, Tarik Tambang Putra', 52),
  ('SR68-053', '2026-SR-053', 'MUH. RIFKI', 'SMP Kelas 8B', 'Sepak Bola Mini, Estafet Air Putra, Balap Karung Putra, Tarik Tambang Putra, Desain Poster Digital', 53),
  ('SR68-054', '2026-SR-054', 'MUHAMMAD HERI', 'SMP Kelas 8B', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra, Balap Karung Putra, Tarik Tambang Putra', 54),
  ('SR68-055', '2026-SR-055', 'NAILA NUR ANISA', 'SMP Kelas 8B', 'Estafet Air Putri, Balap Karung Putri, Tarik Tambang Putri, Senam Kreasi', 55),
  ('SR68-056', '2026-SR-056', 'NANDA SUCI SURA AL WADYA', 'SMP Kelas 8B', 'Estafet Air Putri, Tarik Tambang Putri', 56),
  ('SR68-057', '2026-SR-057', 'NUR ANUGRAH SITAPPA', 'SMP Kelas 8B', 'Bola Voli, Balap Karung Putri, Tarik Tambang Putri', 57),
  ('SR68-058', '2026-SR-058', 'RAHMA', 'SMP Kelas 8B', 'Estafet Air Putri, Senam Kreasi', 58),
  ('SR68-059', '2026-SR-059', 'SAFAH', 'SMP Kelas 8B', 'Tarik Tambang Putri, Senam Kreasi', 59),
  ('SR68-060', '2026-SR-060', 'SULKIFLI BAEBUNTA', 'SMP Kelas 8B', 'Sepak Bola Mini, Estafet Air Putra, Balap Karung Putra, Tarik Tambang Putra', 60),
  ('SR68-061', '2026-SR-061', 'SYARIFAH UMI KALSUM', 'SMP Kelas 8B', 'Estafet Air Putri, Tarik Tambang Putri, Karaoke', 61),
  ('SR68-062', '2026-SR-062', 'WINDI BUNTU LOBO', 'SMP Kelas 8B', 'Peserta Class Meeting', 62),
  ('SR68-063', '2026-SR-063', 'AMANDA', 'SMP Kelas 9', 'Bola Voli, Estafet Air Putri, Tarik Tambang Putri, Senam Kreasi', 63),
  ('SR68-064', '2026-SR-064', 'APRILIA', 'SMP Kelas 9', 'Bola Voli, Estafet Air Putri, Tarik Tambang Putri, Senam Kreasi', 64),
  ('SR68-065', '2026-SR-065', 'ARSIH', 'SMP Kelas 9', 'Estafet Air Putri, Tarik Tambang Putri', 65),
  ('SR68-066', '2026-SR-066', 'JUVIRA ATMEDIKA', 'SMP Kelas 9', 'Estafet Air Putri, Tarik Tambang Putri, Senam Kreasi', 66),
  ('SR68-067', '2026-SR-067', 'KADEK WINDAH', 'SMP Kelas 9', 'Bola Voli, Estafet Air Putri, Tarik Tambang Putri, Senam Kreasi', 67),
  ('SR68-068', '2026-SR-068', 'MERLINDA', 'SMP Kelas 9', 'Estafet Air Putri, Tarik Tambang Putri, Senam Kreasi', 68),
  ('SR68-069', '2026-SR-069', 'MUH. AKRAM', 'SMP Kelas 9', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra, Balap Karung Putra, Tarik Tambang Putra', 69),
  ('SR68-070', '2026-SR-070', 'MUH. ALIF', 'SMP Kelas 9', 'Peserta Class Meeting', 70),
  ('SR68-071', '2026-SR-071', 'MUH. ARKAM', 'SMP Kelas 9', 'Sepak Bola Mini, Bola Voli', 71),
  ('SR68-072', '2026-SR-072', 'MUH. RENDI', 'SMP Kelas 9', 'Peserta Class Meeting', 72),
  ('SR68-073', '2026-SR-073', 'MUH. SAPUTRA', 'SMP Kelas 9', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra, Tarik Tambang Putra', 73),
  ('SR68-074', '2026-SR-074', 'MUTMAINNAH', 'SMP Kelas 9', 'Desain Poster Digital', 74),
  ('SR68-075', '2026-SR-075', 'NURUL', 'SMP Kelas 9', 'Senam Kreasi', 75),
  ('SR68-076', '2026-SR-076', 'RANDI', 'SMP Kelas 9', 'Sepak Bola Mini, Estafet Air Putra, Tarik Tambang Putra', 76),
  ('SR68-077', '2026-SR-077', 'RESKI', 'SMP Kelas 9', 'Sepak Bola Mini, Bola Voli, Estafet Air Putra, Balap Karung Putra, Tarik Tambang Putra', 77),
  ('SR68-078', '2026-SR-078', 'RIKI', 'SMP Kelas 9', 'Estafet Air Putra, Tarik Tambang Putra', 78),
  ('SR68-079', '2026-SR-079', 'SASKIA', 'SMP Kelas 9', 'Estafet Air Putri, Tarik Tambang Putri, Senam Kreasi, Desain Poster Digital', 79),
  ('SR68-080', '2026-SR-080', 'SASKIA AMANDA', 'SMP Kelas 9', 'Estafet Air Putri, Tarik Tambang Putri, Senam Kreasi', 80),
  ('SR68-081', '2026-SR-081', 'STEPANUS SABITA', 'SMP Kelas 9', 'Estafet Air Putra, Balap Karung Putra, Tarik Tambang Putra', 81),
  ('SR68-082', '2026-SR-082', 'SULKIFLI MASAMBA', 'SMP Kelas 9', 'Sepak Bola Mini, Estafet Air Putra, Balap Karung Putra, Tarik Tambang Putra', 82),
  ('SR68-083', '2026-SR-083', 'YUSRY YANSYA', 'SMP Kelas 9', 'Sepak Bola Mini, Estafet Air Putra, Tarik Tambang Putra', 83)
ON CONFLICT (id) DO NOTHING;

-- 3. Tabel Kampanye Twibbon
CREATE TABLE IF NOT EXISTS public.twibbon_campaigns (
  id BIGSERIAL PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  caption_template TEXT NOT NULL DEFAULT '',
  frame_path TEXT NOT NULL,
  frame_shape VARCHAR(20) NOT NULL DEFAULT 'boxed-circle' CHECK (frame_shape IN ('boxed-circle', 'circle', 'square')),
  downloads_count INTEGER NOT NULL DEFAULT 0,
  is_active SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.twibbon_campaigns (
  slug, title, description, caption_template, frame_path, frame_shape, downloads_count, is_active
) VALUES (
  'class-meeting-srt68-2026',
  'Class Meeting 2026 — Sekolah Rakyat Terintegrasi 68 Luwu Utara',
  'Pasang foto terbaikmu untuk memeriahkan kegiatan Class Meeting Sekolah Rakyat Terintegrasi 68 Luwu Utara (14–16 Desember 2026). Gratis, HD, dan tanpa watermark!',
  E'Saya siap menyukseskan dan bertanding dengan sportif di Class Meeting 2026 Sekolah Rakyat Terintegrasi 68 Luwu Utara! 🏆⚽🏐\n\n📅 14–16 Desember 2026\n📍 Sekolah Rakyat Terintegrasi 68 Luwu Utara\n\nYuk pasang Twibbon kamu juga dan ramaikan keseruannya!\n\n#ClassMeeting2026 #SRT68LuwuUtara #SekolahRakyatTerintegrasi68 #LuwuUtara #PesertaLomba #SportifKreatifBerprestasi',
  'assets/twibbon-classmeeting-default.png',
  'boxed-circle',
  0,
  1
) ON CONFLICT (slug) DO NOTHING;

-- 4. Tabel Galeri Pendukung Twibbon
CREATE TABLE IF NOT EXISTS public.twibbon_submissions (
  id BIGSERIAL PRIMARY KEY,
  campaign_id BIGINT NOT NULL REFERENCES public.twibbon_campaigns(id) ON DELETE CASCADE,
  supporter_name VARCHAR(100) NOT NULL DEFAULT 'Peserta Class Meeting',
  supporter_class VARCHAR(60) NOT NULL DEFAULT '',
  image_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_twibbon_sub_campaign ON public.twibbon_submissions (campaign_id, created_at DESC);

-- 5. Fungsi RPC Penghitung Unduhan Twibbon (Atomik)
CREATE OR REPLACE FUNCTION public.increment_twibbon_download(p_campaign_id BIGINT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  UPDATE public.twibbon_campaigns
  SET downloads_count = downloads_count + 1, updated_at = NOW()
  WHERE id = p_campaign_id
  RETURNING downloads_count INTO new_count;
  RETURN COALESCE(new_count, 0);
END;
$$;

-- 6. Hak Akses API Publik (Row Level Security untuk Aplikasi Web Statis)
ALTER TABLE public.idcard_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idcard_peserta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twibbon_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twibbon_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_all_idcard_settings" ON public.idcard_settings;
CREATE POLICY "public_all_idcard_settings" ON public.idcard_settings FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_all_idcard_peserta" ON public.idcard_peserta;
CREATE POLICY "public_all_idcard_peserta" ON public.idcard_peserta FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_all_twibbon_campaigns" ON public.twibbon_campaigns;
CREATE POLICY "public_all_twibbon_campaigns" ON public.twibbon_campaigns FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_all_twibbon_submissions" ON public.twibbon_submissions;
CREATE POLICY "public_all_twibbon_submissions" ON public.twibbon_submissions FOR ALL USING (true) WITH CHECK (true);

GRANT EXECUTE ON FUNCTION public.increment_twibbon_download(BIGINT) TO anon, authenticated;

-- 7. Bucket Storage Publik untuk Foto Galeri, Bingkai Twibbon, Logo & Font
INSERT INTO storage.buckets (id, name, public)
VALUES ('srt68-media', 'srt68-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "srt68_media_public_read" ON storage.objects;
CREATE POLICY "srt68_media_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'srt68-media');

DROP POLICY IF EXISTS "srt68_media_public_insert" ON storage.objects;
CREATE POLICY "srt68_media_public_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'srt68-media');

DROP POLICY IF EXISTS "srt68_media_public_update" ON storage.objects;
CREATE POLICY "srt68_media_public_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'srt68-media');

DROP POLICY IF EXISTS "srt68_media_public_delete" ON storage.objects;
CREATE POLICY "srt68_media_public_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'srt68-media');
