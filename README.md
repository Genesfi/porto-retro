# 📼 Creative Interactive Retro Portfolio // Gusti N.

Web portfolio interaktif bertema retro multi-estetika (City Pop, Japanese Lo-Fi Tech, Cyberpunk CRT World, Pastel Arcade Gachapon, dan Y2K Pop Street Signs) dibangun dengan **Vite + TypeScript + Tailwind CSS + Three.js**.

---

## 🛠️ Tech Stack & Struktur Project

```text
├── index.html                  # Entry HTML + SEO/OpenGraph metadata
├── public/assets/              # Font kustom (.otf) & gambar statis produksi
├── src/
│   ├── main.ts                 # Bootstrap aplikasi & parallel Supabase sync
│   ├── styles/main.css         # Tailwind CSS v4 + tema retro kustom
│   ├── types/portfolio.ts      # Kontrak tipe data (WorkItem, SiteSettings, CommissionItem)
│   ├── state/portfolioStore.ts # State store terpusat (tanpa circular dependency)
│   ├── services/supabase.ts    # Sync real-time portfolios, site_settings, & commissions
│   ├── data/fallback.ts        # Data fallback offline
│   ├── utils/html.ts           # Sanitasi URL & HTML escaping
│   └── modules/
│       ├── audio.ts            # Synthesizer Web Audio API (SFX retro prosedural)
│       ├── cassette.ts         # Floating Cassette Player + Track Archive
│       ├── draggable.ts        # Drag-and-drop stiker bebas-konflik klik
│       ├── gacha.ts            # Mesin Gachapon Arcade (Canvas2D physics)
│       ├── modal.ts            # Theater 1080p & Project Details modal
│       ├── modals.ts           # Dynamic Waitlist & Contact modal sync
│       ├── profile.ts          # Profil Neko Console & Traffic Light Status
│       └── stack3d/            # 3D Isometric Cartridge Rack (Three.js + texture cache)
└── _archive/                   # Aset referensi & kode legacy (tidak ikut di-build)
```

---

## 🚀 Menjalankan & Build

1. **Install dependencies** (sekali saja):
   ```powershell
   npm install
   ```
2. **Jalankan mode development** (hot reload):
   ```powershell
   npm run dev
   ```
3. **Typecheck & Build produksi** (output ke `dist/`):
   ```powershell
   npm run build
   ```
4. **Preview hasil build produksi**:
   ```powershell
   npm run preview
   ```

---

## 🔐 Konfigurasi Supabase (`.env`)

Buat atau sesuaikan file `.env` (lihat `.env.example`):
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
VITE_SUPABASE_TABLE=portfolios
```

Data yang otomatis tersinkronisasi:
- `portfolios` → Rak 3D, Cassette Deck, & Gachapon Pool
- `site_settings` (`id=1`) → Nama, bio, foto profil, email kontak, & tautan sosial
- `commissions` → Daftar antrean & status slot di modal **Waitlist**
