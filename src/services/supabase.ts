import { fallbackWorksData } from '../data/fallback';
import type { CommissionItem, SiteSettings, WorkItem } from '../types/portfolio';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const SUPABASE_TABLE = import.meta.env.VITE_SUPABASE_TABLE || 'portfolios';

const CACHE_KEYS = {
  portfolios: 'retro_cached_portfolios',
  siteSettings: 'retro_cached_site_settings',
  commissions: 'retro_cached_commissions',
} as const;

const PALETTE = [
  { theme: '#ff2a85', accent: '#00f59b' },
  { theme: '#00f5d4', accent: '#00e5ff' },
  { theme: '#a855f7', accent: '#ff2a85' },
  { theme: '#38bdf8', accent: '#facc15' },
  { theme: '#bef264', accent: '#ec4899' },
  { theme: '#f43f5e', accent: '#38bdf8' },
];

export function extractYouTubeId(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.length === 11 && !trimmed.includes('/') && !trimmed.includes('.')) {
    return trimmed;
  }
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match ? match[1] : '';
}

function readJsonCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonCache(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / privacy mode errors
  }
}

export function getCachedPortfolios(): WorkItem[] | null {
  const parsed = readJsonCache<WorkItem[]>(CACHE_KEYS.portfolios);
  return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
}

export function getCachedSiteSettings(): SiteSettings | null {
  return readJsonCache<SiteSettings>(CACHE_KEYS.siteSettings);
}

export function getCachedCommissions(): CommissionItem[] | null {
  const parsed = readJsonCache<CommissionItem[]>(CACHE_KEYS.commissions);
  return Array.isArray(parsed) ? parsed : null;
}

function getHeaders(): HeadersInit {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
  };
}

interface RawPortfolioRecord {
  id: string | number;
  title?: string;
  sub_title?: string;
  subtitle?: string;
  artist?: string;
  client?: string;
  category?: string;
  video_url?: string;
  youtube_id?: string;
  thumbnail_url?: string;
  image_url?: string;
  cover_url?: string;
  theme_color?: string;
  accent_color?: string;
  description?: string;
  role?: string;
  year?: string | number;
  duration?: string;
  tools?: string[];
  tags?: string[];
}

export async function fetchPortfoliosFromSupabase(): Promise<WorkItem[]> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return getCachedPortfolios() ?? fallbackWorksData;
  }

  try {
    const endpoint = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?select=*&order=sort_order.asc,id.desc`;
    const response = await fetch(endpoint, { headers: getHeaders() });

    if (!response.ok) {
      return getCachedPortfolios() ?? fallbackWorksData;
    }

    const records = (await response.json()) as RawPortfolioRecord[];
    if (!Array.isArray(records) || records.length === 0) {
      return getCachedPortfolios() ?? fallbackWorksData;
    }

    const remoteWorks: WorkItem[] = records.map((item, idx) => {
      const pal = PALETTE[idx % PALETTE.length];
      const ytId = extractYouTubeId(item.video_url || item.youtube_id);
      const thumb =
        item.thumbnail_url ||
        item.image_url ||
        item.cover_url ||
        (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '/assets/images/ref-3d-stack.jpg');

      return {
        id: `work-db-${item.id}`,
        title: item.title || `PORTFOLIO #${idx + 1}`,
        subTitle: item.sub_title || item.subtitle || 'Official Motion Video',
        artist: item.artist || item.client || 'GUSTI N.',
        category: item.category || 'Motion Graphic / MV',
        youtubeId: ytId,
        thumbnailUrl: thumb,
        themeColor: item.theme_color || pal.theme,
        accentColor: item.accent_color || pal.accent,
        description:
          item.description || 'Cyber-nostalgic animation & visual direction created with retro passion.',
        role: item.role || 'Direction & Animation',
        year: item.year ? String(item.year) : String(new Date().getFullYear()),
        duration: item.duration || 'HD 1080p',
        tools: Array.isArray(item.tools) ? item.tools : undefined,
        tags: Array.isArray(item.tags) ? item.tags : undefined,
        side: idx % 2 === 0 ? 'SIDE-A' : 'SIDE-B',
        trackNo: `#${String(idx + 1).padStart(3, '0')}`,
        spineCode: String(idx + 1).padStart(3, '0'),
      };
    });

    writeJsonCache(CACHE_KEYS.portfolios, remoteWorks);
    return remoteWorks;
  } catch (err) {
    console.warn('[Supabase] Portfolios fetch fallback:', err);
    return getCachedPortfolios() ?? fallbackWorksData;
  }
}

export async function fetchSiteSettingsFromSupabase(): Promise<SiteSettings | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return getCachedSiteSettings();
  }

  try {
    const endpoint = `${SUPABASE_URL}/rest/v1/site_settings?id=eq.1&select=*`;
    const response = await fetch(endpoint, { headers: getHeaders() });
    if (!response.ok) return getCachedSiteSettings();

    const data = (await response.json()) as SiteSettings[];
    const settings = Array.isArray(data) && data.length > 0 ? data[0] : null;
    if (settings) {
      writeJsonCache(CACHE_KEYS.siteSettings, settings);
    }
    return settings || getCachedSiteSettings();
  } catch (err) {
    console.warn('[Supabase] site_settings fetch error:', err);
    return getCachedSiteSettings();
  }
}

export async function fetchCommissionsFromSupabase(): Promise<CommissionItem[] | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return getCachedCommissions();
  }

  try {
    const endpoint = `${SUPABASE_URL}/rest/v1/commissions?select=*&order=created_at.desc`;
    const response = await fetch(endpoint, { headers: getHeaders() });
    if (!response.ok) return getCachedCommissions();

    const data = (await response.json()) as CommissionItem[];
    if (Array.isArray(data)) {
      writeJsonCache(CACHE_KEYS.commissions, data);
      return data;
    }
    return getCachedCommissions();
  } catch (err) {
    console.warn('[Supabase] commissions fetch error:', err);
    return getCachedCommissions();
  }
}
