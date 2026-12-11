import { portfolioStore } from '../state/portfolioStore';
import type { WorkItem } from '../types/portfolio';
import { escapeHtml } from '../utils/html';
import { sound } from './audio';

class RetroModalSystem {
  private modalEl: HTMLElement | null = null;

  init(): void {
    this.modalEl = document.getElementById('retro-video-modal');

    const closeBtn = document.getElementById('modal-close-btn');
    closeBtn?.addEventListener('click', () => this.close());

    this.modalEl?.addEventListener('click', (e) => {
      if (e.target === this.modalEl) {
        this.close();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });

    portfolioStore.registerTheaterOpener((work) => this.open(work));
  }

  isOpen(): boolean {
    return Boolean(this.modalEl && !this.modalEl.classList.contains('hidden'));
  }

  open(work: WorkItem): void {
    if (!this.modalEl || !work) return;
    sound.playCassetteClick();

    const titleEl = document.getElementById('modal-title');
    const artistEl = document.getElementById('modal-artist');
    const metaEl = document.getElementById('modal-meta');
    const descEl = document.getElementById('modal-desc');
    const tagsEl = document.getElementById('modal-tags');
    const playerBox = document.getElementById('modal-player-box');
    const externalLink = document.getElementById('modal-yt-link') as HTMLAnchorElement | null;

    if (titleEl) titleEl.textContent = work.title;
    if (artistEl) {
      artistEl.textContent = work.subTitle ? `${work.artist} • ${work.subTitle}` : work.artist;
    }
    if (metaEl) {
      metaEl.innerHTML = `
        <span class="badge-pill bg-purple-900/40 text-purple-200 border border-purple-400/30">📅 ${escapeHtml(work.year)}</span>
        <span class="badge-pill bg-pink-900/40 text-pink-200 border border-pink-400/30">🎬 ${escapeHtml(work.category)}</span>
        <span class="badge-pill bg-emerald-900/40 text-emerald-200 border border-emerald-400/30">👤 ${escapeHtml(work.role)}</span>
        <span class="badge-pill bg-yellow-900/40 text-yellow-200 border border-yellow-400/30">⏱️ ${escapeHtml(work.duration || '1080p HD')}</span>
      `;
    }
    if (descEl) descEl.textContent = work.description;

    if (tagsEl) {
      const chips = work.tags?.length ? work.tags : work.tools || [];
      tagsEl.innerHTML = chips.map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`).join(' ');
    }

    if (playerBox) {
      if (work.youtubeId) {
        const ytId = encodeURIComponent(work.youtubeId);
        playerBox.innerHTML = `
          <div class="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border-2 border-white/20">
            <iframe
              class="w-full h-full"
              src="https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1"
              title="${escapeHtml(work.title)}"
              frameborder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen>
            </iframe>
          </div>
        `;
      } else {
        playerBox.innerHTML = `
          <div class="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border-2 border-white/20 flex items-center justify-center">
            <img src="${escapeHtml(work.thumbnailUrl)}" alt="${escapeHtml(work.title)}" class="w-full h-full object-cover opacity-50" />
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-black/55">
              <span class="font-pixel text-xs text-pink-300 mb-2">OFFLINE PREVIEW</span>
              <p class="text-xs text-zinc-300 max-w-sm">Video link will stream directly from YouTube once synced with Supabase.</p>
            </div>
          </div>
        `;
      }
    }

    if (externalLink) {
      if (work.youtubeId) {
        externalLink.href = `https://www.youtube.com/watch?v=${encodeURIComponent(work.youtubeId)}`;
        externalLink.classList.remove('hidden');
      } else {
        externalLink.classList.add('hidden');
      }
    }

    this.modalEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  close(): void {
    if (!this.modalEl) return;
    sound.playCassetteClick();

    const playerBox = document.getElementById('modal-player-box');
    if (playerBox) playerBox.innerHTML = '';

    this.modalEl.classList.add('hidden');
    document.body.style.overflow = '';
  }
}

export const modal = new RetroModalSystem();
