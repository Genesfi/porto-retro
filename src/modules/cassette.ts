import { portfolioStore } from '../state/portfolioStore';
import type { WorkItem } from '../types/portfolio';
import { escapeHtml } from '../utils/html';
import { sound } from './audio';

class CassetteDeckSystem {
  private currentIndex = 0;
  private isPlaying = false;
  private isGachaMode = false;
  private works: WorkItem[] = portfolioStore.getWorks();
  private playerOverlay: HTMLElement | null = null;
  private isTransitioning = false;

  init(): void {
    this.playerOverlay = document.getElementById('hama-cassette-player-overlay');
    this.works = portfolioStore.getWorks();
    this.renderSpines();
    this.updateCassetteView();
    this.bindEvents();

    portfolioStore.subscribeWorks(() => {
      this.works = portfolioStore.getWorks();
      if (this.currentIndex >= this.works.length) {
        this.currentIndex = 0;
      }
      this.renderSpines();
      this.updateCassetteView();
    });

    portfolioStore.registerCassetteOpener((work, isGacha) => {
      this.openWithWork(work, Boolean(isGacha));
    });
  }

  getCurrentWork(): WorkItem | undefined {
    return this.works[this.currentIndex];
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  isOpen(): boolean {
    return Boolean(this.playerOverlay && !this.playerOverlay.classList.contains('hidden'));
  }

  private bindEvents(): void {
    document.getElementById('hama-back-btn')?.addEventListener('click', () => this.closePlayer());
    document.getElementById('hama-close-corner-btn')?.addEventListener('click', () => this.closePlayer());

    this.playerOverlay?.addEventListener('click', (e) => {
      if (e.target === this.playerOverlay) {
        this.closePlayer();
      }
    });

    document.getElementById('hama-next-spine-btn')?.addEventListener('click', () => {
      if (this.works.length === 0) return;
      const nextIdx = (this.currentIndex + 1) % this.works.length;
      this.loadTrack(nextIdx);
    });

    const tiltBtn = document.getElementById('hama-toggle-tilt-btn');
    tiltBtn?.addEventListener('click', () => {
      const card = document.getElementById('hama-tilted-cassette-card');
      if (card) {
        card.classList.toggle('level-view');
        const isLevel = card.classList.contains('level-view');
        tiltBtn.textContent = isLevel ? '↺ TOGGLE TILT (0° FLAT)' : '↺ TOGGLE TILT (-13° TILT)';
        sound.playCassetteClick();
      }
    });

    document.getElementById('cassette-gacha-spin-btn')?.addEventListener('click', () => {
      this.rollGachaNext();
    });

    document.getElementById('cassette-details-btn')?.addEventListener('click', () => {
      const work = this.getCurrentWork();
      if (!work) return;
      this.closePlayer();
      portfolioStore.openInTheater(work);
    });

    document.getElementById('cassette-play-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePlay();
    });

    document.getElementById('hama-tilted-cassette-card')?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('button') || target?.closest('iframe')) return;
      this.togglePlay();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.closePlayer();
      }
    });
  }

  openWithWork(work?: WorkItem, isGacha = false): void {
    if (!this.playerOverlay) {
      this.playerOverlay = document.getElementById('hama-cassette-player-overlay');
    }
    if (!this.playerOverlay) return;

    this.isGachaMode = isGacha;
    sound.playCassetteClick();

    const gachaSpinBtn = document.getElementById('cassette-gacha-spin-btn');
    gachaSpinBtn?.classList.toggle('hidden', !this.isGachaMode);

    if (work) {
      let index = this.works.findIndex(
        (w) =>
          (w.id && work.id && String(w.id) === String(work.id)) ||
          (w.youtubeId && work.youtubeId && w.youtubeId === work.youtubeId) ||
          (w.title && work.title && w.title.toLowerCase().trim() === work.title.toLowerCase().trim())
      );

      if (index === -1) {
        this.works = [work, ...this.works];
        index = 0;
      }
      this.currentIndex = index;
    }

    this.isPlaying = false;
    this.updateCassetteView();
    this.renderSpines();
    this.resetCassetteDisplay();

    this.playerOverlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    const card = document.getElementById('hama-tilted-cassette-card');
    if (card) {
      card.classList.remove('cassette-enter-from-left', 'cassette-enter-from-right', 'cassette-exit-to-left');
      void card.offsetWidth;
      card.classList.add('cassette-enter-from-left');
      setTimeout(() => card.classList.remove('cassette-enter-from-left'), 650);
    }
  }

  private rollGachaNext(): void {
    if (this.works.length === 0) return;
    sound.playCoinInsert();
    let nextIdx = Math.floor(Math.random() * this.works.length);
    if (this.works.length > 1 && nextIdx === this.currentIndex) {
      nextIdx = (nextIdx + 1) % this.works.length;
    }
    sound.playCapsulePop();
    this.loadTrack(nextIdx);
    setTimeout(() => {
      if (!this.isPlaying) {
        this.togglePlay();
      }
    }, 300);
  }

  closePlayer(): void {
    if (!this.playerOverlay) return;
    sound.playCassetteClick();
    this.isPlaying = false;
    this.resetCassetteDisplay();
    this.playerOverlay.classList.add('hidden');
    document.body.style.overflow = '';
  }

  private renderSpines(): void {
    const rackEl = document.getElementById('hama-spines-container');
    if (!rackEl) return;

    rackEl.innerHTML = '';
    const spineThemes = [
      { bg: '#ffffff', text: '#111827', name: 'PROLOGUE' },
      { bg: '#2563eb', text: '#ffffff', name: 'CHAPTERS' },
      { bg: '#eab308', text: '#000000', name: 'CHAPTERS' },
      { bg: '#ec4899', text: '#ffffff', name: 'CHAPTERS' },
      { bg: '#10b981', text: '#ffffff', name: 'CHAPTERS' },
      { bg: '#8b5cf6', text: '#ffffff', name: 'CHAPTERS' },
    ];

    this.works.forEach((w, idx) => {
      const isActive = idx === this.currentIndex;
      const theme = spineThemes[idx % spineThemes.length];
      const spine = document.createElement('div');
      spine.className = `hama-spine-tab ${isActive ? 'spine-selected' : ''}`;
      spine.style.backgroundColor = theme.bg;
      spine.style.color = theme.text;
      spine.innerHTML = `
        <div class="spine-alert-bubble">!</div>
        <div class="spine-code">${escapeHtml(w.spineCode)}</div>
        <div class="spine-kanji">${escapeHtml(theme.name)}</div>
      `;
      spine.addEventListener('click', () => {
        if (this.currentIndex !== idx) {
          this.loadTrack(idx);
        }
      });
      rackEl.appendChild(spine);
    });

    requestAnimationFrame(() => {
      const activeSpine = rackEl.querySelector('.spine-selected');
      activeSpine?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    });
  }

  private loadTrack(index: number): void {
    if (this.isTransitioning) return;
    sound.playCassetteClick();

    const card = document.getElementById('hama-tilted-cassette-card');
    if (card) {
      this.isTransitioning = true;
      card.classList.remove('cassette-enter-from-left', 'cassette-enter-from-right', 'cassette-exit-to-left');
      void card.offsetWidth;
      card.classList.add('cassette-exit-to-left');

      setTimeout(() => {
        this.currentIndex = index;
        this.updateCassetteView();
        this.renderSpines();

        if (this.isPlaying) {
          this.embedVideoInCassette();
        }

        card.classList.remove('cassette-exit-to-left');
        void card.offsetWidth;
        card.classList.add('cassette-enter-from-right');

        setTimeout(() => {
          card.classList.remove('cassette-enter-from-right');
          this.isTransitioning = false;
        }, 400);
      }, 220);
    } else {
      this.currentIndex = index;
      this.updateCassetteView();
      this.renderSpines();
    }
  }

  private updateCassetteView(): void {
    const work = this.getCurrentWork();
    if (!work) return;

    const stickerTitle = document.getElementById('cassette-sticker-title');
    const stickerCategory = document.getElementById('sticker-category-badge');
    const stickerCategoryTag = document.getElementById('cassette-sticker-category-tag');
    const stickerSpineCode = document.getElementById('sticker-spine-code');
    const statusText = document.getElementById('cassette-status-text');

    if (stickerTitle) stickerTitle.textContent = work.title;
    if (stickerCategory) stickerCategory.textContent = `★ ${work.category || 'MV'}`;
    if (stickerCategoryTag) {
      stickerCategoryTag.textContent = work.category
        ? `${work.category} • ${work.year || new Date().getFullYear()}`
        : 'OFFICIAL MV';
    }
    if (stickerSpineCode) stickerSpineCode.textContent = `CH.${work.spineCode || '001'}`;
    if (statusText) {
      statusText.textContent = this.isPlaying ? 'NOW PLAYING (1080p)' : 'CLICK CASSETTE / PLAY';
    }

    const thumbEl = document.getElementById('cassette-thumbnail-preview') as HTMLImageElement | null;
    if (thumbEl) {
      const ytThumb = work.youtubeId ? `https://img.youtube.com/vi/${encodeURIComponent(work.youtubeId)}/hqdefault.jpg` : '';
      const finalThumb = work.thumbnailUrl || ytThumb;
      if (finalThumb) {
        thumbEl.src = finalThumb;
        thumbEl.onerror = () => {
          if (work.youtubeId) {
            thumbEl.src = `https://img.youtube.com/vi/${encodeURIComponent(work.youtubeId)}/mqdefault.jpg`;
          }
        };
        thumbEl.style.display = 'block';
      }
    }

    const sideEl = document.getElementById('cassette-dynamic-side');
    const chEl = document.getElementById('cassette-dynamic-ch');
    if (sideEl) sideEl.textContent = work.side || 'SIDE-A';
    if (chEl) chEl.textContent = work.trackNo || '#001';
  }

  togglePlay(): void {
    sound.playCassetteClick();
    this.isPlaying = !this.isPlaying;

    const playBtn = document.getElementById('cassette-play-btn');
    const reels = document.querySelectorAll('.active-spinning-reel');
    const statusText = document.getElementById('cassette-status-text');

    if (this.isPlaying) {
      if (playBtn) playBtn.innerHTML = '❚❚ PAUSE';
      if (statusText) statusText.textContent = 'NOW PLAYING (1080p)';
      reels.forEach((r) => r.classList.add('reels-active-spin'));
      this.embedVideoInCassette();
    } else {
      if (playBtn) playBtn.innerHTML = '▶ PLAY CASSETTE';
      if (statusText) statusText.textContent = 'CLICK CASSETTE / PLAY';
      reels.forEach((r) => r.classList.remove('reels-active-spin'));
      this.resetCassetteDisplay();
    }
  }

  private embedVideoInCassette(): void {
    const work = this.getCurrentWork();
    const videoContainer = document.getElementById('cassette-video-embed-box');
    const defaultWindow = document.getElementById('cassette-default-window');
    const cornerBadge = document.getElementById('cassette-playing-corner-badge');

    if (!work || !videoContainer || !defaultWindow) return;

    cornerBadge?.classList.remove('hidden');
    defaultWindow.classList.add('hidden');
    videoContainer.classList.remove('hidden');

    if (work.youtubeId) {
      const ytId = encodeURIComponent(work.youtubeId);
      videoContainer.innerHTML = `
        <iframe
          class="w-full h-full rounded-lg"
          src="https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1"
          title="${escapeHtml(work.title)}"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen>
        </iframe>
      `;
    } else {
      videoContainer.innerHTML = `
        <div class="relative w-full h-full bg-black rounded-lg overflow-hidden flex flex-col items-center justify-center p-4 text-center">
          <img src="${escapeHtml(work.thumbnailUrl)}" alt="${escapeHtml(work.title)}" class="absolute inset-0 w-full h-full object-cover opacity-40" />
          <div class="relative z-10 bg-black/75 border border-pink-400/50 rounded-xl px-4 py-3">
            <div class="font-pixel text-[10px] text-pink-300 mb-1">PREVIEW MODE</div>
            <div class="text-xs text-zinc-200">${escapeHtml(work.title)}</div>
          </div>
        </div>
      `;
    }
  }

  private resetCassetteDisplay(): void {
    const videoContainer = document.getElementById('cassette-video-embed-box');
    const defaultWindow = document.getElementById('cassette-default-window');
    const playBtn = document.getElementById('cassette-play-btn');
    const reels = document.querySelectorAll('.active-spinning-reel');
    const cornerBadge = document.getElementById('cassette-playing-corner-badge');
    const statusText = document.getElementById('cassette-status-text');

    cornerBadge?.classList.add('hidden');
    if (statusText) statusText.textContent = 'CLICK CASSETTE / PLAY';

    if (videoContainer) {
      videoContainer.innerHTML = '';
      videoContainer.classList.add('hidden');
    }
    defaultWindow?.classList.remove('hidden');
    if (playBtn) playBtn.innerHTML = '▶ PLAY CASSETTE';
    reels.forEach((r) => r.classList.remove('reels-active-spin'));
  }
}

export const cassetteDeck = new CassetteDeckSystem();
